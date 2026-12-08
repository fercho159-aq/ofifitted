"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

/**
 * Transición entre rutas (Fase 2 · H6).
 *
 * `template.tsx` de Next.js App Router se vuelve a montar en cada
 * navegación (a diferencia de `layout.tsx` que se queda), así que es
 * el lugar natural para animar el contenido entrante.
 *
 * Fade + sutil subida de 12px al entrar. Nada de split flaps ni
 * cortinas: el estilo del sitio es editorial, no circense, y una
 * transición demasiado dramática se pelea con las propias animaciones
 * de scroll de cada página.
 *
 * `prefers-reduced-motion` lo desactiva: la página aparece al instante
 * con opacidad 1 y sin desplazamiento.
 *
 * No se usa `AnimatePresence` para la salida: la ruta vieja ya se
 * desmontó cuando esto se vuelve a montar, así que animar la salida
 * requiere un setup más pesado (persistir el nodo anterior) que paga
 * poco. Una transición de entrada bien hecha ya se siente fluida.
 */
export default function Template({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.55,
        ease: [0.22, 1, 0.36, 1],
      }}
    >
      {children}
    </motion.div>
  );
}
