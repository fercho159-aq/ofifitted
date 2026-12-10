import Image from "next/image";
import Link from "next/link";

import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { SPACES } from "@/lib/projects";
import { getSpaceImage } from "@/lib/project-images";
import { cn } from "@/lib/utils";

/**
 * Áreas de aplicación — bento grid (Fase 2 · H3 · parte 2).
 *
 * Reemplaza el listado de "tarjeta con imagen arriba y texto abajo" por
 * una retícula asimétrica inspirada en los bento grids editoriales:
 * cada celda es una foto a sangre con el contenido montado encima en
 * un degradado oscuro. Así cada espacio se lee como una referencia
 * visual, no como una ficha de producto.
 *
 * Layout desktop (12 cols × 3 filas):
 *
 *   ┌──────────────┬───────────┐
 *   │              │  OPEN     │  ← fila 1 (20rem)
 *   │  DIRECCIÓN   ├───────────┤
 *   │  (feature)   │  JUNTAS   │  ← fila 2 (20rem)
 *   ├────────┬─────┴───────────┤
 *   │ RECEP  │  COLABORATIVAS  │  ← fila 3 (20rem)
 *   └────────┴─────────────────┘
 *
 * Mobile: todas apiladas, cada una `aspect-4/3`.
 *
 * El mapeo de id → clases de grid se mantiene en un lookup para que
 * el componente no asuma el orden del array y sea obvio qué celda ocupa
 * cada espacio. Si cambia el orden de `SPACES`, el bento no se rompe.
 */

type CellLayout = {
  /** Clases Tailwind para desktop (grid placement). */
  cell: string;
  /** Si la tarjeta es "feature" (muestra body text y tags, titular más grande). */
  feature?: boolean;
  /** Sizes hint para next/image. */
  sizes: string;
};

const LAYOUT: Record<string, CellLayout> = {
  direccion: {
    cell: "md:col-span-7 md:row-span-2",
    feature: true,
    sizes: "(max-width: 768px) 100vw, 58vw",
  },
  "open-space": {
    cell: "md:col-span-5 md:row-span-1 md:col-start-8",
    sizes: "(max-width: 768px) 100vw, 42vw",
  },
  juntas: {
    cell: "md:col-span-5 md:row-span-1 md:col-start-8",
    sizes: "(max-width: 768px) 100vw, 42vw",
  },
  recepcion: {
    cell: "md:col-span-5 md:row-span-1",
    sizes: "(max-width: 768px) 100vw, 42vw",
  },
  colaborativas: {
    cell: "md:col-span-7 md:row-span-1",
    sizes: "(max-width: 768px) 100vw, 58vw",
  },
};

export async function SpacesSection({
  id = "espacios",
  quoteHref = "#cotizar",
}: {
  id?: string;
  quoteHref?: string;
}) {
  const images = await Promise.all(SPACES.map((space) => getSpaceImage(space)));

  return (
    <section id={id} className="scroll-mt-24 bg-paper">
      <div className="container-page py-20 md:py-28">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <Reveal>
            <p className="eyebrow flex items-center gap-3 text-accent-600">
              <span className="inline-block h-px w-10 bg-accent-600" />
              Áreas de aplicación
            </p>
            <h2 className="heading-section mt-4 max-w-2xl">
              Equipamos cada espacio del proyecto,{" "}
              <span className="text-ink-500">con un solo responsable.</span>
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="max-w-sm text-base leading-relaxed text-ink-600">
              Diseño, fabricación, entrega e instalación coordinados por un
              mismo equipo, con acabados consistentes en todo el inmueble.
            </p>
          </Reveal>
        </div>

        <RevealGroup
          className="mt-14 grid auto-rows-[20rem] grid-cols-1 gap-3 md:grid-cols-12"
          step={0.08}
        >
          {SPACES.map((space, i) => {
            const image = images[i];
            const layout = LAYOUT[space.id] ?? {
              cell: "md:col-span-6",
              sizes: "(max-width: 768px) 100vw, 50vw",
            };

            return (
              <RevealItem
                key={space.id}
                className={cn(
                  "relative overflow-hidden",
                  // Mobile: cada tarjeta es 4/3; desktop usa el placement
                  // explícito del bento. auto-rows-[20rem] define la altura
                  // de cada fila en desktop; el aspect-4/3 solo aplica abajo.
                  "aspect-4/3 md:aspect-auto",
                  layout.cell
                )}
              >
                <article className="group relative h-full w-full">
                  {image && (
                    <Image
                      src={image.src}
                      alt=""
                      fill
                      sizes={layout.sizes}
                      placeholder="blur"
                      blurDataURL={image.blurDataURL}
                      className="object-cover transition-transform duration-[900ms] ease-[var(--ease-brand)] group-hover:scale-[1.06]"
                    />
                  )}

                  {/* Degradado doble en paleta nueva: plum desde abajo para
                      anclar el texto, y una capa izquierda sutil en navy
                      para sostener los chips pequeños sin ensuciar la foto. */}
                  <div
                    aria-hidden
                    className="absolute inset-0"
                    style={{
                      background:
                        "linear-gradient(to top, var(--color-plum-900) 0%, color-mix(in oklab, var(--color-plum-900) 70%, transparent) 30%, color-mix(in oklab, var(--color-plum-900) 10%, transparent) 60%, transparent 100%)",
                    }}
                  />

                  {/* Línea roja superior que crece al hover: micro-detalle
                      que marca la celda como "activa" sin cambiar el fondo. */}
                  <span
                    aria-hidden
                    className="absolute top-0 left-0 h-[2px] w-0 bg-accent-600 transition-all duration-500 ease-[var(--ease-brand)] group-hover:w-full"
                  />

                  {/* Contenido: número + titular + (si es feature) body y
                      chips de "incluye". Los enlaces siempre al final. */}
                  <div className="absolute inset-0 flex flex-col justify-end p-6 md:p-7">
                    <span className="font-[family-name:var(--font-display)] text-xs tabular-nums text-accent-400">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <h3
                      className={cn(
                        "mt-1 font-[family-name:var(--font-display)] font-medium leading-[1.1] text-white",
                        layout.feature ? "text-2xl md:text-3xl" : "text-xl md:text-2xl"
                      )}
                    >
                      {space.title}
                    </h3>

                    {layout.feature && (
                      <>
                        <p className="mt-3 max-w-md text-sm leading-relaxed text-white/80">
                          {space.body}
                        </p>
                        <ul className="mt-4 flex flex-wrap gap-1.5">
                          {space.includes.map((item) => (
                            <li
                              key={item}
                              className="border border-white/25 bg-white/5 px-2.5 py-1 text-xs text-white/85 backdrop-blur-sm"
                            >
                              {item}
                            </li>
                          ))}
                        </ul>
                      </>
                    )}

                    <div
                      className={cn(
                        "flex flex-wrap items-center gap-x-5 gap-y-2 text-sm",
                        layout.feature ? "mt-6" : "mt-4"
                      )}
                    >
                      <Link
                        href={quoteHref}
                        className="group/link inline-flex items-center gap-1.5 font-medium text-white transition-colors hover:text-accent-400"
                      >
                        Cotizar este espacio
                        <svg
                          width="13"
                          height="13"
                          viewBox="0 0 24 24"
                          aria-hidden
                          className="transition-transform duration-300 group-hover/link:translate-x-0.5"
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
                      </Link>
                      <Link
                        href={space.catalogHref}
                        className="text-white/65 underline-offset-4 hover:text-white hover:underline"
                      >
                        Ver mobiliario
                      </Link>
                    </div>
                  </div>
                </article>
              </RevealItem>
            );
          })}
        </RevealGroup>
      </div>
    </section>
  );
}
