# Plan estratégico de rediseño — Ofifitted

> **Contexto para quien lea esto después (humano u otra IA):**
> El cliente pidió un rediseño: "algo más moderno, distintos layouts, animaciones de entrada, salida, movimientos suaves también con el scroll".
> Este documento es la **Fase 1 (plan)**. La **Fase 2 (implementación)** empieza por el Home.
> Se trabaja paso a paso, no de golpe.

---

## ⚡ Actualización 2026-12-14 — feedback de Aldo (referencia: Gebesa)

> El dueño (Aldo) revisó el sitio y pidió algo **limpio tipo [Gebesa](https://www.gebesa.com/)**:
> **menos azul**, mucho blanco, y que los **heros no se vean pixelados**. Esto **ajusta** la
> dirección de la sección 1 de abajo. Ver detalle y avance en [`BITACORA.md`](./BITACORA.md).

**Cambios respecto al plan original:**
- **Paleta:** en vez de la dirección borgoña/plum editorial, vamos a **blanco dominante +
  rojo Ofifitted (#e30613) como único acento puntual**. El azul `--color-brand-600`
  (#2d2e80) se **retira** de barra superior, nav y fondos; a lo sumo queda un neutro
  oscuro para algún contraste. (Los tokens plum/sand/navy quedan declarados pero sin uso
  protagónico.)
- **Heros (causa raíz):** los assets de `public/videos/*.webp|mp4` son de IA en **retrato
  540×960** y se mostraban horizontal a ~1023 px → pixelado. Sin fotos reales disponibles,
  la solución es **no estirarlos**: mostrarlos en un marco contenido a tamaño nativo
  (layout tipo Gebesa, media a la derecha / texto a la izquierda con mucho blanco).
  Aplica a **todos** los heros (home, categorías, proyectos).
- **Flujo:** rama `rediseno-home` → **preview de Vercel** para aprobación de Aldo →
  merge a `main` solo si aprueba.

---

## 0. Estado actual (lo que ya existe, no rehacer)

**Stack técnico:**
- Next.js 16.3.4 (App Router) + React 19.2.8 + TypeScript
- Tailwind CSS v4 (usa `@theme` directive, **no hay `tailwind.config.js`**)
- Framer Motion v12.43 (ya instalada y bien integrada)
- `@google/model-viewer` para productos 3D
- Fuentes: **Oswald** (titulares) + **Poppins** (texto corrido) vía `next/font`
- Catálogo estático de ~650 productos en `src/data/catalog.json`
- Modelo de conversión: WhatsApp (sin carrito/checkout) + llamada + conversiones de Google Ads (`AW-18582901356`)

**Sistema de animación existente:**
- `src/lib/motion.ts` — curva `EASE`, variantes: `fadeUp`, `fadeIn`, `fadeSide`, `zoomIn`, `stagger`, `drawer`, `megaPanel`, `overlay`, `pop`. Viewport config `{ once: true, margin: "-80px" }`.
- `src/components/ui/ScrollFx.tsx` — `Parallax` (Y-axis + spring), `ScrollZoom`, `ScrollRevealText` (palabra por palabra), `ScrollProgressBar`
- `src/components/ui/Reveal.tsx` — wrapper reutilizable de `whileInView`
- `src/components/home/Hero.tsx` — `useScroll`/`useTransform` para parallax (18% Y) y fade-out de contenido
- 7 componentes usan `motion.*` elements
- **Todo respeta `prefers-reduced-motion`**
- Tokens CSS: `--ease-brand: cubic-bezier(0.22, 1, 0.36, 1)`, `--header-h: 76px`

**Contactos / infra:**
- Deploy: https://ofifitted-gamma.vercel.app/ y https://www.ofifitted.com
- Repo GitHub: `fercho159-aq/ofifitted`
- WhatsApp: `5215634439123`
- Dev server: `npm run dev` puerto 3000 (ver `.claude/launch.json`)

---

## 1. Paleta de colores (nueva — inspirada en la referencia)

La referencia visual que pasó el cliente trae **5 tonos** con sensación editorial / arquitectónica. Mantenemos el **rojo Ofifitted** (#E30613) en el lugar del rojo de la referencia. El resto se adapta.

| Token sugerido | Hex | Uso |
|---|---|---|
| `--brand-plum-900` | `#3A0E13` | Burgundy profundo — fondos de secciones premium, hover de CTAs secundarios, footers alternos |
| `--accent-600` (ya existe) | `#E30613` | **Rojo Ofifitted** — CTAs primarios, acentos, badges "nuevo" |
| `--neutral-sand` | `#C9C3B5` | Beige cálido — fondos de secciones de "respiración", tarjetas de producto, mockups de ambientación |
| `--neutral-slate` | `#54525D` | Gris acero — textos secundarios sobre claro, dividers premium, overlays sutiles |
| `--brand-navy-800` | `#1F3250` | Navy profundo — alternativa al `--brand-600` (#2D2E80) para headers de sección oscuros y fondos "serios" |

**Reglas de uso:**
- El navy actual `--brand-600` (`#2D2E80`) se mantiene como color de marca principal. El nuevo `--brand-navy-800` es para contrastes y fondos oscuros.
- El `plum-900` y el `sand` aportan el aire editorial/arquitectónico que pidió el cliente.
- El rojo **nunca** se usa como fondo grande — queda como acento puntual (CTAs, iconos, subrayados).
- El `sand` es el nuevo "neutral cálido" — reemplaza fondos `#F5F5F5`/`white` en secciones donde queremos textura visual sin peso.

**Dónde declararlos:** en `src/app/globals.css`, dentro del bloque `@theme` existente, siguiendo el patrón de tokens actual.

---

## 2. Fase 1 — Stack de animación

| Librería | Decisión | Razón |
|---|---|---|
| **Framer Motion 12** | ✅ Mantener como motor principal | Ya integrada en 7 componentes, tiene `useScroll`/`useTransform`/`whileInView`, usa `ScrollTimeline` nativo cuando está disponible |
| **Lenis** (`@studio-freight/lenis` o `lenis`) | ✅ Agregar (~5kb) | Smooth scrolling normalizado, se integra con FM vía `scrollerProxy()`, open source, hay React wrapper (`lenis/react`) |
| **GSAP ScrollTrigger** | ❌ No agregar | FM ya cubre scroll-linked y scroll-triggered. Agregar GSAP duplica funcionalidad y arriesga conflictos. Pin/horizontal-scroll se logran con CSS `scroll-snap` + FM |
| **CSS scroll-driven animations** | 🔸 Usar donde el navegador lo soporte (Chrome/Edge) | Progressive enhancement — barra de progreso de scroll, parallax simples |

**Instalación de Lenis:**
```powershell
npm install lenis
```

**Integración propuesta:** envolver `MotionProvider` en un `LenisProvider` client component que inicialice Lenis y sincronice su RAF con `window.requestAnimationFrame`. Respetar `prefers-reduced-motion` — si está activo, no inicializar Lenis.

---

## 3. Fase 2 — Patrones de layout nuevos

Estos son los **patrones visuales** a introducir, inspirados en Maglin, Format Furniture y sitios editoriales de mobiliario / arquitectura:

1. **Hero full-bleed con video / foto grande**
   - Video loop silencioso (MP4 h.264 + WebM VP9, <2MB) o imagen 4K optimizada
   - Texto overlay con `backdrop-filter: blur(8px)` o `mix-blend-mode: difference`
   - Parallax Y al scroll (ya tienen la base en `Hero.tsx`)
   - Scroll indicator animado (chevron pulsante)

2. **Bento grid**
   - Celdas de distintos tamaños (12-col grid con `grid-template-areas`)
   - Para sección de servicios, espacios de trabajo y categorías destacadas
   - Hover: zoom sutil (`scale(1.02)`) + overlay con título
   - Reveal al scroll con `stagger`

3. **Scroll horizontal (galería de proyectos)**
   - `scroll-snap-type: x mandatory` + `scroll-snap-align: center`
   - Flechas custom para desktop, swipe nativo en mobile
   - Progress bar debajo del carrusel
   - Cada card: foto grande + nombre proyecto + ubicación + año

4. **Split screen 50/50**
   - Secciones texto + imagen alternadas (zig-zag en desktop, apilado en mobile)
   - Imagen con parallax contenido
   - Texto con reveal palabra por palabra (`ScrollRevealText` ya existe)

5. **Whitespace generoso**
   - Más padding vertical entre secciones (`py-32` en lugar de `py-16`)
   - Tipografía más grande en titulares (`text-6xl` / `text-7xl` para heros)
   - Line-height más amplio en párrafos largos

6. **Marquee / ticker de clientes**
   - Logos de clientes B2B en scroll infinito horizontal
   - CSS `@keyframes` con `transform: translateX()`

7. **Sticky side panel con progreso**
   - En página de proyecto o servicio, panel lateral que marca en qué sección estás
   - Scroll dentro de la sección cambia el highlight

---

## 4. Fase 3 — Orden de implementación por sección

| # | Sección | Por qué este orden | Qué patrones aplicar |
|---|---|---|---|
| 1 | **Home** (hero + servicios + espacios + proyectos destacados + CTA final) | Primera impresión. Mayor tráfico de Google Ads va aquí. Define el tono del resto del sitio. | Hero full-bleed, bento grid, scroll horizontal, split screen, marquee de clientes |
| 2 | **Proyectos** (`/proyectos` + ficha individual) | Core del servicio B2B. El cliente lo muestra a prospectos en reuniones. | Galería scroll horizontal, sticky side panel, hero por proyecto, antes/después |
| 3 | **Catálogo** (`/catalogo` + categorías + ficha) | 650 productos, necesita mejor navegación visual y presentación de producto. | Grid con filtros sticky, ficha con model-viewer 3D destacado, productos relacionados horizontal |
| 4 | **Header / Footer / transiciones de página** | Pulir las micro-interacciones de navegación, hover de menús, transiciones entre rutas. | Page transitions con FM, mega-menu rediseñado, footer tipo "carta" |

---

## 5. Lo que NO toca este rediseño

Reglas del `AGENTS.md` / `CLAUDE.md` que siguen vigentes:
- **No publicar testimonios, reseñas ni cifras inventadas** (`src/data/testimonials.ts` es sample filtrada en prod)
- **Repositorio público:** nunca subir `SEGURIDAD-LOCAL.md`, credenciales ni el dump de WordPress
- **`three`** debe quedarse fijo en la versión que pide `@google/model-viewer`
- **Variables de `next/font`** van en `<html>`, no en `<body>`
- **Verificar con `getComputedStyle`** cuando un screenshot sale blanco (el navegador del agente congela animaciones)
- **Conversiones de Google Ads** (`src/lib/gtag.ts`, `src/components/providers/GoogleAds.tsx`, `src/components/ui/PhoneLink.tsx`) — ya funcionan, no romper

---

## 6. Hitos y entregables

| Hito | Entregable | Cómo verificar |
|---|---|---|
| H1 | Paleta nueva declarada en `globals.css` + tokens disponibles en Tailwind | Inspeccionar `:root` vars en DevTools, usar `bg-neutral-sand` en un elemento |
| H2 | Lenis integrado, smooth scroll funciona, respeta `prefers-reduced-motion` | Scroll en Chrome/Firefox, DevTools → Rendering → emular `prefers-reduced-motion: reduce` → scroll vuelve a nativo |
| H3 | Home rediseñado completo (hero + servicios + espacios + proyectos + CTA + marquee) | Comparación lado a lado con mockup, test en mobile 375px / tablet 768px / desktop 1440px |
| H4 | Página de Proyectos rediseñada con galería horizontal y sticky panel | Scroll en un proyecto, verificar que el panel sigue el scroll |
| H5 | Catálogo rediseñado con filtros sticky y ficha con 3D destacado | Navegar filtros, abrir ficha, verificar que el `model-viewer` carga |
| H6 | Header/Footer pulidos + page transitions | Navegar entre rutas, ver transición suave sin flash |

---

## 7. Próximo paso inmediato

**Arrancar Fase 2 por H1 + H2:**
1. Agregar los 5 tokens de color a `src/app/globals.css` dentro de `@theme`
2. `npm install lenis`
3. Crear `src/components/providers/LenisProvider.tsx` (client component)
4. Envolver `MotionProvider` en `layout.tsx`
5. Verificar que `prefers-reduced-motion` desactiva Lenis
6. Commit: `feat(design): add new palette tokens and Lenis smooth scroll`

Después pasamos al **H3 (Home rediseñado)** — pero eso se hace sección por sección, no de golpe, para poder revisar cada pieza con el cliente.

---

*Documento escrito el 2026-12-07. Si cambia el stack, actualizar la sección 0.*
