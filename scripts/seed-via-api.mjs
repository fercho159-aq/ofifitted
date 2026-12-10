/**
 * Migración del catálogo (dump de WordPress → Payload) vía la API REST.
 *
 * Corre contra el servidor de Next/Payload ya levantado, así que usa la misma
 * validación que el panel y no depende del CLI de Payload. Idempotente: salta
 * lo que ya existe por slug. Un producto que falle no detiene al resto.
 *
 * Variables de entorno:
 *   SEED_EMAIL, SEED_PASSWORD  → credenciales de un admin
 *   SEED_BASE                  → base URL (default http://localhost:3000)
 *   SEED_LIMIT                 → (opcional) solo los primeros N productos
 *
 * Correr:  SEED_EMAIL=... SEED_PASSWORD=... node scripts/seed-via-api.mjs
 */
import { readFileSync } from "fs";
import path from "path";

const BASE = process.env.SEED_BASE || "http://localhost:3000";
const EMAIL = process.env.SEED_EMAIL;
const PASSWORD = process.env.SEED_PASSWORD;
const LIMIT = process.env.SEED_LIMIT ? Number(process.env.SEED_LIMIT) : Infinity;

if (!EMAIL || !PASSWORD) {
  console.error("Falta SEED_EMAIL / SEED_PASSWORD");
  process.exit(1);
}

// Nombres a mostrar corregidos (copiado de src/lib/taxonomy.ts).
const DISPLAY_NAME_OVERRIDES = {
  "linea-de-restaruante": "Línea Restaurante",
  "interiorismo-otros-muebles": "Interiorismo",
  "linea-prestige-2": "Línea Prestige",
  "linea-prestige": "Línea Prestige",
  "linea-miami": "Línea Miami",
  fitness: "Fitness",
  gondola: "Góndola",
  "ejecutivo-sillas": "Ejecutivas",
  operativas: "Operativas",
  "de-visita": "De visita",
  directivo: "Directivas",
  "directivo-escritorios": "Directivos",
  directivos: "Directivos",
  ejecutivos: "Ejecutivos",
  ejecutivo: "Ejecutivos",
  "caja-fuerte": "Cajas fuertes",
  "linea-escolar": "Línea Escolar",
  "mesas-de-trabajo": "Mesas de trabajo",
  "muebles-en-general": "Muebles en general",
  "muebles-metalicos": "Muebles metálicos",
  "otros-muebles": "Otros muebles",
  "centros-de-trabajo": "Centros de trabajo",
  "sala-de-espera": "Sala de espera",
};
const displayName = (slug, fallback) => DISPLAY_NAME_OVERRIDES[slug] ?? fallback;

function textToLexical(text) {
  const paras = text
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (paras.length === 0) return undefined;
  return {
    root: {
      type: "root",
      format: "",
      indent: 0,
      version: 1,
      direction: "ltr",
      children: paras.map((t) => ({
        type: "paragraph",
        format: "",
        indent: 0,
        version: 1,
        direction: "ltr",
        textFormat: 0,
        textStyle: "",
        children: [
          {
            type: "text",
            detail: 0,
            format: 0,
            mode: "normal",
            style: "",
            text: t,
            version: 1,
          },
        ],
      })),
    },
  };
}

const root = process.cwd();
const rawCatalog = JSON.parse(
  readFileSync(path.join(root, "src/data/catalog.json"), "utf8"),
);
const overrides = JSON.parse(
  readFileSync(path.join(root, "src/data/catalog-overrides.json"), "utf8"),
);

// ── Auth ───────────────────────────────────────────────────────────────
const loginRes = await fetch(`${BASE}/api/users/login`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
});
if (!loginRes.ok) {
  console.error("Login falló:", loginRes.status, await loginRes.text());
  process.exit(1);
}
const { token } = await loginRes.json();
const H = { "Content-Type": "application/json", Authorization: `JWT ${token}` };

async function allSlugs(coll) {
  const map = new Map();
  let page = 1;
  while (true) {
    const r = await fetch(
      `${BASE}/api/${coll}?limit=200&page=${page}&depth=0`,
      { headers: H },
    );
    const j = await r.json();
    for (const d of j.docs || []) map.set(d.slug, d.id);
    if (!j.hasNextPage) break;
    page++;
  }
  return map;
}
async function create(coll, data) {
  const r = await fetch(`${BASE}/api/${coll}`, {
    method: "POST",
    headers: H,
    body: JSON.stringify(data),
  });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return (await r.json()).doc;
}
async function patch(coll, id, data) {
  await fetch(`${BASE}/api/${coll}/${id}`, {
    method: "PATCH",
    headers: H,
    body: JSON.stringify(data),
  });
}

// ── Categorías ─────────────────────────────────────────────────────────
const catSlugId = await allSlugs("categorias");
const idByWpId = new Map();
let catCreated = 0;
let catSkipped = 0;
for (const c of rawCatalog.categories) {
  let id = catSlugId.get(c.slug);
  if (id) {
    catSkipped++;
  } else {
    try {
      const doc = await create("categorias", {
        nombre: displayName(c.slug, c.name) || c.name,
        slug: c.slug,
        descripcion: c.description || undefined,
        wpId: c.id,
      });
      id = doc.id;
      catSlugId.set(c.slug, id);
      catCreated++;
    } catch (e) {
      console.error(`✗ Categoría ${c.slug}:`, String(e.message).slice(0, 200));
      continue;
    }
  }
  idByWpId.set(c.id, id);
}
for (const c of rawCatalog.categories) {
  if (c.parent && idByWpId.has(c.parent) && idByWpId.has(c.id)) {
    await patch("categorias", idByWpId.get(c.id), {
      padre: idByWpId.get(c.parent),
    });
  }
}
console.log(`Categorías: ${catCreated} creadas, ${catSkipped} ya existían.`);

// ── Productos ──────────────────────────────────────────────────────────
const prodSlugId = await allSlugs("productos");
const hidden = new Set(overrides.hidden || []);
const cbp = overrides.catalogsByProduct || {};
let created = 0;
let skipped = 0;
let failed = 0;
let i = 0;
const list = rawCatalog.products.slice(0, LIMIT);
for (const p of list) {
  i++;
  if (prodSlugId.has(p.slug)) {
    skipped++;
    continue;
  }
  const visible = (p.images?.length ?? 0) > 0 && !hidden.has(p.slug);
  const categorias = (p.categoryIds || [])
    .map((id) => idByWpId.get(id))
    .filter(Boolean);
  const imagenes = (p.images || []).map((img) => ({
    url: img.src,
    alt: p.title,
    width: img.width,
    height: img.height,
    blurDataURL: img.blurDataURL,
  }));
  const data = {
    titulo: p.title,
    slug: p.slug,
    visible,
    excerpt: p.excerpt || undefined,
    categorias,
    imagenes,
    wpId: p.wpId,
    catalogos: (cbp[p.slug] || []).map((slug) => ({ slug })),
  };
  const desc = p.description ? textToLexical(p.description) : undefined;
  if (desc) data.descripcion = desc;

  try {
    await create("productos", data);
    created++;
  } catch (e) {
    failed++;
    console.error(`✗ Producto ${p.slug}:`, String(e.message).slice(0, 300));
  }
  if (i % 50 === 0) console.log(`  ...${i}/${list.length}`);
}
console.log(
  `Productos: ${created} creados, ${skipped} ya existían, ${failed} fallaron.`,
);
console.log("Migración terminada.");
process.exit(0);
