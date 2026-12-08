import catalogsData from "@/data/catalogs.json";

export type CatalogPdf = {
  slug: string;
  title: string;
  summary: string;
  pdf: string;
  sizeBytes: number;
  featured: boolean;
  cover: {
    src: string;
    width: number;
    height: number;
    blurDataURL: string;
  } | null;
};

const catalogs = catalogsData as CatalogPdf[];

/**
 * El cliente pidió publicar sólo los primeros cinco PDFs (sillería y
 * catálogo general 2026). El resto queda en `/public/catalogos` pero
 * fuera del listado hasta que decidamos re-activarlos.
 */
const PUBLISHED_LIMIT = 5;

/** Catálogos destacados primero; luego en orden de entrada. */
export function getCatalogs(): CatalogPdf[] {
  return [...catalogs]
    .sort((a, b) => Number(b.featured) - Number(a.featured))
    .slice(0, PUBLISHED_LIMIT);
}

/** Lookup por slug, limitado al mismo set que `getCatalogs`. */
const publishedBySlug = new Map(getCatalogs().map((c) => [c.slug, c]));
export function getCatalogBySlug(slug: string): CatalogPdf | undefined {
  return publishedBySlug.get(slug);
}

/** Peso legible, para avisarle a quien está en datos móviles. */
export function formatSize(bytes: number): string {
  const mb = bytes / 1048576;
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
}
