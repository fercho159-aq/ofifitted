"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { AutoplayVideo } from "@/components/ui/AutoplayVideo";
import type { ProductImage } from "@/lib/catalog";
import { DURATION, EASE } from "@/lib/motion";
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
   Slider del home (Fase 3 · H7).

   Cada slide cuenta UNA cosa (fabricante, a medida, calidad, llave en
   mano). Son narrativas completas, no variaciones tibias del mismo copy
   — ni Offiho ni Requiez usan slider; esta es nuestra apuesta editorial
   y tiene que justificarse.

   Media: posters WebP de los videos que ya viven en /public/videos. La
   primera slide reemplaza el poster por el video completo porque es el
   first-impression y el movimiento ayuda; las demás son estáticas con
   una Ken-Burns sutil para que el fondo no se sienta muerto.

   Autoplay 5 s con pausa en hover y en focus-within. El tiempo lo
   confirmó el cliente y es más editorial que publicitario — a 3 s se
   siente a tráiler, a 8 s se aburre.

   Respeta prefers-reduced-motion al 100 %: sin autoplay, sin Ken Burns,
   sin parallax (fade instantáneo entre slides si el usuario navega a
   mano).                                                              */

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
      media: { kind: "image", src: "/videos/lockers-color.webp" },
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
      className="relative flex min-h-[100svh] items-end overflow-hidden bg-plum-900"
    >
      {/* ── Línea de acento superior ──
          Hilo rojo de 2 px cruzando el ancho — firma del rediseño. */}
      <span
        aria-hidden
        className="absolute top-0 left-0 z-30 h-[2px] w-full bg-accent-600"
      />

      {/* ── Barra de progreso del slide activo ──
          Línea blanca que crece de 0 a 100 % durante AUTOPLAY_MS. Al
          cambiar de slide se reinicia por el `key`. Se oculta con
          prefers-reduced-motion o con pausa. */}
      {!reduced && (
        <motion.span
          key={`progress-${index}-${paused ? "p" : "r"}`}
          aria-hidden
          initial={{ scaleX: 0 }}
          animate={{ scaleX: paused ? 0 : 1 }}
          transition={{ duration: AUTOPLAY_MS / 1000, ease: "linear" }}
          className="absolute top-0 left-0 z-40 h-[2px] w-full origin-left bg-white/70"
        />
      )}

      {/* ── Fondo con crossfade entre slides ──
          mode="sync" para que el nuevo entre mientras el viejo sale: así
          nunca hay un frame sin fondo. La Ken Burns vive en el motion.div
          interior para que el crossfade sea solo opacidad. */}
      <AnimatePresence initial={false} mode="sync">
        <motion.div
          key={current.id}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.9, ease: EASE }}
          className="absolute inset-0"
        >
          <motion.div
            initial={reduced ? false : { scale: 1 }}
            animate={reduced ? undefined : { scale: 1.08 }}
            transition={{
              duration: (AUTOPLAY_MS + 900) / 1000,
              ease: "linear",
            }}
            className="absolute inset-0 will-change-transform"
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
                sizes="100vw"
                placeholder="blur"
                blurDataURL={image.blurDataURL}
                className="object-cover"
              />
            )}
          </motion.div>

          {/* Oscurecido editorial — mismos dos degradados plum + navy
              que cualquier slide hereda para mantener la lectura. */}
          <div
            aria-hidden
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to top, var(--color-plum-900) 0%, color-mix(in oklab, var(--color-plum-900) 85%, transparent) 35%, color-mix(in oklab, var(--color-plum-900) 20%, transparent) 70%, transparent 100%)",
            }}
          />
          <div
            aria-hidden
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(to right, color-mix(in oklab, var(--color-navy-800) 75%, transparent) 0%, color-mix(in oklab, var(--color-navy-800) 25%, transparent) 55%, transparent 100%)",
            }}
          />
        </motion.div>
      </AnimatePresence>

      {/* ── Contenido ── */}
      <div
        className="container-page relative z-10 grid grid-cols-1 gap-y-12 pt-32 pb-24 md:grid-cols-12 md:gap-x-10 md:pt-40 md:pb-32"
        role="group"
        aria-roledescription="slide"
        aria-label={`${index + 1} de ${slides.length}`}
      >
        {/* Columna principal: el copy rota por slide. */}
        <div className="md:col-span-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.id}
              initial={reduced ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -16 }}
              transition={{ duration: 0.55, ease: EASE }}
            >
              <p className="eyebrow flex items-center gap-3 text-accent-400">
                <span className="inline-block h-px w-10 bg-accent-400" />
                {current.eyebrow}
              </p>

              <h1 className="heading-hero mt-6 text-[clamp(2.4rem,6.4vw,5.6rem)]! leading-[0.98]! tracking-[-0.01em] text-white">
                {current.headline.top}
                <br />
                <span className="text-sand-100/70">
                  {current.headline.bottom}
                </span>
              </h1>

              <p className="mt-8 max-w-xl text-base leading-relaxed text-white/80 md:text-lg">
                {current.body}
              </p>

              <div className="mt-10">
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

          {/* Enlace discreto al catálogo — no rota con el slide, es
              funcional y queda disponible siempre. */}
          <p className="mt-6 text-sm text-white/55">
            ¿Buscas piezas individuales?{" "}
            <Link
              href="/catalogo"
              className="text-white/85 underline underline-offset-4 hover:text-white"
            >
              Ver catálogo general
            </Link>
          </p>
        </div>

        {/* Columna lateral: tira de "incluye" — identidad del sitio, no
            cambia por slide. Es el ancla editorial que amarra el carrusel. */}
        <aside
          className="hidden md:col-span-4 md:col-start-9 md:flex md:flex-col md:justify-end"
          aria-label="Lo que incluye un proyecto Ofifitted"
        >
          <div className="border-l border-white/20 pl-6">
            <p className="eyebrow mb-5 text-white/55">Incluye</p>
            <dl className="space-y-4">
              <StatRow value="Llave en mano" label="proyecto, fabricación e instalación" />
              <StatRow value="Sobre plano" label="asesoría técnica y layout" />
              <StatRow value="Planta propia" label="precio de fábrica por proyecto" />
              <StatRow value="Nacional" label="entregas en toda la República" />
            </dl>
          </div>
        </aside>
      </div>

      {/* ── Controles del carrusel ──
          Dots a la izquierda, flechas a la derecha. En mobile las flechas
          se ocultan: el swipe es la forma natural de avanzar en táctil. */}
      <div className="container-page absolute inset-x-0 bottom-6 z-20 flex items-center justify-between gap-6 md:bottom-10">
        <nav
          aria-label="Ir a slide"
          className="flex items-center gap-2 tabular-nums"
        >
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
                    active ? "text-white" : "text-white/40 group-hover:text-white/70"
                  }`}
                >
                  {String(i + 1).padStart(2, "0")}
                </span>
                <span
                  className={`h-[2px] origin-left bg-white transition-all duration-500 ease-[var(--ease-brand)] ${
                    active
                      ? "w-10 opacity-90"
                      : "w-5 opacity-30 group-hover:opacity-60"
                  }`}
                />
              </button>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 md:flex">
          <ArrowButton
            direction="prev"
            onClick={prev}
            label="Slide anterior"
          />
          <ArrowButton
            direction="next"
            onClick={next}
            label="Slide siguiente"
          />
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
      <dt className="sr-only">{label}</dt>
      <dd>
        <span className="block font-[family-name:var(--font-display)] text-lg leading-tight font-medium text-white">
          {value}
        </span>
        <span className="mt-1 block text-xs leading-snug text-white/55">
          {label}
        </span>
      </dd>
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
      className="group flex h-10 w-10 items-center justify-center border border-white/25 text-white transition-colors hover:border-white/70 hover:bg-white/10"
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
