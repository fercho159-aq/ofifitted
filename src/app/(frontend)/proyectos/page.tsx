import type { Metadata } from "next";
import Link from "next/link";

import { PartnersSection } from "@/components/projects/PartnersSection";
import { ProcessSection } from "@/components/projects/ProcessSection";
import { ProjectQuoteSection } from "@/components/projects/ProjectQuoteSection";
import { SpacesSection } from "@/components/projects/SpacesSection";
import { VideoReel } from "@/components/projects/VideoReel";
import { AutoplayVideo } from "@/components/ui/AutoplayVideo";
import { Reveal, RevealGroup, RevealItem } from "@/components/ui/Reveal";
import { waMessages, whatsappUrl } from "@/lib/site";

export const metadata: Metadata = {
  title: "Proyectos corporativos llave en mano",
  description:
    "Equipamiento integral de oficinas, salas de juntas, lobbies y áreas comunes para empresas, arquitectos, constructoras y desarrolladores. Fabricación propia, entrega e instalación.",
};

const AUDIENCES = [
  {
    title: "Empresas medianas y grandes",
    body: "Corporativos, mudanzas y expansiones. Unificamos acabados en todas las áreas, coordinamos entregas y facturamos en una sola orden.",
    icon: (
      <path d="M3 21h18M9 8h1M9 12h1M9 16h1M14 8h1M14 12h1M14 16h1M5 21V5a2 2 0 012-2h10a2 2 0 012 2v16" />
    ),
  },
  {
    title: "Arquitectos e interioristas",
    body: "Fabricamos sobre tu especificación. Ajustamos medidas, acabados y materiales al proyecto sin mover tus tiempos.",
    icon: <path d="M2 20h20M5 20V8.5L12 3l7 5.5V20M9 20v-4a3 3 0 016 0v4" />,
  },
  {
    title: "Constructoras y contratistas",
    body: "Mobiliario como una partida más de la obra: volumen, calendario y un solo proveedor responsable.",
    icon: <path d="M2 18h20M4 18v-3a8 8 0 0116 0v3M12 7V4M9 7h6" />,
  },
  {
    title: "Desarrolladores inmobiliarios",
    body: "Amenidades, lobbies, oficinas muestra y áreas comunes listas para entregar o comercializar.",
    icon: <path d="M4 21V10l8-6 8 6v11M9 21v-6h6v6" />,
  },
];

const ADVANTAGES = [
  {
    title: "Precio de fábrica",
    body: "Sin distribuidores ni intermediarios. El precio sale de la planta directo a tu orden de compra.",
  },
  {
    title: "Fabricación a medida",
    body: "Ajustamos dimensiones al plano sin modificar el precio. El mueble se hace para tu espacio.",
  },
  {
    title: "Un solo proveedor",
    body: "Escritorios, sillas, recepciones y almacenamiento de la misma planta. Una factura, una entrega.",
  },
  {
    title: "Soporte a largo plazo",
    body: "Tenemos el molde. Dentro de dos años fabricamos piezas adicionales con el mismo acabado.",
  },
];

export default async function ProyectosPage() {
  return (
    <>
      {/* ── Hero ──
          Mismo lenguaje que el hero de la Home (rediseño 2026-12 ·
          referencia Gebesa): fondo blanco, acento rojo y el media
          CONTENIDO a su tamaño nativo (assets 540×960 verticales),
          nunca a pantalla completa — así no se pixela. */}
      <section className="relative overflow-hidden bg-white">
        <span
          aria-hidden
          className="absolute top-0 left-0 z-20 h-[2px] w-full bg-accent-600"
        />

        <div className="container-page grid grid-cols-1 items-center gap-y-12 pt-28 pb-16 md:grid-cols-12 md:gap-x-12 md:pt-32 md:pb-24 lg:min-h-[78svh]">
          <div className="md:col-span-7 lg:col-span-6">
            <Reveal>
              <p className="eyebrow flex items-center gap-3 text-accent-600">
                <span className="inline-block h-px w-10 bg-accent-600" />
                Proyectos corporativos llave en mano
              </p>
              <h1 className="heading-hero mt-6 text-[clamp(2.2rem,5.6vw,4.6rem)]! leading-[1.0]! tracking-[-0.01em] text-ink-900">
                Un solo proveedor{" "}
                <span className="text-ink-400">
                  para equipar todo tu proyecto.
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-ink-600 md:text-lg">
                Oficinas, open spaces, salas de juntas, lobbies y áreas
                comunes. Proyectamos sobre tu plano, fabricamos en planta
                propia, entregamos e instalamos con fecha comprometida.
              </p>
            </Reveal>
            <Reveal delay={0.15}>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="#cotizar"
                  className="group inline-flex items-center justify-center gap-2 bg-accent-600 px-8 py-4 text-sm font-medium text-white transition-colors hover:bg-accent-700"
                >
                  Cotiza tu proyecto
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
                </Link>
                <a
                  href={whatsappUrl(waMessages.consult)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center border border-ink-200 px-8 py-4 text-sm font-medium text-ink-800 transition-colors hover:border-ink-400 hover:bg-ink-50"
                >
                  Agendar asesoría
                </a>
              </div>
            </Reveal>
          </div>

          {/* Columna media: el recorrido va contenido a su tamaño nativo
              (540×960 vertical) → se ve nítido, no estirado a pantalla
              completa como antes. */}
          <div className="md:col-span-5 md:col-start-8">
            <Reveal delay={0.1}>
              <div className="relative mx-auto aspect-[4/5] w-full max-w-[460px] overflow-hidden rounded-2xl bg-ink-100 shadow-lift lg:ml-auto">
                <AutoplayVideo
                  src="/videos/open-space.mp4"
                  poster="/videos/open-space.webp"
                  label="Open space equipado por Ofifitted, recorrido ilustrativo"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <span
                  aria-hidden
                  className="absolute top-3 left-3 border border-white/25 bg-black/30 px-2 py-0.5 text-[10px] tracking-wide text-white/90 uppercase backdrop-blur-sm"
                >
                  Ilustrativo · IA
                </span>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── Para quién / Audiences ──
          Grid 4 cards estilo "ficha técnica" con el mismo lenguaje que
          PartnersSection (número tabular arriba a la derecha, icono
          rojo arriba a la izquierda, línea roja superior que crece al
          hover). */}
      <section className="scroll-mt-24 bg-paper">
        <div className="container-page py-20 md:py-28">
          <div className="max-w-2xl">
            <Reveal>
              <p className="eyebrow flex items-center gap-3 text-accent-600">
                <span className="inline-block h-px w-10 bg-accent-600" />
                ¿Con quién trabajamos?
              </p>
              <h2 className="heading-section mt-4">
                Para quien decide{" "}
                <span className="text-ink-500">
                  y ejecuta proyectos completos.
                </span>
              </h2>
            </Reveal>
          </div>

          <RevealGroup
            className="mt-14 grid border-t border-ink-200 sm:grid-cols-2 lg:grid-cols-4"
            step={0.08}
          >
            {AUDIENCES.map((item, i) => (
              <RevealItem
                key={item.title}
                /* Divisores: border-right entre columnas, border-bottom en
                   la fila superior en móvil. Se calcula por índice y por
                   el total de columnas del breakpoint. La última de cada
                   fila no lleva right border. */
                className={
                  "group relative border-b border-ink-200 sm:border-b-0 " +
                  // sm (2 cols): la 1ra y 3ra llevan right border
                  (i % 2 === 0 ? "sm:border-r sm:border-r-ink-200 " : "") +
                  // lg (4 cols): quita el right border de la 2da (índice 1)
                  // y añade al 2do y 3ro
                  "lg:border-r lg:border-r-ink-200 " +
                  (i === AUDIENCES.length - 1 ? "lg:border-r-transparent " : "")
                }
              >
                <span
                  aria-hidden
                  className="absolute top-0 left-0 h-[2px] w-0 bg-accent-600 transition-all duration-500 ease-[var(--ease-brand)] group-hover:w-full"
                />
                <article className="h-full p-6 md:p-8">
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
                      className="text-accent-600"
                      aria-hidden
                    >
                      {item.icon}
                    </svg>
                    <span className="font-[family-name:var(--font-display)] text-xs tabular-nums text-ink-400">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </div>
                  <h3 className="mt-5 font-[family-name:var(--font-display)] text-lg font-medium text-ink-900">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-600">
                    {item.body}
                  </p>
                </article>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </section>

      <SpacesSection />
      <VideoReel />
      <ProcessSection />
      <PartnersSection />

      {/* ── Por qué Ofifitted / Advantages ──
          Grid 2x2 con cada ventaja numerada y top-border grueso tipo
          Testimonials. Fondo sand-100 para marcar ritmo con el navy de
          PartnersSection. */}
      <section className="bg-sand-100">
        <div className="container-page py-20 md:py-28">
          <div className="max-w-2xl">
            <Reveal>
              <p className="eyebrow flex items-center gap-3 text-accent-600">
                <span className="inline-block h-px w-10 bg-accent-600" />
                Por qué Ofifitted
              </p>
              <h2 className="heading-section mt-4">
                Lo que un intermediario{" "}
                <span className="text-slate-600">no puede ofrecer.</span>
              </h2>
            </Reveal>
          </div>

          <RevealGroup
            className="mt-14 grid gap-x-10 gap-y-12 md:grid-cols-2"
            step={0.09}
          >
            {ADVANTAGES.map((item, i) => (
              <RevealItem key={item.title}>
                <div className="border-t-2 border-ink-900 pt-6">
                  <span className="font-[family-name:var(--font-display)] text-sm tabular-nums text-accent-600">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-2 font-[family-name:var(--font-display)] text-xl font-medium text-ink-900">
                    {item.title}
                  </h3>
                  <p className="mt-3 max-w-md text-sm leading-relaxed text-ink-700">
                    {item.body}
                  </p>
                </div>
              </RevealItem>
            ))}
          </RevealGroup>

          <Reveal delay={0.1}>
            <p className="mt-14 border-t border-ink-900/15 pt-6 text-sm text-ink-600">
              ¿Quieres revisar líneas y acabados antes?{" "}
              <Link
                href="/catalogo"
                className="font-medium text-ink-900 underline underline-offset-4 hover:text-brand-600"
              >
                Ver catálogo general
              </Link>{" "}
              ·{" "}
              <Link
                href="/catalogos"
                className="font-medium text-ink-900 underline underline-offset-4 hover:text-brand-600"
              >
                Catálogos PDF
              </Link>
            </p>
          </Reveal>
        </div>
      </section>

      <ProjectQuoteSection />
    </>
  );
}
