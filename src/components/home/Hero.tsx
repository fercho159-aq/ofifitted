"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";

import { AutoplayVideo } from "@/components/ui/AutoplayVideo";
import type { ProductImage } from "@/lib/catalog";
import { DURATION, EASE } from "@/lib/motion";
import { waMessages, whatsappUrl } from "@/lib/site";

type Props = {
  image: ProductImage;
};

/**
 * Hero rediseñado (Fase 2 · H3).
 *
 * Partimos del mismo contrato — foto de producto como respaldo — pero
 * ahora el fondo primario es el video `open-space.mp4` a pantalla
 * completa en todas las resoluciones. La imagen queda como poster del
 * video y como fallback para `prefers-reduced-motion`.
 *
 * Capas de oscurecido con `plum-900` y `navy-800` en vez de negro puro:
 * el gradiente lee más editorial, menos fotografía de stock, y amarra
 * el hero a la paleta nueva del rediseño (ver REDESIGN_PLAN.md).
 *
 * La tipografía crece a escala `clamp(2.4rem, 6.4vw, 5.6rem)` y el
 * título se parte en dos tonos (blanco + sand-100) para marcar jerarquía
 * sin cambiar de peso. El layout es un grid de 12 columnas: titular en
 * la izquierda (cols 1-8 en desktop) y una tira vertical de "stats" en
 * la derecha (cols 9-12), apilada en móvil debajo del CTA.
 */
export function Hero({ image }: Props) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });

  /* Parallax más marcado que antes (22% vs 18%): el hero es más alto y
     el movimiento se nota mejor. El contenido sube ligeramente y se
     funde antes para darle protagonismo a la siguiente sección. */
  const mediaY = useTransform(scrollYProgress, [0, 1], ["0%", "22%"]);
  const mediaScale = useTransform(scrollYProgress, [0, 1], [1, 1.08]);
  const contentY = useTransform(scrollYProgress, [0, 1], ["0%", "-14%"]);
  const contentOpacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const accentLineScale = useTransform(scrollYProgress, [0, 0.5], [1, 0]);

  return (
    <section
      ref={ref}
      className="relative flex min-h-[100svh] items-end overflow-hidden bg-plum-900"
    >
      {/* ── Línea de acento superior ──
         Un hilo de 2px del rojo de marca que cruza todo el ancho y se
         encoge al hacer scroll. Pequeño detalle editorial que ancla el
         hero a la paleta antes de leer cualquier palabra. */}
      <motion.div
        aria-hidden
        style={reduced ? undefined : { scaleX: accentLineScale }}
        className="absolute top-0 left-0 z-20 h-[2px] w-full origin-left bg-accent-600"
      />

      {/* ── Fondo ── */}
      <motion.div
        style={reduced ? undefined : { y: mediaY, scale: mediaScale }}
        className="absolute inset-0 -bottom-[22%] will-change-transform"
      >
        {/* Video principal: el open-space muestra el tipo de proyecto que
            vendemos (oficina completa, no una pieza aislada). Poster es
            la misma foto que antes, así no hay "flash" de color antes
            de arrancar el reproductor. */}
        <AutoplayVideo
          src="/videos/open-space.mp4"
          poster={image.src}
          className="absolute inset-0 h-full w-full object-cover"
        />
        {/* Fallback para usuarios con reducir movimiento activo:
            AutoplayVideo ya no reproduce, pero el poster queda como
            imagen estática. Si el video falla, esta imagen entra. */}
        <Image
          src={image.src}
          alt=""
          fill
          priority
          sizes="100vw"
          placeholder="blur"
          blurDataURL={image.blurDataURL}
          className="object-cover opacity-0"
        />

        {/* Oscurecido editorial: dos degradados en paleta nueva. El
            vertical (plum-900) asienta el bloque de texto desde abajo;
            el horizontal (navy-800) baja la exposición del lado
            izquierdo para que el titular blanco no compita con la foto. */}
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

      {/* ── Contenido ── */}
      <motion.div
        style={reduced ? undefined : { y: contentY, opacity: contentOpacity }}
        className="container-page relative z-10 grid grid-cols-1 gap-y-12 pt-32 pb-20 md:grid-cols-12 md:gap-x-10 md:pt-40 md:pb-28"
      >
        {/* Columna principal: titular + bajada + CTAs. */}
        <div className="md:col-span-8">
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURATION.base, ease: EASE }}
            className="eyebrow flex items-center gap-3 text-accent-400"
          >
            <span className="inline-block h-px w-10 bg-accent-400" />
            Proyectos corporativos llave en mano
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 32 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURATION.slow, ease: EASE, delay: 0.1 }}
            className="heading-hero mt-6 text-[clamp(2.4rem,6.4vw,5.6rem)]! leading-[0.98]! tracking-[-0.01em] text-white"
          >
            Mobiliario integral<br />
            <span className="text-sand-100/70">
              para proyectos de alto nivel.
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURATION.base, ease: EASE, delay: 0.22 }}
            className="mt-8 max-w-xl text-base leading-relaxed text-white/80 md:text-lg"
          >
            Oficinas, salas de juntas, lobbies y áreas comunes. Proyectamos,
            fabricamos e instalamos con un solo responsable, fechas
            comprometidas y precio de planta.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DURATION.base, ease: EASE, delay: 0.3 }}
            className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <Link
              href="#cotizar"
              className="group inline-flex items-center justify-center gap-2 bg-accent-600 px-9 py-4 text-sm font-medium text-white transition-colors hover:bg-accent-700"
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
              className="inline-flex items-center justify-center border border-white/30 px-9 py-4 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:border-white/70 hover:bg-white/10"
            >
              Agendar asesoría
            </a>
          </motion.div>

          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: DURATION.base, delay: 0.38 }}
            className="mt-6 text-sm text-white/55"
          >
            ¿Buscas piezas individuales?{" "}
            <Link
              href="/catalogo"
              className="text-white/85 underline underline-offset-4 hover:text-white"
            >
              Ver catálogo general
            </Link>
          </motion.p>
        </div>

        {/* Columna lateral: tira vertical de "stats" tipo ficha técnica.
            En móvil se oculta — ya quedó demasiado contenido arriba. */}
        <motion.aside
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: DURATION.slow, ease: EASE, delay: 0.42 }}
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
        </motion.aside>
      </motion.div>

      {/* ── Indicador de scroll ──
         Línea vertical animada que pulsa suavemente. Solo en desktop
         porque en móvil el usuario ya sabe qué hacer. */}
      <motion.div
        aria-hidden
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.2 }}
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 md:flex md:flex-col md:items-center md:gap-3"
      >
        <span className="eyebrow text-white/55">Scroll</span>
        <motion.span
          animate={reduced ? undefined : { y: [0, 10, 0] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
          className="block h-10 w-px bg-gradient-to-b from-white/70 to-transparent"
        />
      </motion.div>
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
