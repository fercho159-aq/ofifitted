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

**Ejecutado / Solucionado** (rama `rediseno-home`, commit `feat(home): rediseño limpio tipo Gebesa`):
- ✅ **Header de-azulado:** barra superior azul (`bg-brand-600`) → blanca; enlaces
  activos en rojo, hover neutro; iconos de redes en tono oscuro.
- ✅ **Hero rediseñado (arreglo de pixelación):** de fondo oscuro a pantalla completa
  (borgoña `plum-900` + navy) → **layout claro**: texto a la izquierda sobre blanco +
  **media contenido a su tamaño nativo** a la derecha. Los assets son 540×960 verticales;
  al no estirarlos a ~1023px ya **no se pixelan**. Tira "incluye" limpia bajo el hero.
  Verificado nítido en desktop y móvil.
- ✅ **Secciones oscuras neutralizadas:** `plum-900` (borgoña) y `navy-800` (navy azul)
  → `ink-900` (negro cálido neutro) en SpacesSection, VideoReel, ProcessSection,
  PartnersSection, ProjectQuoteSection. Paleta final: **blanco + negro + rojo**.
- ✅ **Azul residual → rojo de acento:** hovers/links/activos (`brand-600/700`),
  chip seleccionado del formulario, selección de texto (`::selection`) y **focus-ring
  global** pasaron a `accent` (rojo). `tsc --noEmit` en verde.
- ⏳ **Preview:** rama subida; Vercel genera el preview para que Aldo lo apruebe.

**Pendiente (si Aldo aprueba la dirección):**
- Aplicar el mismo de-azulado a **páginas internas** (ProjectsBanner, ValueStrip,
  ViewerTeaser, CategoriesSection usan `brand` todavía) y a los **heros de otras páginas**
  (proyectos, categorías) con el criterio de "media contenido, sin estirar".
- Valorar adaptar/regenerar los assets de IA a mayor resolución u horizontal real.

**Actualización (tarde) — heros de otras páginas optimizados:**
- ✅ **Hero de `/proyectos`:** era full-bleed oscuro (`bg-plum-900` + gradientes
  `navy-800`) con la imagen estirada a `opacity-35` → azul + pixelada. Rehecho con el
  mismo lenguaje del Home: fondo blanco, acento rojo y un **recorrido contenido**
  (`AutoplayVideo` open-space, asset 540×960) en marco `aspect-[4/5] max-w-[460px]` → nítido.
  Se quitaron los imports/consultas del cover que ya no se usaban (`tsc`/`eslint` en verde).
- ✅ **Hero de `/nosotros`:** la banda `aspect-16/9` a todo el ancho estiraba el cover
  (~750px) hasta ~1920px → pixelado. Ahora va **contenida** (`max-w-4xl`, marco
  redondeado) → nítida.
- ℹ️ **VideoReel y Home:** ya estaban bien (las tarjetas muestran el media por debajo de
  su tamaño nativo, ~360px desde 540px). Catálogo/Catálogos usan portadas reales de alta
  resolución. Verificado en desktop y móvil (preview local).
- ✅ **Heros de páginas de categoría (`/catalogo/[slug]`, ~32 páginas):** era la plantilla
  que faltaba. Usaban una foto de ambiente (poster 540×960) **estirada a pantalla completa**
  (`fill` + `object-cover`, `sizes="100vw"`) con degradado azul `plum`/`navy` → pixelada.
  Ahora es un **encabezado limpio sobre paper** (sin foto de fondo → nada que pixelar),
  acento rojo y titular editorial, igual que el índice del catálogo. El panel de cierre
  `plum-900` → `ink-900`. Se eliminó `HERO_IMAGES`/`categoryHeroImage` (sin uso).
  Verificado en desktop y móvil; `tsc`/`eslint` en verde.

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
