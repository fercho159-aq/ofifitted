"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { AutoplayVideo } from "@/components/ui/AutoplayVideo";
import type { ProductImage } from "@/lib/catalog";
import { EASE } from "@/lib/motion";
import { waMessages, whatsappUrl } from "@/lib/site";

type Props = {
  /**
   * Imagen de respaldo (pasada desde src/app/page.tsx como primera foto
   * del catálogo). Hoy solo se usa como `blurDataURL` del poster de la
   * primera slide — todos los posters viven en public/videos/*.webp.
   */
  image: ProductImage;
};

/* ────────────────────────────────────────────────────────────────────
   Slider del home (rediseño 2026-12 · referencia Gebesa).

   Cada slide cuenta UNA cosa (fabricante, a medida, calidad, llave en
   mano). Son narrativas completas, no variaciones tibias del mismo copy.

   Layout CLARO: texto a la izquierda sobre blanco + media CONTENIDO a la
   derecha. Los assets (public/videos/*.webp|mp4) son verticales 540×960;
   por eso NO van a pantalla completa (ahí se estiraban y pixelaban), sino
   en un marco a su tamaño nativo → se ven nítidos. Crossfade entre slides.

   Autoplay 5 s con pausa en hover y en focus-within. Respeta
   prefers-reduced-motion al 100 %: sin autoplay, fade instantáneo entre
   slides si el usuario navega a mano.                                  */

type SlideMedia =
  | { kind: "video"; src: string; poster: string }
  | { kind: "image"; src: string };

type Slide = {
  id: string;
  media: SlideMedia;
  eyebrow: string;
  headline: { top: string; bottom: string };
  body: string;
  cta: { href: string; label: string; external?: boolean };
};

const AUTOPLAY_MS = 5000;
const SWIPE_THRESHOLD = 60; // px

export function Hero({ image }: Props) {
  const reduced = useReducedMotion();

  /* Los slides viven dentro del componente para capturar `image` en el
     poster blur de la primera. Si crecen, se saca a /lib/home-slides.ts. */
  const slides: Slide[] = [
    {
      id: "fabricante",
      media: {
        kind: "video",
        src: "/videos/open-space.mp4",
        poster: "/videos/open-space.webp",
      },
      eyebrow: "Fabricante directo · Planta en México",
      headline: {
        top: "Mobiliario integral",
        bottom: "para proyectos de alto nivel.",
      },
      body: "Oficinas, salas de juntas, lobbies y áreas comunes. Fabricamos en planta propia, instalamos y entregamos con un solo responsable.",
      cta: { href: "/proyectos#cotizar", label: "Cotiza tu proyecto" },
    },
    {
      id: "a-medida",
      media: { kind: "image", src: "/videos/benching.webp" },
      eyebrow: "Diseño a tu medida",
      headline: {
        top: "Estaciones de trabajo",
        bottom: "pensadas para tu equipo.",
      },
      body: "Mándanos el plano. Te devolvemos layout, mobiliario y tiempos por partida. Sin costo y sin compromiso.",
      cta: { href: "/proyectos#cotizar", label: "Mándanos tu plano" },
    },
    {
      id: "calidad",
      media: { kind: "image", src: "/videos/direccion.webp" },
      eyebrow: "Calidad de planta",
      headline: {
        top: "Desde la primera unidad",
        bottom: "hasta la quinientas.",
      },
      body: "Acabados consistentes y control del proceso completo. La diferencia que se nota a los dos años de uso.",
      cta: { href: "/proyectos", label: "Ver proyectos" },
    },
    {
      id: "llave-en-mano",
      media: { kind: "image", src: "/videos/gabinetes.webp" },
      eyebrow: "Para tu proyecto",
      headline: {
        top: "Un solo responsable,",
        bottom: "de principio a fin.",
      },
      body: "Fabricamos, transportamos e instalamos. Sin subcontratas sorpresa, sin cambios de alcance.",
      cta: {
        href: whatsappUrl(waMessages.consult),
        label: "Agendar asesoría",
        external: true,
      },
    },
  ];

  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  const goTo = useCallback(
    (next: number) => {
      const len = slides.length;
      setIndex(((next % len) + len) % len);
    },
    [slides.length]
  );
  const next = useCallback(() => goTo(index + 1), [goTo, index]);
  const prev = useCallback(() => goTo(index - 1), [goTo, index]);

  /* Autoplay. Se arma como timeout por slide (no setInterval) para que
     reiniciar al cambiar de slide sea limpio. Si el usuario avanza a mano,
     el `index` cambia y el efecto se vuelve a montar con el nuevo timer. */
  useEffect(() => {
    if (reduced || paused) return;
    const id = window.setTimeout(next, AUTOPLAY_MS);
    return () => window.clearTimeout(id);
  }, [index, paused, reduced, next]);

  /* Pausa al perder visibilidad (otra pestaña, menú abierto, teclado). */
  useEffect(() => {
    const onVisibility = () => setPaused(document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  /* Teclado: flechas izq/der mientras el hero esté en pantalla. Se ignora
     cuando el foco está dentro de un input/textarea del propio hero. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable]")) return;
      // Solo si el hero sigue visible: el usuario que ya está scrolleado
      // en la sección 5 no espera que las flechas muevan el carrusel.
      const rect = sectionRef.current?.getBoundingClientRect();
      if (!rect || rect.bottom < 100) return;
      e.key === "ArrowRight" ? next() : prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  /* Swipe táctil. Pointer events para cubrir mouse-drag también sin
     montar listeners dobles. Se mide solo el delta horizontal; vertical
     se deja al scroll. */
  const pointerStart = useRef<{ x: number; y: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse") return; // mouse usa las flechas, no drag
    pointerStart.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = pointerStart.current;
    pointerStart.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) < SWIPE_THRESHOLD || Math.abs(dy) > Math.abs(dx)) return;
    dx < 0 ? next() : prev();
  };

  const current = slides[index];

  return (
    <section
      ref={sectionRef}
      aria-roledescription="carousel"
      aria-label="Proyectos destacados de Ofifitted"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      className="relative overflow-hidden bg-white"
    >
      {/* Hilo rojo de 2 px cruzando el ancho — único acento de color. */}
      <span
        aria-hidden
        className="absolute top-0 left-0 z-30 h-[2px] w-full bg-accent-600"
      />

      {/* ── Contenido: texto a la izquierda, media contenido a la derecha ── */}
      <div
        className="container-page grid grid-cols-1 items-center gap-y-10 pt-28 pb-14 md:grid-cols-12 md:gap-x-12 md:pt-32 md:pb-20 lg:min-h-[84svh]"
        role="group"
        aria-roledescription="slide"
        aria-label={`${index + 1} de ${slides.length}`}
      >
        {/* Columna principal: el copy rota por slide. */}
        <div className="md:col-span-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={reduced ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -16 }}
              transition={{ duration: 0.55, ease: EASE }}
            >
              <p className="eyebrow flex items-center gap-3 text-accent-600">
                <span className="inline-block h-px w-10 bg-accent-600" />
                {current.eyebrow}
              </p>

              <h1 className="heading-hero mt-6 text-[clamp(2.2rem,5.6vw,4.8rem)]! leading-[0.98]! tracking-[-0.01em] text-ink-900">
                {current.headline.top}
                <br />
                <span className="text-ink-400">{current.headline.bottom}</span>
              </h1>

              <p className="mt-7 max-w-xl text-base leading-relaxed text-ink-600 md:text-lg">
                {current.body}
              </p>

              <div className="mt-9">
                {current.cta.external ? (
                  <a
                    href={current.cta.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group inline-flex items-center justify-center gap-2 bg-accent-600 px-9 py-4 text-sm font-medium text-white transition-colors hover:bg-accent-700"
                  >
                    {current.cta.label}
                    <CtaArrow />
                  </a>
                ) : (
                  <Link
                    href={current.cta.href}
                    className="group inline-flex items-center justify-center gap-2 bg-accent-600 px-9 py-4 text-sm font-medium text-white transition-colors hover:bg-accent-700"
                  >
                    {current.cta.label}
                    <CtaArrow />
                  </Link>
                )}
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Enlace discreto al catálogo — no rota con el slide. */}
          <p className="mt-6 text-sm text-ink-500">
            ¿Buscas piezas individuales?{" "}
            <Link
              href="/catalogo"
              className="text-ink-800 underline underline-offset-4 hover:text-accent-600"
            >
              Ver catálogo general
            </Link>
          </p>

          {/* ── Controles del carrusel: dots a la izquierda, flechas a la derecha ── */}
          <div className="mt-10 flex items-center justify-between gap-6">
            <nav aria-label="Ir a slide" className="flex items-center gap-2 tabular-nums">
              {slides.map((s, i) => {
                const active = i === index;
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => goTo(i)}
                    aria-current={active ? "true" : undefined}
                    aria-label={`Slide ${i + 1}: ${s.eyebrow}`}
                    className="group flex items-center gap-2 py-2"
                  >
                    <span
                      className={`font-[family-name:var(--font-display)] text-xs transition-colors ${
                        active ? "text-ink-900" : "text-ink-400 group-hover:text-ink-600"
                      }`}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span
                      className={`h-[2px] origin-left transition-all duration-500 ease-[var(--ease-brand)] ${
                        active
                          ? "w-10 bg-accent-600 opacity-100"
                          : "w-5 bg-ink-300 opacity-70 group-hover:opacity-100"
                      }`}
                    />
                  </button>
                );
              })}
            </nav>

            <div className="hidden items-center gap-2 sm:flex">
              <ArrowButton direction="prev" onClick={prev} label="Slide anterior" />
              <ArrowButton direction="next" onClick={next} label="Slide siguiente" />
            </div>
          </div>
        </div>

        {/* Columna media: el asset va contenido a su tamaño nativo (los
            archivos son 540×960 verticales), así se ve nítido en vez de
            estirado a pantalla completa. Crossfade entre slides. */}
        <div className="md:col-span-6 md:col-start-7 lg:col-span-5 lg:col-start-8">
          <div className="relative mx-auto aspect-[4/5] w-full max-w-[440px] overflow-hidden rounded-2xl bg-ink-100 shadow-lift lg:ml-auto">
            <AnimatePresence initial={false} mode="sync">
              <motion.div
                key={current.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.9, ease: EASE }}
                className="absolute inset-0"
              >
                {current.media.kind === "video" ? (
                  <AutoplayVideo
                    src={current.media.src}
                    poster={current.media.poster}
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                ) : (
                  <Image
                    src={current.media.src}
                    alt=""
                    fill
                    priority={index === 0}
                    sizes="(max-width: 768px) 440px, 33vw"
                    placeholder="blur"
                    blurDataURL={image.blurDataURL}
                    className="object-cover"
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* ── Tira "incluye" — fila limpia bajo el hero ── */}
      <div className="border-t border-ink-100 bg-ink-50/60">
        <div
          className="container-page grid grid-cols-2 gap-x-8 gap-y-6 py-8 md:grid-cols-4"
          aria-label="Lo que incluye un proyecto Ofifitted"
        >
          <StatRow value="Llave en mano" label="proyecto, fabricación e instalación" />
          <StatRow value="Sobre plano" label="asesoría técnica y layout" />
          <StatRow value="Planta propia" label="precio de fábrica por proyecto" />
          <StatRow value="Nacional" label="entregas en toda la República" />
        </div>
      </div>

      {/* Anuncio de accesibilidad: cuenta el slide activo a lectores de
          pantalla sin saturar — usa aria-live polite, no assertive. */}
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        Slide {index + 1} de {slides.length}: {current.eyebrow}
      </p>
    </section>
  );
}

function StatRow({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <span className="block font-[family-name:var(--font-display)] text-lg leading-tight font-medium text-ink-900">
        {value}
      </span>
      <span className="mt-1 block text-xs leading-snug text-ink-500">
        {label}
      </span>
    </div>
  );
}

function CtaArrow() {
  return (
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
  );
}

function ArrowButton({
  direction,
  onClick,
  label,
}: {
  direction: "prev" | "next";
  onClick: () => void;
  label: string;
}) {
  const isNext = direction === "next";
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="group flex h-10 w-10 items-center justify-center border border-ink-200 text-ink-700 transition-colors hover:border-ink-400 hover:bg-ink-50"
    >
      <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden>
        <path
          d={isNext ? "M5 12h14M13 6l6 6-6 6" : "M19 12H5M11 6l-6 6 6 6"}
          stroke="currentColor"
          strokeWidth="1.8"
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );
}
