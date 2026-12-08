# Catálogo Ofifitted — estudio completo

> Este documento es el mapa del catálogo: de dónde salen los datos, cómo se
> normalizan, cómo se muestran y qué trampas ya conocidas tiene cada pieza.
> Lectura obligada antes de tocar `/catalogo`, `/producto`, `/catalogos` o
> cualquier componente bajo `src/components/product/` y `src/lib/catalog*`.
>
> Última revisión: 2026-12-08.

---

## 1. Resumen operativo (números al día)

| Métrica | Valor | Fuente |
|---|---|---|
| Productos publicados | **644** (650 en origen, 6 sin foto filtrados) | `src/data/catalog.json` |
| Categorías totales | 34 | id. |
| Categorías raíz | 12 (10 visibles; `linea-prestige` y `linea-miami` ocultas por vacías) | `lib/taxonomy.ts` |
| Imágenes totales | 1 714 (promedio 2.64 por producto, máx. 6) | WebP en `public/products/<slug>/<n>.webp` |
| Productos con recorte (cutout) | 461 — listos para "Pruébalo en tu oficina" | `src/data/cutouts.json` |
| Productos con modelo 3D | 2 — `escritorio-dak-2` (demo) y `silla-cartagena-alto-4` (aproximado) | `MODELS` en `lib/catalog.ts` |
| Catálogos PDF | 16, 3 marcados "Empieza aquí" | `src/data/catalogs.json` |
| PDF más pesado | `coleccion-labenze` (59.5 MB) — pedir a preprensa optimizar | id. |

Estos números son los que muestra `catalogStats` en `lib/catalog.ts:246-251`.
Si cambian los datos, se recalculan en build; no hay un endpoint vivo.

---

## 2. Origen de los datos

Todo el catálogo salió del **backup del WordPress viejo**
(`u238895611.ofifitted-com.20260908234358`) y vive ahora como **JSON estático**
en `src/data/`. No hay base de datos ni CMS; todo se consume en build time.

- `catalog.raw.json` — dump bruto del WP (no se toca, se consulta desde los
  scripts de ingesta).
- `catalog.json` — catálogo normalizado + rutas a imágenes WebP. **Único
  input runtime.** Lo genera `scripts/import-media.mjs`.
- `catalogs.json` — fichas de los 16 PDFs descargables + portadas WebP. Lo
  genera `scripts/import-catalogs.mjs`.
- `cutouts.json` — mapa `slug → {src, width, height, fromImage}` de productos
  recortados contra transparencia para el visualizador sobre foto. Lo genera
  `scripts/make-cutouts.mjs`.
- `testimonials.ts` — **sample filtrado en producción** (AGENTS.md, no
  publicar reseñas inventadas).

Cuando migren a un CMS, el único archivo que hay que reescribir es
`src/lib/catalog.ts`: toda la app consume solo las funciones exportadas desde
ahí. Los JSON son un detalle de implementación.

---

## 3. Capa de datos (`src/lib/`)

### 3.1 `catalog.ts` — la API del catálogo

Tipos clave:

- `Product` — `{ wpId, slug, title, description, excerpt, categoryIds[], images[], createdAt, model, cutout }`
- `Category` — `{ id, slug, name, parent, description, productCount, children[] }`
- `ProductImage` — `{ src, width, height, blurDataURL }` (el blur viene
  precalculado desde el import, cero trabajo en runtime).
- `ProductModel` — `{ glb, usdz?, dimensions?, fidelity? }` donde
  `fidelity` ∈ `"demo" | "approximate" | undefined`. El valor por defecto
  (undefined) significa "modelo real de fábrica, sin etiqueta".
- `ProductCutout` — `{ src, width, height }`.

Funciones públicas (todas síncronas; se evalúan en build):

| Función | Qué devuelve |
|---|---|
| `getCategories()` | Todas las categorías **visibles** (filtra `HIDDEN_CATEGORY_SLUGS`). |
| `getCategoryBySlug(slug)` / `getCategoryById(id)` | Lookup O(1) (hay un `Map` detrás). |
| `getRootCategories()` | Raíces ordenadas por `productCount` DESC — así "Sillas" (361) sale antes que "Fitness" (2). |
| `getChildren(cat)` | Subcategorías de una raíz, ordenadas por inventario. |
| `getProducts()` | Todos los productos con al menos una imagen. |
| `getProductBySlug(slug)` | Lookup O(1). |
| `getProductsByCategory(cat)` | Productos de la categoría **y de todas sus subcategorías**, deduplicados por slug (un producto puede estar en varias ramas a la vez). |
| `getProductCategories(p)` | Categorías a las que pertenece un producto (para migas / tags). |
| `getRelatedProducts(p, limit=4)` | Mismas categorías, excluyendo el actual. Usado en la ficha. |
| `getCategoryCover(cat)` | Primera imagen utilizable para la portada de la tarjeta de categoría. |
| `getProductsWithModel()` | Los que tienen GLB. |
| `getVisualizableProducts()` | Los que tienen `cutout` **o** `model` — los que se pueden "probar" sobre foto. |
| `catalogStats` | Contadores precalculados para el hero del listado. |

**Regla operativa:** sin imágenes, no hay producto. El filtro está en
`catalog.ts:151`. Si entra un producto sin fotos, nunca aparece en el
listado ni es alcanzable por URL (aunque su slug exista en `catalog.raw.json`).

### 3.2 `catalogs.ts` — solo para los PDF

Más corto: expone `CatalogPdf`, `getCatalogs()` (featured primero) y
`formatSize(bytes)` para pintar "8.4 MB" / "512 KB".

### 3.3 `search-action.ts` — buscador

Server action. Busca en títulos con scoring simple: match exacto (100),
prefijo (80), substring (60), palabras sueltas (40 / 20). Devuelve los **4
mejores**. Solo título, no descripción ni categoría: los usuarios buscan
por modelo (ej. "Altus"), no por tipo. Lo consumen `SearchBar` y
`DrawerSearch` (header móvil).

---

## 4. Taxonomía: WP → mega menú

### 4.1 Correcciones de nombres (`DISPLAY_NAME_OVERRIDES`)

La jerarquía real del WordPress trae inconsistencias. Se arreglan **en el
display**, no en los datos (para poder revertir si cambia el origen):

- `linea-de-restaruante` (sic, typo en origen) → "Línea Restaurante"
- `interiorismo-otros-muebles` → "Interiorismo"
- `linea-prestige-2` → "Línea Prestige" (hay dos con slug casi igual; `-2` es
  la que tiene producto, la otra está en `HIDDEN_CATEGORY_SLUGS`)
- Mayúsculas y acentos arreglados en todos los slugs visibles del mega menú.

Lista completa: `src/lib/taxonomy.ts:13-37`.

### 4.2 Categorías ocultas

`HIDDEN_CATEGORY_SLUGS = { "linea-prestige", "linea-miami" }` — categorías
que quedaron vacías tras la migración. Se excluyen de `getCategories()`,
`getChildren()` y `generateStaticParams()` del listado. Si el cliente les
mete producto, basta con sacarlas de este Set.

### 4.3 Jerarquía real (12 raíces, 34 categorías)

```
sillas                  361   [de-visita 62, directivo 29, ejecutivo-sillas 104,
                               industriales 5, interiorismo 58, linea-escolar 26,
                               linea-de-restaruante 31, operativas 25]
escritorios             120   [directivo-escritorios 21, ejecutivo 43, mesas-de-trabajo 32]
otros-muebles            60   [archiveros 3, cajoneras 7, credenza 1,
                               interiorismo-otros-muebles 44, libreros 2,
                               lockers 6, muebles-en-general 12]
muebles-metalicos        36   [caja-fuerte 5]
linea-prestige-2         27   (sin subcats)
sillones                 24   [directivos 4, ejecutivos 1, sala-de-espera 16]
centros-de-trabajo       10   (sin subcats)
recepciones               8   (sin subcats)
fitness                   2
gondola                   2
linea-miami               0   OCULTA
linea-prestige            0   OCULTA
```

### 4.4 Reagrupamiento para navegación (`megaMenu`)

La jerarquía real **no se usa tal cual** para el mega menú — "Otros muebles"
no le dice nada a un cliente y los archivadores/lockers/cajas están en
tres ramas distintas. En `taxonomy.ts:78-200` se definen **5 grupos de
venta** que agrupan categorías por intención:

| Grupo del mega menú | Contiene | Razón |
|---|---|---|
| **Sillas** | Directivas, Ejecutivas, Operativas, De visita, Línea Restaurante, Línea Escolar, Industriales, Interiorismo | 361 modelos — es el inventario más grande, merece dos columnas separadas por "puesto" y "espacio". |
| **Escritorios** | Directivos, Ejecutivos, Mesas de trabajo, Centros de trabajo, Línea Prestige | Agrupa escritorios y estaciones de trabajo que en WP vivían repartidas. |
| **Recepción** | Recepciones, Sala de espera, Sillones directivos y ejecutivos | Etiqueta corta a propósito (compite por ancho). |
| **Almacenamiento** | Lockers, Archiveros, Cajas fuertes, Libreros, Credenzas, Cajoneras, Muebles en general | Toma categorías de `muebles-metalicos` + `otros-muebles` y las fusiona bajo un verbo que sí se busca. |
| **Líneas especiales** | Interiorismo, Fitness, Góndola | Lo que no es mobiliario de oficina estándar. |

El label en la barra del header es solo "**Productos**" (desplegable único)
para no competir con el servicio B2B "Proyectos" que es la conversión
principal. Ese label vive en `PRODUCTS_MENU_LABEL`.

---

## 5. Rutas públicas

### 5.1 `/catalogo` — listado raíz (`src/app/catalogo/page.tsx`, 135 líneas)

Hero sand-100 con eyebrow en línea roja + titular "644 modelos, todos
fabricados por nosotros." Las 10 categorías raíz visibles se pintan en
grid de 3 columnas (2 en tablet, 1 en móvil), cada una con:

- Imagen de portada (object-contain sobre `bg-sand-100`, primera foto de un
  producto de la categoría o subcategoría).
- Número tabular `01..` arriba a la derecha.
- Línea roja superior que crece de 0 → 100% al hover (`w-0 → w-full`).
- Título en Oswald + contador de modelos + hasta **5 sublíneas** como chips
  debajo.

Al final: `<ProjectsBanner>` (venta cruzada a /proyectos) + `<ViewerTeaser>`
(preview del "Pruébalo en tu oficina" usando `getProductBySlug("altus-2")`
como demo, o el primer visualizable como fallback).

### 5.2 `/catalogo/[slug]` — categoría (`src/app/catalogo/[slug]/page.tsx`, 205 líneas)

`generateStaticParams()` prerenderiza las 32 categorías visibles.

Tres secciones:

1. **Hero sand-100** — migas (Catálogo / Nombre), eyebrow "Línea de
   catálogo", titular grande en Oswald con el nombre de la categoría
   (`text-4xl md:text-5xl lg:text-6xl`), descripción, chips de sublíneas
   con `child.productCount` tabular.
2. **Grid de productos** — 2/3/4 columnas por breakpoint, con `RevealGroup`
   escalonado. Las primeras 4 llevan `priority` para LCP.
3. **Cierre plum-900** — mismo panel oscuro de conversión que la ficha,
   con filamento rojo superior, eyebrow accent-400, titular en dos tonos y
   CTA a WhatsApp con mensaje contextualizado por categoría.

Estado vacío: cuando una categoría no tiene productos, se pinta un bloque
`border border-dashed` con botón directo a WhatsApp.

### 5.3 `/producto/[slug]` — ficha (`src/app/producto/[slug]/page.tsx`, 260 líneas)

`generateStaticParams()` prerenderiza las **644** fichas → son la mayoría
de las "687 static pages" que reporta el build.

`generateMetadata()` arma `<title>`, descripción y OG image desde la
primera imagen.

Layout de dos columnas (`lg:grid-cols-[1.15fr_1fr]`):

**Columna de medios** (izquierda) — `<ProductMedia product={product} />`,
ver §6.2.

**Columna de decisión** (derecha):

- Eyebrow "Fabricación propia" con línea roja.
- Titular Oswald `text-3xl md:text-4xl lg:text-5xl`, tracking `-0.01em`.
- Chips de categorías (enlaces a `/catalogo/[slug]`).
- Descripción (si existe; muchos productos solo tienen `excerpt`).
- **Panel de cotización plum-900** — es la zona de conversión del sitio:
  eyebrow accent-400, copy sobre "precio a medida", CTA a WhatsApp con
  `waMessages.quote(product.title)`, teléfonos como fallback.
- **Lista numerada 01/02/03** — razones para no dudar (fabricación
  propia, ajustables, envíos nacionales), con top-border.

Debajo del `<article>`:

- **Relacionados (sand-100)** — `getRelatedProducts(product, 4)` en grid
  de 2/4 columnas. Solo aparece si hay productos relacionados.

### 5.4 `/catalogos` — PDFs (`src/app/catalogos/page.tsx`, 129 líneas)

Hero blanco con eyebrow accent-600 + copy ("los mismos catálogos que usan
nuestros vendedores; márcalos y mándanos las páginas"). Grid de 3
columnas con portadas aspect-3/4. Cada tarjeta:

- Portada WebP generada por `scripts/import-catalogs.mjs` desde la
  miniatura que WordPress había creado.
- Badge "EMPIEZA AQUÍ" (accent-600) en los 3 `featured: true`.
- Link "Descargar PDF" con tamaño legible (`formatSize(sizeBytes)`).

Cierre blanco con CTA WhatsApp.

---

## 6. Componentes de visualización

### 6.1 `ui/ProductCard.tsx` (102 líneas) — tarjeta del listado

- Fondo visor `bg-sand-100`, imagen `object-contain p-4`.
- Línea roja superior que crece al hover (0 → 100% width, 500ms, var(--ease-brand)).
- Badge "Ver en 3D" accent-600 arriba a la izquierda **solo si**
  `product.model` existe.
- Overlay plum-900/95 en el bottom que sube al hover: "Ver ficha y cotizar
  →".
- Título en Oswald con hover accent-600 + subtexto "Cotización a medida".
- Sin precio: Ofifitted cotiza a medida, el precio va en WhatsApp.

### 6.2 `product/ProductMedia.tsx` (228 líneas)

Es el bloque que ocupa la columna izquierda de la ficha.

Estado `tab ∈ "fotos" | "3d"`. Las tabs **solo aparecen si hay modelo**;
si no, el visor pasa directo a galería (sin dejar la tab deshabilitada).

- **Modo fotos**: visor cuadrado/4:3 sobre `bg-sand-100`, con `<Image>`
  `object-contain p-6`. Filamento rojo top-left (12 × 2 px). Fade+scale
  `AnimatePresence` al cambiar de foto. Thumbnails scrollables debajo
  cuando hay más de una foto (ring-2 accent-600 en la activa).
- **Modo 3D**: `<ProductViewer3D>` (ver §6.3).

Botón "Pruébalo en tu oficina" **debajo** del visor, visible si el producto
es visualizable (tiene `cutout` **o** `model`). Monta `<RoomVisualizer>`
al primer clic y lo deja montado (conserva foto y posición al cerrar y
reabrir).

### 6.3 `product/ProductViewer3D.tsx` (199 líneas) — visor 3D de la ficha

Usa `<model-viewer>` de Google en vez de react-three-fiber. **Razón
explícita** (en los comentarios del archivo): `<model-viewer>` entrega AR
nativo — Scene Viewer en Android y Quick Look en iOS — sin trabajo extra.
Esa es la función que convierte: ver el mueble a escala real en la
oficina del cliente.

- Librería ~300 KB → import dinámico vía `lib/model-viewer.ts` (promesa
  memoizada, reintento si falla).
- `ssr: false` en `dynamic()`.
- **Carga al montar, no al entrar en viewport**: el componente ya solo se
  monta cuando el usuario abre la tab "Ver en 3D", así el montaje mismo
  es la señal de intención. Un IntersectionObserver encima añadiría
  espera y no dispara en pestañas en background.
- 4 vistas predefinidas (Frente, Lateral, Atrás, Arriba) que setean
  `camera-orbit`.
- Badge contextual según `model.fidelity`:
  - `"demo"` → "Modelo de demostración · no es el mueble real" (amber,
    warning).
  - `"approximate"` → "Representación 3D aproximada" (gris claro, info).
  - sin `fidelity` → sin etiqueta (es un modelo real de fábrica).
- Botón AR "Verlo con la cámara" solo si `canActivateAR` tras `onLoad`
  (no se muestra en escritorio — llevaría a callejón sin salida).
- Error: fallback con copy + enlace a WhatsApp.

### 6.4 `product/RoomVisualizer.tsx` (894 líneas) — "Pruébalo en tu oficina"

El killer feature. Diálogo fullscreen donde el cliente **sube o toma una
foto de su espacio** y arrastra el mueble encima; lo escala con el control
o pellizcando, lo refleja (si es cutout), y descarga/comparte la
composición por WhatsApp.

Dos modos según lo que tenga el producto:

- `kind === "model"` → `<model-viewer>` con fondo transparente, gira para
  empatar la perspectiva de la foto.
- `kind === "cutout"` → PNG recortado, con botón "Reflejar" para voltearlo.

**La foto del cliente nunca sale del dispositivo**: se lee como blob
local (`URL.createObjectURL`), se compone en un `<canvas>` y nunca va a
un servidor. (Está en el comentario de cabecera del archivo; conviene
seguir sosteniéndolo en cualquier refactor.)

Detalles técnicos relevantes:

- `MAX_UPLOAD_MB = 25` — rechazo arriba de eso con mensaje claro.
- `EXPORT_MAX = 2400` — tope de resolución exportada para que WhatsApp lo
  acepte bien.
- `BASE_WIDTH = 0.42` del ancho visible — tamaño inicial del mueble.
- `MIN_SCALE = 0.2`, `MAX_SCALE = 2.6`.
- `isBlank()` detecta imágenes completamente transparentes (muestreo
  64×64, no por píxel).
- Gestos: `pointerdown`/`move`/`up` con `setPointerCapture`; un dedo
  arrastra, dos pellizcan (escala continua con ratio de distancias).
- `containRect()` encaja la foto en el escenario con `object-contain` y
  devuelve también el factor `k` que luego usan los cálculos de
  seguridad para que el mueble no se salga.
- `ResizeObserver` montado con ref de callback (no con `useEffect`), para
  medir de inmediato al montar y evitar el frame en blanco cuando el
  pintado va lento.
- Trap de scroll: `document.body.dataset.scrollLocked = "true"` al abrir.
- Comparte con `navigator.canShare({files:[...]})` si el navegador lo
  permite; si no, descarga el canvas como JPEG.
- Botón "Cotizar": abre WhatsApp con el mensaje contextualizado y
  —cuando el navegador puede compartir imágenes— adjunta la composición.

---

## 7. Scripts de ingesta (`scripts/`)

| Script | Qué hace | Cuándo correr |
|---|---|---|
| `import-media.mjs` | Lee `catalog.raw.json` + uploads del WP. Convierte cada imagen a WebP (max 1 400 px), escribe `public/products/<slug>/<n>.webp` y `src/data/catalog.json` con rutas + blurDataURL precalculados. **Idempotente** por mtime. | Cada vez que cambien fotos o datos del WP. `--limit N` para pruebas. |
| `import-catalogs.mjs` | Copia los PDFs tal cual a `public/catalogos/` (no recomprime: rompe la calidad de producto). Convierte la portada WP a WebP. Avisa cuáles pasan de 10 MB. | Cuando llegue un PDF nuevo o actualizado. |
| `make-cutouts.mjs` | Recorta productos del fondo blanco. Solo intenta en fotos cuyo borde es ~blanco, rellena desde fuera hacia dentro por píxeles claros/sin color, deja semitransparente la sombra. Escribe `public/products/<slug>/cutout.webp` + `src/data/cutouts.json`. | Tras importar fotos nuevas. `--force` reprocesa todo; `--only <slug>` para iterar. |
| `make-placeholder-model.mjs` | Genera `/public/models/escritorio-demo.glb` — es el modelo demo del Dak-2 (ver §8). | Una vez; se quita cuando lleguen GLB reales. |
| `make-chair-model.mjs` | Modela la silla Cartagena Alto en código a partir de la foto. Fidelity: `approximate`. | Una vez. |
| `make-brand-assets.mjs` | Logo/íconos. | Fuera del alcance del catálogo. |

El backup de WordPress vive **fuera del repo** (`../u238895611.ofifitted-com.*`)
para no inflar el tamaño. Los scripts fallan limpiamente si no lo encuentran.

---

## 8. Estado de modelos 3D y AR

Hoy el catálogo funciona con **2 modelos**. El sitio entero está escrito
para funcionar igual con 0 que con 30:

| Slug | GLB | Dimensiones | Fidelity | Nota |
|---|---|---|---|---|
| `escritorio-dak-2` | `/models/escritorio-demo.glb` | 160 × 70 × 75 cm | `demo` | Placeholder del script. **Se quita cuando llegue el GLB real.** |
| `silla-cartagena-alto-4` | `/models/silla-cartagena-alto.glb` | 64 × 64 × 110 cm | `approximate` | Modelada a partir de la foto, no la entrega fábrica. |

**Cómo agregar un modelo nuevo**:

1. Dejar el GLB optimizado en `public/models/<slug>.glb`.
2. Añadir la entrada en `MODELS` en `catalog.ts:92`.
3. Si es el mueble real: dejar `fidelity` sin poner (no habrá etiqueta).
   Si es aproximado o demo: ponerlo explícito.

Las opciones de AR salen automáticas del `<model-viewer>`:
`ar-modes="webxr scene-viewer quick-look"`, `ar-scale="fixed"` (escala
real), `ar-placement="floor"`.

> **Regla crítica (AGENTS.md):** si agregan `three`, hay que **fijarlo** a
> la versión que pide `@google/model-viewer`. Un conflicto de peer dep con
> `three` ya tumbó un deploy.

---

## 9. Trampas y reglas de oro

Resumen operativo para quien venga a trabajar aquí:

1. **Sin imagen, no hay producto.** El filtro `images.length > 0` en
   `catalog.ts:151` es intencional — si un producto se "pierde",
   probablemente no tenga foto.
2. **Un producto puede estar en varias categorías.** `getProductsByCategory`
   deduplica por slug; nunca iterar `product.categoryIds[0]` sin pensarlo.
3. **Los nombres bonitos viven en `taxonomy.ts`**, no en los datos. Si al
   mostrar sale "LINEA DE RESTARUANTE" en mayúsculas es que se olvidó
   pasar por `displayName()`.
4. **`HIDDEN_CATEGORY_SLUGS` oculta en todos lados**: listado, mega menú y
   `generateStaticParams()` del `[slug]`. Rutas directas a esas slugs
   devuelven 404.
5. **El mega menú NO es la jerarquía real.** `megaMenu` reagrupa 5 grupos
   de venta a mano. Cambiar una categoría de rama requiere editar
   `taxonomy.ts`, no tocar los datos.
6. **El catálogo se consume en build.** `getProducts()` / `getCategories()`
   evalúan al inicio del módulo. No hay fetch, no hay cache, no hay
   loading states fuera del visualizador 3D.
7. **Hay 644 páginas de producto prerenderizadas.** Agregar un campo a
   `Product` que genere mucho JSX en la ficha se multiplica por 644. El
   build actual tarda ~10 s en SSG; cuidar que no crezca.
8. **"Pruébalo en tu oficina" nunca sube la foto del cliente.** Blob
   local + canvas. Mantener esa promesa en cualquier refactor.
9. **`<model-viewer>` pesa ~300 KB**: cualquier otra pieza del sitio que
   lo necesite debe pasar por `loadModelViewer()`, que memoriza la
   promesa. Nunca importar `@google/model-viewer` directo en un componente
   de página.
10. **Los PDFs se copian tal cual, no se recomprimen.** `coleccion-labenze`
    pesa 59.5 MB — si vuelve a importarse y sigue pesando, mandarlo a
    preprensa, no apretarlo en el script.
11. **El buscador busca solo en títulos.** No falla si alguien escribe
    "silla ejecutiva de piel" — simplemente solo matchea palabras del
    título. Si se expande a descripción/categoría, revisar scoring.
12. **`model.fidelity` existe por una razón legal.** Mostrar un modelo 3D
    que no es el mueble real sin etiqueta genera expectativa falsa. El
    `demo` sale amber (warning), el `approximate` sale gris (info), el
    real sale sin etiqueta. Respetar este esquema.

---

## 10. Ideas pendientes / observaciones

No son tareas aprobadas, son notas para una próxima iteración:

- **PDF pesadísimos.** `coleccion-labenze` (59.5 MB) y `gcm-2022` (59.4 MB)
  son páginas que probablemente nadie descargue por 4G. Vale la pena un
  flag "Vista previa online" con un viewer embebido (`pdf.js`).
- **Modelos 3D son 2 de 644 productos.** El killer feature AR muere sin
  modelos. Prioridad: conseguir GLB de los top-sellers (empezar por la
  línea `ejecutivo-sillas`, que tiene 104 modelos y es la más vendida).
- **Filtros en `/catalogo/[slug]`.** Hoy no hay filtros — una categoría
  con 104 modelos (ejecutivo-sillas) muestra los 104 en grid. Filtro por
  acabado, material, color de tapiz sería valioso. Pero requiere que el
  dato exista: hoy el JSON no trae esos atributos.
- **Página de "productos sin modelo" para pedir cotización masiva.**
  Clientes que buscan equipar toda una oficina podrían marcar varios y
  pedir todo en un mensaje. Hoy hay que abrir cada ficha.
- **Breadcrumbs JSON-LD**. SEO: Google muestra las migas en los resultados
  si están en Schema.org. Hoy están solo en el HTML visible.
- **"Relacionados" filtra por `getRelatedProducts` sin pesar nada** — solo
  toma los 4 primeros del array ordenado por aparición. Un ranking por
  visitas o por categoría coincidente daría mejores sugerencias.

---

*Mantenido por el equipo web. Si cambian datos del catálogo, correr los
scripts de §7, revisar §1 y actualizar este archivo si algo del mapa
dejó de ser cierto.*
