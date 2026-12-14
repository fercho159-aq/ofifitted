# Bitácora — Ofifitted

Registro de lo que se planifica, ejecuta y soluciona. Entradas más recientes arriba.
Complementa a [`REDESIGN_PLAN.md`](./REDESIGN_PLAN.md) (plan estratégico) y a [`HANDOFF.md`](./HANDOFF.md) (historia del proyecto).

---

## 2026-12-14 — Rediseño del Home (feedback de Aldo)

**Contexto (feedback del dueño, vía Adriana):** Aldo revisó el sitio y pidió que se vea
más **limpio tipo [Gebesa](https://www.gebesa.com/)**: menos azul, y que las
**fotos/videos del hero** ("donde se cambia el panel") **no se vean pixeladas**.

**Diagnóstico:**
- *El azul* es un solo token: `--color-brand-600 #2d2e80`. Se usa en la barra superior,
  el nav y ~18 componentes. Gebesa es blanco + negro + **un** acento.
- *La pixelación:* los assets del hero (`public/videos/*.webp` y `*.mp4`) son de IA en
  formato **retrato 540×960 (9:16, vertical de celular)**, pero el hero los muestra
  **horizontal a ~1023 px de ancho** → se agrandan ~2x y se recortan mal.

**Decisiones (confirmadas con el equipo):**
- No hay fotos profesionales; se adaptan los assets de IA al formato correcto.
- Dirección: **blanco dominante + rojo (#e30613) solo como puntualización.** Se deja de
  lado la paleta borgoña/plum del plan del 7-dic (era anterior a esta referencia).
- **Arreglo de heros:** mostrar el media en un marco **contenido a su tamaño nativo**
  (≤540 px) en vez de estirarlo a pantalla completa → queda nítido y encaja con el blanco.
- Se trabaja en la rama **`rediseno-home`** con **preview de Vercel** para que Aldo
  apruebe antes de pasar a producción.

**Planificado (esta tanda):**
- [ ] De-azular header (barra superior + nav) → blanco/limpio.
- [ ] Rediseñar el hero del Home (blanco, media contenido nítido, rojo de acento).
- [ ] Limpiar las secciones del Home (blanco, aire, rojo puntual).
- [ ] Arreglar los demás heros (categorías, proyectos) con el mismo criterio.
- [ ] Preview en rama para revisión de Aldo.

**Ejecutado / Solucionado:** _(se irá llenando conforme avanza)_

---

## 2026-12-14 — Catálogo de Sillas + Contract (previo, en `main`)

Trabajo ya en producción (commits en `main`):
- Se crearon las subcategorías de Sillas que faltaban: **Secretariales, Capacitación,
  Bancos**, y se poblaron con productos que ya estaban en la base pero mal clasificados
  (secretariales estaban bajo Escritorios) u ocultos por falta de "visible".
- Se unificó **Operativas dentro de Secretariales** (el cliente confirmó que son lo mismo).
- Se renombró **"Sala de espera" → "Contract"** y se publicaron sus 16 productos.
- Se verificó que el catálogo vive en Payload/Neon (prod) y se indexa por `wpId`;
  el mega menú es hardcodeado en `src/lib/taxonomy.ts`.
