"use client";

import { ReactLenis } from "lenis/react";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";

/* ────────────────────────────────────────────────────────────────────
   Smooth scroll global con Lenis.

   `ReactLenis` con `root` monta una instancia que intercepta el scroll
   del documento y lo interpola con una curva propia. No envuelve el
   DOM en un div extra, así que no rompe layout ni sticky positioning.

   Respeta `prefers-reduced-motion`: cuando el sistema pide reducir
   movimiento, Lenis no se instancia y el scroll vuelve a ser nativo.
   La detección vive en el cliente para evitar mismatch de hidratación.
   ──────────────────────────────────────────────────────────────────── */

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(media.matches);

    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  return reduced;
}

export function LenisProvider({ children }: { children: ReactNode }) {
  const reduced = usePrefersReducedMotion();

  if (reduced) {
    return <>{children}</>;
  }

  return (
    <ReactLenis
      root
      options={{
        /* Duración de la interpolación en segundos. 1.1 queda a medio
           camino entre "snappy" y "editorial": suave sin sentirse pesado. */
        duration: 1.1,
        /* Curva exponencial que desacelera al final. Casi idéntica a la
           `--ease-brand` del sitio, para que el scroll no se sienta ajeno
           al resto de animaciones. */
        easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      }}
    >
      {children}
    </ReactLenis>
  );
}
