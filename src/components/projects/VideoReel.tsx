"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { AutoplayVideo } from "@/components/ui/AutoplayVideo";
import { Reveal } from "@/components/ui/Reveal";
import { DURATION, EASE } from "@/lib/motion";
import { SPACE_VIDEOS } from "@/lib/projects";

/**
 * Reel horizontal de videos verticales (Fase 2 · H3 · parte 4).
 *
 * El layout anterior ya usaba scroll-snap, pero las tarjetas eran
 * chicas (~15rem) y el carrusel se leía como una tira de thumbnails.
 * Ahora cada tarjeta ocupa buena parte del viewport (~24rem en
 * desktop, ~72vw en móvil), lleva controles de navegación explícitos y
 * una barra que indica dónde estás en el reel. Tres cambios con un
 * mismo objetivo: que el carrusel se sienta como una experiencia
 * cinemática, no como un listado.
 *
 * El scroll horizontal es nativo (`overflow-x-auto` + `snap-x`): Lenis
 * solo normaliza el scroll vertical del documento, el eje X queda al
 * navegador. Esto preserva el swipe táctil en móvil sin configuración
 * adicional.
 */
export function VideoReel() {
  const anyIllustrative = SPACE_VIDEOS.some((v) => v.illustrative);
  const scrollerRef = useRef<HTMLUListElement>(null);
  const [progress, setProgress] = useState(0);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(true);

  /* Progreso del carrusel: scrollLeft / (scrollWidth - clientWidth).
     Se vuelve a calcular al hacer scroll y al cambiar el tamaño del
     viewport, porque el ancho de tarjeta depende de media queries. */
  const updateProgress = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    if (max <= 0) {
      setProgress(1);
      setCanPrev(false);
      setCanNext(false);
      return;
    }
    const p = el.scrollLeft / max;
    setProgress(p);
    /* Pequeños umbrales para que los botones se deshabiliten solo en
       los extremos reales. Sin esto, el botón "siguiente" sigue activo
       cuando faltan 2px de scroll por un error de redondeo. */
    setCanPrev(el.scrollLeft > 4);
    setCanNext(el.scrollLeft < max - 4);
  }, []);

  useEffect(() => {
    updateProgress();
    const el = scrollerRef.current;
    if (!el) return;
    el.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);
    return () => {
      el.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, [updateProgress]);

  /* Avance por "step": ancho de la primera tarjeta + gap. Mide el DOM
     real en vez de hard-codear un número; así los breakpoints de
     Tailwind no obligan a mantener dos sources of truth. */
  const scrollByCard = useCallback((direction: 1 | -1) => {
    const el = scrollerRef.current;
    if (!el) return;
    const firstCard = el.querySelector<HTMLLIElement>("li");
    if (!firstCard) return;
    const style = getComputedStyle(el);
    const gap = parseFloat(style.columnGap || style.gap || "16");
    const step = firstCard.getBoundingClientRect().width + gap;
    el.scrollBy({ left: step * direction, behavior: "smooth" });
  }, []);

  return (
    <section className="relative bg-ink-900 text-white">
      <div className="container-page pt-20 md:pt-28">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <Reveal>
            <p className="eyebrow flex items-center gap-3 text-accent-400">
              <span className="inline-block h-px w-10 bg-accent-400" />
              Espacios en movimiento
            </p>
            <h2 className="heading-section mt-4 max-w-2xl text-white">
              Así se ve un espacio resuelto{" "}
              <span className="text-sand-100/55">de punta a punta.</span>
            </h2>
          </Reveal>
          {anyIllustrative && (
            <Reveal delay={0.08}>
              <p className="max-w-xs text-xs leading-relaxed text-white/50">
                Recorridos ilustrativos generados con IA, como referencia de
                estilo y distribución. Cada proyecto se diseña sobre tu plano.
              </p>
            </Reveal>
          )}
        </div>
      </div>

      {/* Carrusel. El contenedor se sangra a los lados del viewport
          (no respeta container-page) para que la última tarjeta pueda
          salir por el borde al scrollear — look cinemático. El padding
          interno sí respeta el container para que la primera entre
          alineada al grid del sitio. */}
      <div className="relative mt-12 pb-20 md:mt-16 md:pb-24">
        <ul
          ref={scrollerRef}
          className="flex snap-x snap-mandatory gap-5 overflow-x-auto scroll-px-5 px-5 pb-6 [scrollbar-width:none] md:scroll-px-8 md:px-8 xl:scroll-px-[max(3rem,calc((100vw-88rem)/2+3rem))] xl:px-[max(3rem,calc((100vw-88rem)/2+3rem))] [&::-webkit-scrollbar]:hidden"
          aria-label="Videos ilustrativos de espacios"
        >
          {SPACE_VIDEOS.map((video, i) => (
            <li
              key={video.slug}
              className="relative w-[72vw] max-w-[22rem] shrink-0 snap-start sm:w-[20rem] lg:w-[24rem]"
            >
              <Link href={video.href} className="group block">
                <div className="relative aspect-9/16 overflow-hidden bg-ink-800">
                  <AutoplayVideo
                    src={video.src}
                    poster={video.poster}
                    label={`${video.title}, video ilustrativo`}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-[900ms] ease-[var(--ease-brand)] group-hover:scale-[1.05]"
                  />

                  {/* Degradado inferior en plum para amarrar a la paleta. */}
                  <div
                    aria-hidden
                    className="absolute inset-x-0 bottom-0 h-1/2"
                    style={{
                      background:
                        "linear-gradient(to top, var(--color-plum-900) 0%, color-mix(in oklab, var(--color-plum-900) 55%, transparent) 50%, transparent 100%)",
                    }}
                  />

                  {/* Línea roja que crece al hover (mismo gesto que el
                      bento, mantiene lenguaje consistente). */}
                  <span
                    aria-hidden
                    className="absolute top-0 left-0 h-[2px] w-0 bg-accent-600 transition-all duration-500 ease-[var(--ease-brand)] group-hover:w-full"
                  />

                  {/* Número del video en la esquina. */}
                  <span className="absolute top-4 right-4 font-[family-name:var(--font-display)] text-xs tabular-nums text-white/55">
                    {String(i + 1).padStart(2, "0")} / {String(SPACE_VIDEOS.length).padStart(2, "0")}
                  </span>

                  {video.illustrative && (
                    <span className="absolute top-4 left-4 border border-white/25 bg-white/5 px-2 py-0.5 text-[10px] tracking-wide text-white/85 uppercase backdrop-blur-sm">
                      Ilustrativo · IA
                    </span>
                  )}

                  <div className="absolute inset-x-0 bottom-0 p-5">
                    <p className="font-[family-name:var(--font-display)] text-xl leading-tight font-medium text-white lg:text-2xl">
                      {video.title}
                    </p>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-white/70 transition-colors group-hover:text-accent-400">
                      Ver mobiliario
                      <svg
                        width="12"
                        height="12"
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
                    </p>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        {/* ── Barra de controles: progreso + flechas ──
            Vive en el container-page para alinearse al título. */}
        <div className="container-page">
          <div className="flex items-center gap-6">
            {/* Barra de progreso: scroll relativo del carrusel. */}
            <div className="relative h-[2px] flex-1 bg-white/10">
              <motion.div
                className="absolute top-0 left-0 h-full bg-accent-600"
                animate={{ width: `${Math.max(progress * 100, 6)}%` }}
                transition={{ duration: DURATION.fast, ease: EASE }}
              />
            </div>

            {/* Flechas. En móvil se ocultan: el swipe táctil es más
                natural y los botones ocuparían espacio útil. */}
            <div className="hidden items-center gap-2 md:flex">
              <ArrowButton
                direction="prev"
                disabled={!canPrev}
                onClick={() => scrollByCard(-1)}
              />
              <ArrowButton
                direction="next"
                disabled={!canNext}
                onClick={() => scrollByCard(1)}
              />
            </div>

            {/* Hint de swipe en móvil, solo mientras no hayas scrolleado. */}
            {!canPrev && (
              <span className="eyebrow flex items-center gap-2 text-white/40 md:hidden">
                Desliza
                <svg width="16" height="10" viewBox="0 0 24 14" aria-hidden>
                  <path
                    d="M1 7h21M16 1l6 6-6 6"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    fill="none"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function ArrowButton({
  direction,
  disabled,
  onClick,
}: {
  direction: "prev" | "next";
  disabled?: boolean;
  onClick: () => void;
}) {
  const label = direction === "prev" ? "Video anterior" : "Siguiente video";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="group flex h-11 w-11 items-center justify-center border border-white/25 text-white transition-all duration-300 hover:border-white/70 hover:bg-white/5 disabled:cursor-not-allowed disabled:border-white/10 disabled:text-white/25 disabled:hover:bg-transparent"
    >
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        aria-hidden
        className={
          direction === "prev"
            ? "rotate-180 transition-transform duration-300 group-enabled:group-hover:-translate-x-0.5"
            : "transition-transform duration-300 group-enabled:group-hover:translate-x-0.5"
        }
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
    </button>
  );
}
