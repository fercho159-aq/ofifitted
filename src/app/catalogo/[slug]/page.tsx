import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { ProductCard } from "@/components/ui/ProductCard";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import {
  getCategories,
  getCategoryBySlug,
  getChildren,
  getProductsByCategory,
} from "@/lib/catalog";
import { waMessages, whatsappUrl } from "@/lib/site";
import { HIDDEN_CATEGORY_SLUGS } from "@/lib/taxonomy";

type Props = { params: Promise<{ slug: string }> };

/**
 * Imagen de ambiente para el hero de cada categoría (petición del cliente:
 * mismo lenguaje que el home, foto de fondo con oscurecido editorial).
 * Se resuelve por palabra clave del slug/nombre y reutiliza los posters
 * de ambiente que ya viven en /public/videos. Si nada hace match, cae a
 * open-space — nunca queda un hero sin fondo.
 */
const HERO_IMAGES: { match: RegExp; src: string }[] = [
  { match: /escritorio|mesa|benching|centro|estaci/, src: "/videos/benching.webp" },
  { match: /metal|locker|caja-fuerte|fuerte/, src: "/videos/lockers-industriales.webp" },
  { match: /archiv|cajon|libr|credenza|almacen|gabinete/, src: "/videos/cajoneras.webp" },
  { match: /recep/, src: "/videos/open-space.webp" },
  { match: /sillon|sala|espera/, src: "/videos/direccion.webp" },
  {
    match: /silla|operativ|directiv|ejecutiv|visita|interior|restaur|escolar|industrial/,
    src: "/videos/direccion.webp",
  },
];

function categoryHeroImage(slug: string, name: string): string {
  const hay = `${slug} ${name}`.toLowerCase();
  for (const { match, src } of HERO_IMAGES) if (match.test(hay)) return src;
  return "/videos/open-space.webp";
}

export function generateStaticParams() {
  return getCategories()
    .filter((c) => !HIDDEN_CATEGORY_SLUGS.has(c.slug))
    .map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) return {};

  return {
    title: category.name,
    description:
      category.description ||
      `${category.name} de fabricación propia. ${category.productCount} modelos disponibles, cotización a medida y envíos a toda la República.`,
  };
}

/**
 * Listado por categoría (Fase 2 · H5 · parte 3).
 *
 * Mismo esqueleto: migas + hero + sublíneas + grid de productos + CTA
 * de cierre. Cambia el lenguaje visual para alinear con el resto:
 *
 * - Hero sobre sand-100 (neutral cálido) con línea roja en el eyebrow
 *   y titular grande con tracking negativo — el nombre de la categoría
 *   se lee como titular editorial, no como h1 de listado.
 * - Sublíneas como pills con el mismo estilo que los tags de la ficha.
 * - CTA de cierre pasa a panel plum-900 (mismo tratamiento que el
 *   panel de cotización de la ficha): es una zona de conversión y
 *   debe destacar contra el paper del listado.
 */
export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) notFound();

  const products = getProductsByCategory(category);
  const children = getChildren(category);
  const heroImage = categoryHeroImage(category.slug, category.name);

  return (
    <>
      {/* ── Hero / encabezado ──
          Foto de ambiente de fondo con oscurecido editorial (mismos
          degradados plum + navy que el home), texto en blanco. */}
      <section className="relative overflow-hidden bg-plum-900">
        {/* Línea de acento superior — firma del rediseño. */}
        <span
          aria-hidden
          className="absolute top-0 left-0 z-20 h-[2px] w-full bg-accent-600"
        />

        <Image
          src={heroImage}
          alt=""
          fill
          priority
          sizes="100vw"
          className="object-cover"
        />

        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, var(--color-plum-900) 0%, color-mix(in oklab, var(--color-plum-900) 80%, transparent) 45%, color-mix(in oklab, var(--color-plum-900) 30%, transparent) 100%)",
          }}
        />
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to right, color-mix(in oklab, var(--color-navy-800) 75%, transparent) 0%, color-mix(in oklab, var(--color-navy-800) 20%, transparent) 60%, transparent 100%)",
          }}
        />

        <div className="container-page relative z-10 py-16 md:py-24 lg:py-28">
          <Reveal preset="up">
            <nav
              aria-label="Ruta"
              className="mb-6 flex items-center gap-2 text-xs"
            >
              <Link
                href="/catalogo"
                className="text-white/60 hover:text-accent-400"
              >
                Catálogo
              </Link>
              <span className="text-white/30" aria-hidden>
                /
              </span>
              <span className="text-white">{category.name}</span>
            </nav>

            <p className="eyebrow flex items-center gap-3 text-accent-400">
              <span className="inline-block h-px w-10 bg-accent-400" />
              Línea de catálogo
            </p>

            <h1 className="mt-4 max-w-3xl font-[family-name:var(--font-display)] text-4xl leading-[1.05] font-medium tracking-[-0.01em] text-white md:text-5xl lg:text-6xl">
              {category.name}
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/80">
              {category.description ||
                `${products.length} modelos fabricados en nuestra planta. Todos se pueden ajustar en medidas, acabado y tapiz según tu proyecto.`}
            </p>
          </Reveal>

          {children.length > 0 && (
            <RevealGroup className="mt-10 flex flex-wrap gap-2" step={0.04}>
              {children.map((child) => (
                <RevealItem key={child.slug}>
                  <Link
                    href={`/catalogo/${child.slug}`}
                    className="group inline-flex items-baseline gap-2 border border-white/25 bg-white/5 px-4 py-2 text-sm text-white/85 backdrop-blur-sm transition-all hover:border-accent-400 hover:bg-accent-600 hover:text-white"
                  >
                    {child.name}
                    <span className="text-xs tabular-nums text-white/50 transition-colors group-hover:text-white/70">
                      {child.productCount}
                    </span>
                  </Link>
                </RevealItem>
              ))}
            </RevealGroup>
          )}
        </div>
      </section>

      {/* ── Grid de producto ── */}
      <section className="container-page py-14 md:py-20">
        <p className="mb-10 text-sm text-ink-500 tabular-nums">
          {products.length}{" "}
          {products.length === 1 ? "modelo" : "modelos"} en esta línea
        </p>

        {products.length > 0 ? (
          <RevealGroup
            className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4"
            step={0.04}
          >
            {products.map((product, i) => (
              <RevealItem key={product.slug}>
                <ProductCard product={product} priority={i < 4} />
              </RevealItem>
            ))}
          </RevealGroup>
        ) : (
          <div className="border border-dashed border-ink-200 py-16 text-center">
            <p className="text-ink-600">
              Todavía no hay modelos publicados en esta línea.
            </p>
            <a
              href={whatsappUrl(waMessages.category(category.name))}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex bg-accent-600 px-6 py-3 text-sm font-medium text-white hover:bg-accent-700"
            >
              Pregúntanos por WhatsApp
            </a>
          </div>
        )}
      </section>

      {/* ── Cierre: panel oscuro de conversión ── */}
      <section className="bg-paper">
        <div className="container-page py-14 md:py-20">
          <div className="relative bg-plum-900 p-8 text-white md:p-12">
            <span
              aria-hidden
              className="absolute top-0 left-0 h-[2px] w-20 bg-accent-600"
            />
            <div className="grid gap-8 md:grid-cols-[1.4fr_1fr] md:items-end md:gap-12">
              <div>
                <p className="eyebrow flex items-center gap-3 text-accent-400">
                  <span className="inline-block h-px w-10 bg-accent-400" />
                  Fabricación sobre pedido
                </p>
                <h2 className="mt-4 font-[family-name:var(--font-display)] text-3xl leading-tight font-medium text-white md:text-4xl">
                  ¿No encuentras la medida{" "}
                  <span className="text-sand-100/60">o el acabado exacto?</span>
                </h2>
                <p className="mt-5 max-w-xl text-sm leading-relaxed text-white/75">
                  Fabricamos sobre pedido. Mándanos las medidas, el acabado y
                  el tapiz que necesitas y te cotizamos el mueble exacto para
                  tu proyecto.
                </p>
              </div>
              <a
                href={whatsappUrl(waMessages.category(category.name))}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex w-full items-center justify-center gap-2 bg-accent-600 px-8 py-4 text-sm font-medium text-white transition-colors hover:bg-accent-700 md:w-auto"
              >
                Cotizar a medida
                <svg
                  width="15"
                  height="15"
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
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
