import Link from "next/link";

import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { PARTNER_BENEFITS } from "@/lib/projects";
import { waMessages, whatsappUrl } from "@/lib/site";

/**
 * Socios comerciales (Fase 2 · H3 · parte 5a).
 *
 * Pivota de `bg-brand-700` a `bg-navy-800`: una navy más saturada,
 * distinta del azul del logo, que marca esta sección como "mensaje a
 * profesionales" y rompe el bloque de tres oscuros seguidos (process
 * en plum, video en ink, partners en navy).
 *
 * El grid de beneficios pasa de "tarjetas con gap blanco" a columnas
 * delgadas con divider interno: menos ruido visual y se lee como una
 * ficha de condiciones comerciales, no como cards sueltas.
 */
export function PartnersSection({ id = "socios" }: { id?: string }) {
  return (
    <section id={id} className="scroll-mt-24 bg-navy-800 text-white">
      <div className="container-page grid gap-12 py-20 md:py-28 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
        <Reveal>
          <p className="eyebrow flex items-center gap-3 text-accent-400">
            <span className="inline-block h-px w-10 bg-accent-400" />
            Arquitectos · Constructoras · Desarrolladores
          </p>
          <h2 className="heading-section mt-4 text-white">
            Tu socio de mobiliario{" "}
            <span className="text-sand-100/55">para cada obra.</span>
          </h2>
          <p className="mt-5 max-w-md leading-relaxed text-white/75">
            Especificas el proyecto; nosotros lo fabricamos y lo entregamos a
            tiempo. Trabajamos con despachos de arquitectura, interioristas,
            constructoras y desarrolladores inmobiliarios en proyectos de
            cualquier escala.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row lg:flex-col 2xl:flex-row">
            <a
              href={whatsappUrl(waMessages.partner)}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center justify-center gap-2 bg-accent-600 px-7 py-4 text-sm font-medium text-white transition-colors hover:bg-accent-700"
            >
              Solicitar condiciones para socios
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                aria-hidden
                className="transition-transform duration-300 group-hover:translate-x-0.5"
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
            <Link
              href="/catalogos"
              className="inline-flex items-center justify-center border border-white/30 px-7 py-4 text-sm font-medium text-white transition-colors hover:border-white/70 hover:bg-white/5"
            >
              Descargar catálogos técnicos
            </Link>
          </div>
        </Reveal>

        {/* Grid con divisores sutiles en vez del truco de gap-px:
            un solo borde superior que recorre los 4 beneficios y
            separators verticales entre columnas. Más limpio que los
            rectángulos flotando con el fondo que los sangra. */}
        <RevealGroup
          className="grid border-t border-white/15 sm:grid-cols-2"
          step={0.08}
        >
          {PARTNER_BENEFITS.map((item, i) => (
            <RevealItem
              key={item.title}
              /* Dividers: sm > abajo + izquierda (salvo la última fila y
                 columna izquierda). Se dibujan con border condicional
                 según el índice. Si crece a 6 beneficios, se adapta. */
              className={
                "group relative border-b border-white/15 sm:border-b " +
                (i % 2 === 1 ? "sm:border-l sm:border-l-white/15 " : "") +
                (i >= PARTNER_BENEFITS.length - (PARTNER_BENEFITS.length % 2 === 0 ? 2 : 1)
                  ? "sm:border-b-transparent "
                  : "")
              }
            >
              {/* Línea roja superior que crece al hover (mismo gesto que
                  el bento y el video reel). */}
              <span
                aria-hidden
                className="absolute top-0 left-0 h-[2px] w-0 bg-accent-600 transition-all duration-500 ease-[var(--ease-brand)] group-hover:w-full"
              />
              <div className="h-full p-6 md:p-8">
                <div className="flex items-start justify-between gap-4">
                  <svg
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-accent-400"
                    aria-hidden
                  >
                    {item.icon}
                  </svg>
                  <span className="font-[family-name:var(--font-display)] text-xs tabular-nums text-white/40">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                </div>
                <h3 className="mt-5 font-[family-name:var(--font-display)] text-lg font-medium text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-white/70">
                  {item.body}
                </p>
              </div>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  );
}
