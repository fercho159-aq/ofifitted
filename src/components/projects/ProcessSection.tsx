"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useRef, useState } from "react";

import { DURATION, EASE } from "@/lib/motion";
import { PROJECT_STEPS } from "@/lib/projects";
import { cn } from "@/lib/utils";

/**
 * Proceso llave en mano — scroll sticky (Fase 2 · H3 · parte 3).
 *
 * El layout anterior ponía los 5 pasos en una tira horizontal estática
 * que la gente leía en diagonal y olvidaba. Ahora el panel izquierdo
 * queda fijo mientras los pasos pasan a la derecha, uno por viewport,
 * y el número gigante cambia con cada paso. El lector no puede
 * "saltarse" el proceso: tiene que scrollear por él.
 *
 * Fondo plum-900 para romper con la sección anterior (paper claro):
 * aporta ritmo visual y refuerza la paleta del rediseño.
 *
 * El paso activo se detecta por paso, no por scroll global:
 * cada bloque emite `onViewportEnter` cuando el 55% de su altura entra
 * en pantalla. Framer Motion lo gestiona con IntersectionObserver sin
 * que tengamos que escribir uno a mano.
 */
export function ProcessSection() {
  const [active, setActive] = useState(0);
  const reduced = useReducedMotion();
  const ref = useRef<HTMLElement>(null);

  /* Memorizado: cada step recibe este callback con su índice. Sin memo,
     cada render recrea 5 funciones distintas y Framer Motion vuelve a
     montar los observadores. */
  const onEnter = useCallback((i: number) => setActive(i), []);

  return (
    <section
      ref={ref}
      /* Sin `overflow-hidden`: rompe `position: sticky` porque el
         ancestro con overflow distinto de visible actúa como el
         scroll container de la sticky. */
      className="relative bg-plum-900 text-white"
    >
      <div className="container-page py-20 md:py-28">
        {/* Encabezado: mismo patrón que el bento (línea + eyebrow + titular
            en dos tonos) para mantener consistencia visual. */}
        <div className="max-w-3xl">
          <p className="eyebrow flex items-center gap-3 text-accent-400">
            <span className="inline-block h-px w-10 bg-accent-400" />
            Proyecto llave en mano
          </p>
          <h2 className="heading-section mt-4 text-white">
            Del plano al espacio listo para operar,{" "}
            <span className="text-sand-100/60">en cinco pasos.</span>
          </h2>
        </div>

        {/* Grid sticky: 12 cols. Izquierda (4) fijo; derecha (7, offset 1)
            es el track que el usuario scrollea. En móvil se colapsa:
            no hay scroll sticky, los pasos van apilados con el número
            inline arriba de cada uno. */}
        <div className="mt-16 grid grid-cols-1 gap-y-14 md:mt-24 md:grid-cols-12 md:gap-x-10">
          {/* ── Panel izquierdo sticky ── */}
          <aside className="hidden md:col-span-4 md:block">
            <div className="sticky top-28 flex flex-col">
              {/* Número gigante. AnimatePresence lo recicla al cambiar el
                  paso: el nuevo sube desde abajo mientras el anterior
                  sale hacia arriba. Keyed por índice. */}
              <div className="relative h-[8rem] overflow-hidden">
                <AnimatePresence initial={false} mode="popLayout">
                  <motion.span
                    key={active}
                    initial={reduced ? false : { y: "40%", opacity: 0 }}
                    animate={{ y: "0%", opacity: 1 }}
                    exit={reduced ? { opacity: 0 } : { y: "-40%", opacity: 0 }}
                    transition={{ duration: DURATION.slow, ease: EASE }}
                    className="absolute inset-0 font-[family-name:var(--font-display)] text-[8rem] leading-none font-medium tabular-nums text-accent-600"
                  >
                    {PROJECT_STEPS[active].step}
                  </motion.span>
                </AnimatePresence>
              </div>

              {/* Nav vertical con todos los pasos: el activo se expande,
                  los demás quedan en gris. Se puede clicar para saltar
                  entre ellos (scroll al bloque correspondiente). */}
              <nav className="mt-6 border-l border-white/15">
                <ul className="flex flex-col">
                  {PROJECT_STEPS.map((step, i) => (
                    <li key={step.step}>
                      <button
                        type="button"
                        onClick={() => {
                          const target = document.getElementById(
                            `process-step-${i}`
                          );
                          target?.scrollIntoView({
                            behavior: "smooth",
                            block: "center",
                          });
                        }}
                        className={cn(
                          "relative block w-full py-3 pl-6 text-left text-sm transition-colors",
                          i === active
                            ? "text-white"
                            : "text-white/40 hover:text-white/70"
                        )}
                      >
                        {/* Barra lateral del activo: absolute para que
                            cubra el borde del <ul>. */}
                        {i === active && (
                          <motion.span
                            layoutId="process-active-rail"
                            aria-hidden
                            className="absolute top-0 -left-px h-full w-[2px] bg-accent-600"
                            transition={{
                              duration: DURATION.base,
                              ease: EASE,
                            }}
                          />
                        )}
                        <span className="mr-3 font-[family-name:var(--font-display)] text-xs tabular-nums text-white/55">
                          {step.step}
                        </span>
                        {step.title}
                      </button>
                    </li>
                  ))}
                </ul>
              </nav>

              {/* Barra inferior con el progreso general del proceso. */}
              <div className="mt-8 h-[2px] w-full bg-white/10">
                <motion.div
                  className="h-full origin-left bg-accent-600"
                  animate={{
                    scaleX: (active + 1) / PROJECT_STEPS.length,
                  }}
                  transition={{ duration: DURATION.base, ease: EASE }}
                  style={{ transformOrigin: "left" }}
                />
              </div>
              <p className="mt-3 text-xs text-white/50 tabular-nums">
                Paso {String(active + 1).padStart(2, "0")} de{" "}
                {String(PROJECT_STEPS.length).padStart(2, "0")}
              </p>
            </div>
          </aside>

          {/* ── Track derecho con los pasos ── */}
          <div className="md:col-span-7 md:col-start-6">
            {PROJECT_STEPS.map((step, i) => (
              <motion.article
                key={step.step}
                id={`process-step-${i}`}
                onViewportEnter={() => onEnter(i)}
                viewport={{ amount: 0.55, margin: "-20% 0px -20% 0px" }}
                className={cn(
                  // En desktop cada paso ocupa ~80vh para que haya scroll
                  // real entre uno y otro. Mobile es libre.
                  "flex flex-col justify-center py-10 md:min-h-[80svh] md:py-16",
                  // Divider entre pasos solo en mobile.
                  i > 0 && "border-t border-white/10 md:border-t-0"
                )}
              >
                {/* En móvil se ve el número arriba de cada paso; en desktop
                    lo tapa el panel sticky y se oculta. */}
                <span className="font-[family-name:var(--font-display)] text-5xl leading-none font-medium tabular-nums text-accent-600 md:hidden">
                  {step.step}
                </span>

                <motion.h3
                  initial={reduced ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-25% 0px" }}
                  transition={{ duration: DURATION.slow, ease: EASE }}
                  className="mt-4 font-[family-name:var(--font-display)] text-3xl leading-tight font-medium text-white md:mt-0 md:text-5xl"
                >
                  {step.title}
                </motion.h3>

                <motion.p
                  initial={reduced ? false : { opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-25% 0px" }}
                  transition={{
                    duration: DURATION.slow,
                    ease: EASE,
                    delay: 0.1,
                  }}
                  className="mt-6 max-w-xl text-base leading-relaxed text-white/75 md:text-lg"
                >
                  {step.body}
                </motion.p>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
