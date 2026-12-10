/**
 * Acceso al catálogo.
 *
 * Los datos viven en Payload (base de datos). Este módulo los lee y los
 * normaliza al mismo modelo que usaba el sitio cuando el catálogo era un JSON
 * estático, así que el resto de la app no cambió de forma: solo que ahora las
 * consultas son asíncronas.
 *
 * Caché: `fetchCatalogData` usa `unstable_cache` con un TTL corto y, junto con
 * el `revalidate` del layout (ISR), hace que una edición en el panel aparezca
 * en el sitio en ~1-2 min sin redeploy. Dentro de un mismo render, `loadCatalog`
 * (React cache) arma las estructuras una sola vez.
 *
 * `model`, `cutout` (visualizador 3D / "pruébalo en tu oficina") siguen
 * viviendo en código y se fusionan por slug: no son parte del CMS.
 */
import { unstable_cache } from "next/cache";
import { cache } from "react";

import cutoutsData from "@/data/cutouts.json";
import { HIDDEN_CATEGORY_SLUGS } from "./taxonomy";

export type ProductImage = {
  src: string;
  width: number;
  height: number;
  blurDataURL: string;
};

export type Product = {
  wpId: number;
  slug: string;
  title: string;
  description: string;
  excerpt: string;
  categoryIds: number[];
  images: ProductImage[];
  createdAt: string;
  model: ProductModel | null;
  cutout: ProductCutout | null;
  catalogs: string[];
};

export type ProductModel = {
  glb: string;
  usdz?: string;
  dimensions?: { width: number; depth: number; height: number };
  fidelity?: "demo" | "approximate";
};

export type ProductCutout = {
  src: string;
  width: number;
  height: number;
};

export type Category = {
  id: number;
  slug: string;
  name: string;
  parent: number;
  description: string;
  productCount: number;
  children: number[];
};

/* ── Modelos 3D ───────────────────────────────────────────────────────
   Mapa slug -> modelo. Se irá llenando conforme Ofifitted entregue los GLB.
   El sitio entero funciona con este mapa vacío: sin modelo, la ficha degrada
   a galería de fotos.                                                     */
const MODELS: Record<string, ProductModel> = {
  "escritorio-dak-2": {
    glb: "/models/escritorio-demo.glb",
    dimensions: { width: 160, depth: 70, height: 75 },
    fidelity: "demo",
  },
  "silla-cartagena-alto-4": {
    glb: "/models/silla-cartagena-alto.glb",
    dimensions: { width: 64, depth: 64, height: 110 },
    fidelity: "approximate",
  },
};

const CUTOUTS = cutoutsData as Record<
  string,
  ProductCutout & { fromImage: number }
>;

/* Blur de respaldo para imágenes subidas desde el panel (Payload no genera un
   placeholder). Es un 1×1 gris claro; Next lo escala como fondo difuminado.
   Así `<Image placeholder="blur">` nunca recibe un blurDataURL vacío. */
const FALLBACK_BLUR =
  "data:image/gif;base64,R0lGODlhAQABAIAAAO7u7gAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==";

/* ── Lexical → texto plano ─────────────────────────────────────────────
   La descripción se guarda como richText (lexical) en Payload; el sitio la
   consume como string. */
type LexNode = { type?: string; text?: string; children?: LexNode[] };
function lexicalToText(value: unknown): string {
  if (!value || typeof value !== "object") return "";
  const root = (value as { root?: LexNode }).root ?? (value as LexNode);
  const walk = (n: LexNode): string => {
    if (!n) return "";
    if (n.type === "text") return n.text ?? "";
    const inner = Array.isArray(n.children) ? n.children.map(walk).join("") : "";
    if (n.type === "paragraph" || n.type === "heading") return `${inner}\n`;
    return inner;
  };
  return (root.children ?? []).map(walk).join("").trim();
}

/* ── Carga desde Payload ───────────────────────────────────────────────
   Devuelve datos planos (serializables) para que `unstable_cache` pueda
   cachearlos entre peticiones hasta que se revalide el tag "catalog".     */
type RawCat = {
  id: number;
  slug: string;
  name: string;
  parent: number;
  description: string;
};
type RawProd = {
  wpId: number;
  slug: string;
  title: string;
  description: string;
  excerpt: string;
  visible: boolean;
  categoryIds: number[];
  images: ProductImage[];
  createdAt: string;
  catalogs: string[];
};

const fetchCatalogData = unstable_cache(
  async (): Promise<{ categories: RawCat[]; products: RawProd[] }> => {
    // Carga diferida: así Payload (server-only, pesado) no entra en el grafo
    // estático de cada página, solo en este chunk asíncrono.
    const { getPayload } = await import("payload");
    const { default: config } = await import("@payload-config");
    const payload = await getPayload({ config });
    const [cats, prods, media] = await Promise.all([
      payload.find({
        collection: "categorias",
        limit: 1000,
        depth: 0,
        pagination: false,
      }),
      payload.find({
        collection: "productos",
        limit: 10000,
        depth: 0,
        pagination: false,
      }),
      payload.find({
        collection: "media",
        limit: 100000,
        depth: 0,
        pagination: false,
      }),
    ]);

    // Imágenes subidas desde el panel: id -> datos del archivo. En depth 0 la
    // relación `imagen` de un producto es solo el id; lo resolvemos con este mapa.
    type MediaDoc = {
      url: string;
      width: number;
      height: number;
      alt: string;
    };
    const mediaById = new Map<number | string, MediaDoc>();
    for (const m of media.docs as Record<string, unknown>[]) {
      mediaById.set(m.id as number, {
        url: (m.url as string) ?? "",
        width: (m.width as number) ?? 0,
        height: (m.height as number) ?? 0,
        alt: (m.alt as string) ?? "",
      });
    }

    // payloadId -> wpId, para traducir las relaciones a los ids numéricos
    // heredados que usa todo el sitio.
    const wpIdByPayloadId = new Map<number | string, number>();
    for (const c of cats.docs as Record<string, unknown>[]) {
      if (c.wpId != null) wpIdByPayloadId.set(c.id as number, c.wpId as number);
    }

    const categories: RawCat[] = (cats.docs as Record<string, unknown>[]).map(
      (c) => ({
        id: c.wpId as number,
        slug: c.slug as string,
        name: c.nombre as string,
        parent:
          c.padre != null
            ? wpIdByPayloadId.get(c.padre as number) ?? 0
            : 0,
        description: (c.descripcion as string) ?? "",
      }),
    );

    const products: RawProd[] = (prods.docs as Record<string, unknown>[]).map(
      (p) => ({
        wpId: p.wpId as number,
        slug: p.slug as string,
        title: p.titulo as string,
        description: p.descripcion ? lexicalToText(p.descripcion) : "",
        excerpt: (p.excerpt as string) ?? "",
        visible: p.visible !== false,
        categoryIds: Array.isArray(p.categorias)
          ? (p.categorias as number[])
              .map((id) => wpIdByPayloadId.get(id))
              .filter((x): x is number => x != null)
          : [],
        images: Array.isArray(p.imagenes)
          ? (p.imagenes as Record<string, unknown>[])
              .map((i): ProductImage | null => {
                // Imagen subida desde el panel (relación a "media").
                if (i.imagen != null) {
                  const m = mediaById.get(i.imagen as number);
                  if (!m || !m.url) return null;
                  return {
                    src: m.url,
                    width: m.width,
                    height: m.height,
                    blurDataURL: FALLBACK_BLUR,
                  };
                }
                // Imagen heredada (ruta directa del sitio).
                if (i.url) {
                  return {
                    src: i.url as string,
                    width: (i.width as number) ?? 0,
                    height: (i.height as number) ?? 0,
                    blurDataURL: (i.blurDataURL as string) || FALLBACK_BLUR,
                  };
                }
                return null;
              })
              .filter((img): img is ProductImage => img != null)
          : [],
        createdAt: p.createdAt
          ? new Date(p.createdAt as string).toISOString()
          : "",
        catalogs: Array.isArray(p.catalogos)
          ? (p.catalogos as Record<string, unknown>[])
              .map((c) => c.slug as string)
              .filter(Boolean)
          : [],
      }),
    );

    return { categories, products };
  },
  ["catalog-data"],
  // TTL corto: los datos se refrescan solos. Combinado con el `revalidate`
  // del layout, una edición en el panel aparece en el sitio en ~1-2 min.
  { revalidate: 60 },
);

/* ── Estructuras en memoria (una vez por render) ─────────────────────── */
const loadCatalog = cache(async () => {
  const { categories: rawCats, products: rawProds } = await fetchCatalogData();

  const allProducts: Product[] = rawProds
    .filter((p) => p.images.length > 0 && p.visible)
    .map((p) => ({
      wpId: p.wpId,
      slug: p.slug,
      title: p.title,
      description: p.description,
      excerpt: p.excerpt,
      categoryIds: p.categoryIds,
      images: p.images,
      createdAt: p.createdAt,
      model: MODELS[p.slug] ?? null,
      cutout: CUTOUTS[p.slug]
        ? {
            src: CUTOUTS[p.slug].src,
            width: CUTOUTS[p.slug].width,
            height: CUTOUTS[p.slug].height,
          }
        : null,
      catalogs: p.catalogs,
    }));

  const productCountByCat = new Map<number, number>();
  for (const p of allProducts) {
    for (const id of p.categoryIds) {
      productCountByCat.set(id, (productCountByCat.get(id) ?? 0) + 1);
    }
  }

  // children: se calcula a partir de la relación padre.
  const childrenByParent = new Map<number, number[]>();
  for (const c of rawCats) {
    if (c.parent) {
      const arr = childrenByParent.get(c.parent) ?? [];
      arr.push(c.id);
      childrenByParent.set(c.parent, arr);
    }
  }

  const allCategories: Category[] = rawCats.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    parent: c.parent,
    description: c.description,
    productCount: productCountByCat.get(c.id) ?? 0,
    children: childrenByParent.get(c.id) ?? [],
  }));

  const categoriesById = new Map(allCategories.map((c) => [c.id, c]));
  const categoriesBySlug = new Map(allCategories.map((c) => [c.slug, c]));
  const productsBySlug = new Map(allProducts.map((p) => [p.slug, p]));

  return {
    allProducts,
    allCategories,
    categoriesById,
    categoriesBySlug,
    productsBySlug,
  };
});

/* ── Consultas ───────────────────────────────────────────────────────── */

export async function getCategories(): Promise<Category[]> {
  const { allCategories } = await loadCatalog();
  return allCategories.filter((c) => !HIDDEN_CATEGORY_SLUGS.has(c.slug));
}

export async function getCategoryBySlug(
  slug: string,
): Promise<Category | undefined> {
  const { categoriesBySlug } = await loadCatalog();
  return categoriesBySlug.get(slug);
}

export async function getCategoryById(
  id: number,
): Promise<Category | undefined> {
  const { categoriesById } = await loadCatalog();
  return categoriesById.get(id);
}

/** Categorías raíz, de mayor a menor inventario. */
export async function getRootCategories(): Promise<Category[]> {
  const { allCategories, categoriesById } = await loadCatalog();
  return allCategories
    .filter((c) => !HIDDEN_CATEGORY_SLUGS.has(c.slug))
    .filter((c) => c.parent === 0 || !categoriesById.has(c.parent))
    .sort((a, b) => b.productCount - a.productCount);
}

export async function getChildren(category: Category): Promise<Category[]> {
  const { categoriesById } = await loadCatalog();
  return category.children
    .map((id) => categoriesById.get(id))
    .filter(
      (c): c is Category => Boolean(c) && !HIDDEN_CATEGORY_SLUGS.has(c!.slug),
    )
    .sort((a, b) => b.productCount - a.productCount);
}

/** Sube por la cadena de padres hasta la categoría raíz de la línea. */
export async function getRootCategory(category: Category): Promise<Category> {
  const { categoriesById } = await loadCatalog();
  let current = category;
  const seen = new Set<number>([current.id]);
  while (current.parent !== 0) {
    const parent = categoriesById.get(current.parent);
    if (!parent || seen.has(parent.id)) break;
    seen.add(parent.id);
    current = parent;
  }
  return current;
}

export async function getProducts(): Promise<Product[]> {
  const { allProducts } = await loadCatalog();
  return allProducts;
}

export async function getProductBySlug(
  slug: string,
): Promise<Product | undefined> {
  const { productsBySlug } = await loadCatalog();
  return productsBySlug.get(slug);
}

/**
 * Productos de una categoría, incluyendo los de sus subcategorías.
 * Un producto puede estar en varias ramas; se deduplica por slug.
 */
export async function getProductsByCategory(
  category: Category,
): Promise<Product[]> {
  const { allProducts, categoriesById } = await loadCatalog();
  const ids = new Set<number>([category.id]);
  const walk = (c: Category) => {
    for (const childId of c.children) {
      if (ids.has(childId)) continue;
      ids.add(childId);
      const child = categoriesById.get(childId);
      if (child) walk(child);
    }
  };
  walk(category);

  return allProducts.filter((p) => p.categoryIds.some((id) => ids.has(id)));
}

/** Las categorías a las que pertenece un producto, para migas y enlaces. */
export async function getProductCategories(
  product: Product,
): Promise<Category[]> {
  const { categoriesById } = await loadCatalog();
  return product.categoryIds
    .map((id) => categoriesById.get(id))
    .filter((c): c is Category => Boolean(c));
}

/**
 * Categoría más específica de un producto, para armar el filtro de la ficha.
 */
export async function getProductPrimaryCategory(
  product: Product,
): Promise<Category | null> {
  const { categoriesById } = await loadCatalog();
  const cats = product.categoryIds
    .map((id) => categoriesById.get(id))
    .filter((c): c is Category => Boolean(c))
    .filter((c) => !HIDDEN_CATEGORY_SLUGS.has(c.slug));
  if (cats.length === 0) return null;
  return (
    cats.find((c) => c.parent !== 0 && categoriesById.has(c.parent)) ?? cats[0]
  );
}

/**
 * Productos relacionados: mismos padres, excluyendo el actual.
 */
export async function getRelatedProducts(
  product: Product,
  limit = 4,
): Promise<Product[]> {
  const { allProducts } = await loadCatalog();
  const ids = new Set(product.categoryIds);
  return allProducts
    .filter(
      (p) =>
        p.slug !== product.slug && p.categoryIds.some((id) => ids.has(id)),
    )
    .slice(0, limit);
}

/** Primera imagen utilizable de una categoría, para tarjetas y mega menú. */
export async function getCategoryCover(
  category: Category,
): Promise<ProductImage | null> {
  const [first] = await getProductsByCategory(category);
  return first?.images[0] ?? null;
}

export async function getProductsWithModel(): Promise<Product[]> {
  const { allProducts } = await loadCatalog();
  return allProducts.filter((p) => p.model !== null);
}

/** Productos que se pueden probar sobre una foto: con recorte o con modelo. */
export async function getVisualizableProducts(): Promise<Product[]> {
  const { allProducts } = await loadCatalog();
  return allProducts.filter((p) => p.cutout !== null || p.model !== null);
}

export async function getCatalogStats(): Promise<{
  products: number;
  categories: number;
  withModel: number;
  visualizable: number;
}> {
  const { allProducts } = await loadCatalog();
  const categories = (await getCategories()).length;
  return {
    products: allProducts.length,
    categories,
    withModel: allProducts.filter((p) => p.model).length,
    visualizable: allProducts.filter((p) => p.cutout || p.model).length,
  };
}
