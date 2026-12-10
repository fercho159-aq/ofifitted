/**
 * Sincroniza columnas del esquema que Payload espera, directamente contra la
 * base de datos del build. Se ejecuta ANTES de `next build` (ver package.json).
 *
 * Por qué existe: Payload solo hace `push` del esquema en desarrollo, no en el
 * build de producción. Si un campo nuevo no llegó a la base que usa Vercel, el
 * build falla con `errorMissingColumn`. Este script agrega esas columnas de
 * forma idempotente (IF NOT EXISTS), así el deploy se "autocura".
 *
 * Es aditivo y seguro: no borra ni renombra nada. Si no hay conexión, no
 * bloquea el build (este solo fallaría luego, de forma informativa).
 */
import fs from "fs";

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) {
      process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  }
}

// En local las variables viven en .env.local; en Vercel ya están en el entorno.
loadEnvFile(".env.local");
loadEnvFile(".env");

const uri =
  process.env.DATABASE_URI ||
  process.env.POSTGRES_URL ||
  process.env.DATABASE_URL ||
  process.env.STORAGE_POSTGRES_URL ||
  process.env.STORAGE_DATABASE_URL ||
  "";

if (!uri) {
  console.warn("[ensure-schema] Sin cadena de conexión a la base; se omite.");
  process.exit(0);
}

let host = "?";
try {
  host = new URL(uri).host;
} catch {}

// `pg` viene con @payloadcms/db-postgres. Import defensivo: si no resolviera,
// el script no bloquea el build.
let pg;
try {
  pg = (await import("pg")).default;
} catch (e) {
  console.warn("[ensure-schema] 'pg' no disponible; se omite.", e.message);
  process.exit(0);
}

// Columnas que agregaron los cambios recientes (campo de subida en productos y
// la columna oculta del adaptador de Vercel Blob en media).
const statements = [
  `ALTER TABLE "productos_imagenes" ADD COLUMN IF NOT EXISTS "imagen_id" integer`,
  `ALTER TABLE "productos_imagenes" ALTER COLUMN "url" DROP NOT NULL`,
  `ALTER TABLE "media" ADD COLUMN IF NOT EXISTS "_objectkey" varchar`,
];

const client = new pg.Client({ connectionString: uri });
try {
  await client.connect();
  const info = await client.query("select current_database() as db");
  console.log(`[ensure-schema] host=${host} db=${info.rows[0].db}`);

  for (const sql of statements) {
    try {
      await client.query(sql);
      console.log("[ensure-schema] OK:", sql);
    } catch (e) {
      console.warn("[ensure-schema] aviso:", sql, "→", e.message);
    }
  }
  console.log("[ensure-schema] listo.");
} catch (e) {
  console.warn("[ensure-schema] no se pudo sincronizar:", e.message);
} finally {
  try {
    await client.end();
  } catch {}
}
process.exit(0);
