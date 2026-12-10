import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

import { ProjectsBanner } from "@/components/home/ProjectsBanner";
import { ViewerTeaser } from "@/components/home/ViewerTeaser";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import {
  getCatalogStats,
  getCategoryCover,
  getChildren,
  getProductBySlug,
  getRootCategories,
  getVisualizableProducts,
} from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Catálogo",
  description:
    "Todo el mobiliario de oficina que fabricamos: sillas, escritorios, recepciones, almacenamiento y líneas especiales.",
};

/**
 * Listado raíz del catálogo (Fase 2 · H5 · parte 2).
 *
 * Mantiene la lógica (categorías root + sublíneas visibles) pero cambia
 * el tratamiento visual: hero con línea roja y titular en dos tonos,
 * grid de categorías con fondo sand-100 en los visores y micro-detalle
 * de hover alineado al resto del rediseño.
 */
export default async function CatalogPage() {
  const roots = await getRootCategories();
  const visualizable = await getVisualizableProducts();
  const teaserProduct =
    (await getProductBySlug("altus-2")) ??
    visualizable.find((p) => p.cutout) ??
    null;
  const stats = await getCatalogStats();

  const cards = await Promise.all(
    roots.map(async (category) => ({
      category,
      cover: await getCategoryCover(category),
      children: (await getChildren(category)).slice(0, 5),
    })),
  );

  return (
    <>
      <section className="border-b border-ink-200 bg-paper">
        <div className="container-page py-16 md:py-24">
          <Reveal>
            <p className="eyebrow flex items-center gap-3 text-accent-600">
              <span className="inline-block h-px w-10 bg-accent-600" />
              Catálogo general
            </p>
            <h1 className="heading-section mt-4 max-w-3xl">
              {stats.products} modelos,{" "}
              <span className="text-ink-500">todos fabricados por nosotros.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-ink-600">
              Lo que ves aquí es lo que sale de nuestra planta. Cualquier
              modelo se puede ajustar en medida, acabado y tapiz: mándanos tu
              requerimiento y lo fabricamos.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="container-page py-16 md:py-20">
        <RevealGroup
          className="grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3"
          step={0.06}
        >
          {cards.map(({ category, cover, children }, i) => {
            return (
              <RevealItem key={category.slug}>
                <article>
                  <Link href={`/catalogo/${category.slug}`} className="group block">
                    <div className="relative aspect-4/3 overflow-hidden bg-sand-100">
                      {/* Línea roja superior que crece al hover. */}
                      <span
                        aria-hidden
                        className="absolute top-0 left-0 z-10 h-[2px] w-0 bg-accent-600 transition-all duration-500 ease-[var(--ease-brand)] group-hover:w-full"
                      />
                      {/* Número tabular arriba a la derecha — mismo gesto
                          que las cards del bento y del VideoReel. */}
                      <span className="absolute top-3 right-3 z-10 font-[family-name:var(--font-display)] text-xs tabular-nums text-ink-400">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {cover ? (
                        <Image
                          src={cover.src}
                          alt={category.name}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          placeholder="blur"
                          blurDataURL={cover.blurDataURL}
                          className="object-contain p-6 transition-transform duration-700 ease-[var(--ease-brand)] group-hover:scale-105"
                        />
                      ) : (
                        <div className="absolute inset-0 bg-ink-100" />
                      )}
                    </div>

                    <div className="mt-5 flex items-baseline justify-between gap-3">
                      <h2 className="font-[family-name:var(--font-display)] text-xl font-medium text-ink-900 transition-colors group-hover:text-accent-600">
                        {category.name}
                      </h2>
                      <span className="text-xs tabular-nums text-ink-400">
                        {category.productCount} modelos
                      </span>
                    </div>
                  </Link>

                  {children.length > 0 && (
                    <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-1">
                      {children.map((child) => (
                        <li key={child.slug}>
                          <Link
                            href={`/catalogo/${child.slug}`}
                            className="text-sm text-ink-500 transition-colors hover:text-accent-600"
                          >
                            {child.name}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              </RevealItem>
            );
          })}
        </RevealGroup>
      </section>

      {/* Quien llega por una pieza suelta también puede necesitar el
          espacio completo: se le ofrece el servicio de proyectos. */}
      <ProjectsBanner />
      <ViewerTeaser product={teaserProduct} total={visualizable.length} />
    </>
  );
}
