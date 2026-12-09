import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { CatalogFilter } from "@/components/catalog/CatalogFilter";
import { ProductMedia } from "@/components/product/ProductMedia";
import { ProductCard } from "@/components/ui/ProductCard";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import {
  getChildren,
  getProductBySlug,
  getProductCategories,
  getProductPrimaryCategory,
  getProducts,
  getRelatedProducts,
  getRootCategory,
} from "@/lib/catalog";
import { formatSize, getCatalogBySlug } from "@/lib/catalogs";
import { contact, waMessages, whatsappUrl } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getProducts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) return {};

  const description =
    product.excerpt ||
    product.description.slice(0, 155) ||
    `${product.title}, fabricado por Ofifitted. Cotización a medida y envíos a toda la República Mexicana.`;

  return {
    title: product.title,
    description,
    openGraph: {
      title: product.title,
      description,
      images: product.images[0] ? [{ url: product.images[0].src }] : undefined,
    },
  };
}

/**
 * Ficha de producto rediseñada (Fase 2 · H5).
 *
 * El layout mantiene las dos columnas (medios a la izquierda, decisión
 * a la derecha) porque es lo que una ficha B2B necesita: ver y pedir
 * cotización. Lo que cambia es el tratamiento visual:
 *
 * - Breadcrumb con línea de acento roja como separador.
 * - Titular grande (text-4xl-5xl) para que el producto se lea como
 *   protagonista, no como item de catálogo.
 * - Panel de cotización en plum-900 (fondo oscuro) — es la zona de
 *   conversión del sitio, así que literalmente se destaca sobre el
 *   resto. Color de contraste máximo contra el fondo paper.
 * - Lista de razones numerada estilo "ficha técnica".
 * - "También te puede servir" sobre sand-100 con header en dos tonos.
 */
export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const product = getProductBySlug(slug);
  if (!product) notFound();

  const categories = getProductCategories(product);
  const related = getRelatedProducts(product);
  const primaryCategory = categories[0];

  // Contexto del filtro sticky: línea raíz del mueble y sus subcategorías,
  // resaltando la línea exacta a la que pertenece el producto.
  const filterCategory = getProductPrimaryCategory(product);
  const filterRoot = filterCategory ? getRootCategory(filterCategory) : null;
  const filterSubs = filterRoot ? getChildren(filterRoot) : [];

  return (
    <>
      {filterRoot && filterCategory && (
        <CatalogFilter
          root={filterRoot}
          subcategories={filterSubs}
          activeSlug={filterCategory.slug}
        />
      )}

      <article className="container-page pt-8 pb-16 md:pt-12 md:pb-20">
        {/* Migas con separador tipo "/" en ink-300 (igual que antes).
            Mantiene su rol de navegación discreta. */}
        <nav
          aria-label="Ruta"
          className="mb-6 flex flex-wrap items-center gap-2 text-xs"
        >
          <Link href="/catalogo" className="text-ink-500 hover:text-brand-600">
            Catálogo
          </Link>
          {primaryCategory && (
            <>
              <span className="text-ink-300" aria-hidden>
                /
              </span>
              <Link
                href={`/catalogo/${primaryCategory.slug}`}
                className="text-ink-500 hover:text-brand-600"
              >
                {primaryCategory.name}
              </Link>
            </>
          )}
          <span className="text-ink-300" aria-hidden>
            /
          </span>
          <span className="text-ink-900">{product.title}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-[1.15fr_1fr] lg:gap-14">
          <ProductMedia product={product} />

          {/* ── Columna de decisión ── */}
          <div className="lg:pt-2">
            <Reveal>
              <p className="eyebrow flex items-center gap-3 text-accent-600">
                <span className="inline-block h-px w-10 bg-accent-600" />
                Fabricación propia
              </p>
              <h1 className="mt-4 font-[family-name:var(--font-display)] text-3xl leading-[1.05] font-medium tracking-[-0.01em] text-ink-900 md:text-4xl lg:text-5xl">
                {product.title}
              </h1>

              {categories.length > 0 && (
                <ul className="mt-5 flex flex-wrap gap-2">
                  {categories.map((category) => (
                    <li key={category.slug}>
                      <Link
                        href={`/catalogo/${category.slug}`}
                        className="inline-flex border border-ink-200 px-3 py-1 text-xs text-ink-600 transition-colors hover:border-brand-600 hover:text-brand-600"
                      >
                        {category.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}

              {product.description && (
                <div className="mt-8 border-t border-ink-200 pt-6">
                  <h2 className="eyebrow mb-3 text-ink-400">Descripción</h2>
                  <p className="leading-relaxed whitespace-pre-line text-ink-700">
                    {product.description}
                  </p>
                </div>
              )}

              {/* ── Panel de cotización ──
                  Rediseño minimalista (estilo Requiez): tarjeta clara con
                  filamento rojo arriba, en vez del panel oscuro. Sigue siendo
                  la zona de conversión, pero más aireada y sobria. */}
              <div className="relative mt-10 border border-ink-200 bg-white p-6 md:p-8">
                <span
                  aria-hidden
                  className="absolute top-0 left-0 h-[2px] w-16 bg-accent-600"
                />
                <p className="eyebrow flex items-center gap-3 text-accent-600">
                  <span className="inline-block h-px w-8 bg-accent-600" />
                  Precio a medida
                </p>
                <p className="mt-4 text-sm leading-relaxed text-ink-600">
                  Fabricamos sobre pedido: el precio depende de las medidas,
                  el acabado y el tapiz. Mándanos el modelo y te contestamos
                  con precio y tiempo de entrega.
                </p>

                <a
                  href={whatsappUrl(waMessages.quote(product.title))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group mt-6 flex w-full items-center justify-center gap-2 bg-accent-600 py-4 text-sm font-medium text-white transition-colors hover:bg-accent-700"
                >
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden
                  >
                    <path d="M12.05 21.79h-.01a9.87 9.87 0 01-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.86 9.86 0 01-1.51-5.26c0-5.45 4.44-9.89 9.89-9.89a9.82 9.82 0 016.99 2.9 9.83 9.83 0 012.89 6.99c0 5.45-4.44 9.89-9.88 9.89m8.41-18.3A11.82 11.82 0 0012.05 0C5.5 0 .16 5.34.16 11.89c0 2.1.55 4.14 1.59 5.95L.06 24l6.3-1.65a11.88 11.88 0 005.69 1.45c6.55 0 11.89-5.34 11.89-11.89a11.82 11.82 0 00-3.48-8.4" />
                  </svg>
                  Cotizar por WhatsApp
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    aria-hidden
                    className="transition-transform duration-300 group-hover:translate-x-1"
                  >
                    <path
                      d="M5 12h14M13 6l6 6-6 6"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      fill="none"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </a>

                <div className="mt-5 flex flex-wrap gap-x-5 gap-y-1 border-t border-ink-200 pt-4 text-xs text-ink-400">
                  {contact.phones.map((phone) => (
                    <a
                      key={phone.tel}
                      href={`tel:${phone.tel}`}
                      className="tabular-nums transition-colors hover:text-ink-900"
                    >
                      o llama al {phone.value}
                    </a>
                  ))}
                </div>
              </div>

              {/* ── Razones para no dudar ──
                  Numeradas tipo ficha técnica, con el mismo patrón de
                  número rojo que repite por todo el rediseño. */}
              <ul className="mt-8 space-y-4">
                {[
                  "Fabricación propia: sin intermediarios en el precio",
                  "Medidas, acabado y tapiz ajustables a tu proyecto",
                  "Envíos a toda la República Mexicana",
                ].map((item, i) => (
                  <li
                    key={item}
                    className="flex items-start gap-4 border-t border-ink-200 pt-4"
                  >
                    <span className="font-[family-name:var(--font-display)] text-xs tabular-nums text-accent-600 pt-0.5">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="text-sm leading-relaxed text-ink-700">
                      {item}
                    </span>
                  </li>
                ))}
              </ul>

              {/* ── Lo encuentras en… ──
                  Los PDFs publicados que incluyen esta pieza. El match se
                  resuelve en build desde `catalog-overrides.json`; si un
                  slug ya no está publicado, `getCatalogBySlug` devuelve
                  undefined y se filtra. */}
              {(() => {
                const inCatalogs = product.catalogs
                  .map((slug) => getCatalogBySlug(slug))
                  .filter((c): c is NonNullable<typeof c> => Boolean(c));
                if (inCatalogs.length === 0) return null;
                return (
                  <div className="mt-10 border-t border-ink-200 pt-6">
                    <p className="eyebrow text-ink-400">
                      Lo encuentras en{" "}
                      {inCatalogs.length === 1 ? "este catálogo" : "estos catálogos"}
                    </p>
                    <ul className="mt-3 space-y-2">
                      {inCatalogs.map((c) => (
                        <li key={c.slug}>
                          <a
                            href={c.pdf}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="group flex items-center justify-between gap-3 border border-ink-200 px-4 py-3 transition-colors hover:border-brand-600"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-ink-900 group-hover:text-brand-600">
                                {c.title}
                              </p>
                              <p className="mt-0.5 text-xs text-ink-500">
                                {c.summary}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-2 text-xs text-ink-400">
                              <span>{formatSize(c.sizeBytes)}</span>
                              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden className="text-brand-600">
                                <path
                                  d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"
                                  stroke="currentColor"
                                  strokeWidth="1.7"
                                  fill="none"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                />
                              </svg>
                            </div>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })()}
            </Reveal>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className="border-t border-ink-200 bg-sand-100">
          <div className="container-page py-16 md:py-20">
            <Reveal>
              <p className="eyebrow flex items-center gap-3 text-accent-600">
                <span className="inline-block h-px w-10 bg-accent-600" />
                Relacionados
              </p>
              <h2 className="mt-4 font-[family-name:var(--font-display)] text-2xl font-medium text-ink-900 md:text-3xl">
                También te puede servir,{" "}
                <span className="text-slate-600">
                  misma planta y misma calidad.
                </span>
              </h2>
            </Reveal>

            <RevealGroup
              className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-4"
              step={0.05}
            >
              {related.map((item) => (
                <RevealItem key={item.slug}>
                  <ProductCard product={item} />
                </RevealItem>
              ))}
            </RevealGroup>
          </div>
        </section>
      )}
    </>
  );
}
