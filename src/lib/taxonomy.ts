/**
 * Normalización de la taxonomía heredada de WordPress y definición del
 * mega menú.
 *
 * El catálogo real trae nombres inconsistentes (mayúsculas sueltas, un typo,
 * dos categorías llamadas igual bajo padres distintos y dos "LINEA PRESTIGE"
 * duplicadas). En vez de tocar los datos de origen —que siguen viviendo en
 * WordPress mientras dure la migración— los corregimos aquí, en un solo
 * lugar y de forma reversible.
 */

/** Slug de categoría -> nombre a mostrar. Solo los que hay que corregir. */
const DISPLAY_NAME_OVERRIDES: Record<string, string> = {
  "linea-de-restaruante": "Línea Restaurante", // typo en el origen
  "interiorismo-otros-muebles": "Interiorismo",
  "linea-prestige-2": "Línea Prestige",
  "linea-prestige": "Línea Prestige",
  "linea-miami": "Línea Miami",
  fitness: "Fitness",
  gondola: "Góndola",
  "ejecutivo-sillas": "Ejecutivas",
  operativas: "Operativas",
  "de-visita": "De visita",
  directivo: "Directivas",
  "directivo-escritorios": "Directivos",
  directivos: "Directivos",
  ejecutivos: "Ejecutivos",
  ejecutivo: "Ejecutivos",
  "caja-fuerte": "Cajas fuertes",
  "linea-escolar": "Línea Escolar",
  "mesas-de-trabajo": "Mesas de trabajo",
  "muebles-en-general": "Muebles en general",
  "muebles-metalicos": "Muebles metálicos",
  "otros-muebles": "Otros muebles",
  "centros-de-trabajo": "Centros de trabajo",
  "sala-de-espera": "Sala de espera",
};

export function displayName(slug: string, fallback: string): string {
  return DISPLAY_NAME_OVERRIDES[slug] ?? fallback;
}

/**
 * Categorías que no deben aparecer en navegación: quedaron vacías en el
 * origen. Si el cliente les carga producto, se quitan de esta lista.
 */
export const HIDDEN_CATEGORY_SLUGS = new Set(["linea-prestige", "linea-miami"]);

/* ────────────────────────────────────────────────────────────────────
   Mega menú

   La jerarquía real de WordPress no sirve tal cual para navegar: "Otros
   muebles" no le dice nada a nadie y el archivado está repartido entre tres
   ramas. Aquí se reagrupa por intención de compra, sin perder ninguna
   categoría del catálogo.
   ──────────────────────────────────────────────────────────────────── */

export type MegaColumn = {
  /** Título de la columna dentro del panel. */
  title: string;
  /** Slug de la categoría a la que apunta el título, si aplica. */
  href?: string;
  items: { label: string; slug: string }[];
};

export type MegaGroup = {
  /** Etiqueta en la barra de navegación. */
  label: string;
  /** Ruta del listado completo del grupo. */
  href: string;
  /** Frase corta que encabeza el panel: es espacio de venta, no decoración. */
  blurb: string;
  columns: MegaColumn[];
  /** Producto destacado del panel, resuelto por slug al renderizar. */
  featuredCategorySlug: string;
};

/**
 * Mega menú reorganizado siguiendo el mockup del cliente. A petición suya,
 * "Muebles metálicos" dejó de ser un grupo propio y ahora es la segunda
 * columna de "Almacenamiento" (lockers, cajas fuertes y metálicos).
 * El panel acomoda los grupos en dos filas. Subcategorías del mockup
 * que no existen en el dump (operativos escritorios, secretariales,
 * capacitación, bancos, metálicas/modulares bench, gabinetes metálicos,
 * salas por plazas, ofertas, línea terraza partida) se omiten en vez de
 * apuntar a 404s — el builder de Header.tsx filtra slugs inexistentes.
 */
export const megaMenu: MegaGroup[] = [
  /* ── Fila 1 ────────────────────────────────────────────────────── */
  {
    label: "Escritorios",
    href: "/catalogo/escritorios",
    blurb:
      "Escritorios fabricados a la medida de tu planta. Directivos, ejecutivos y operativos para equipos chicos y grandes.",
    featuredCategorySlug: "directivo-escritorios",
    columns: [
      {
        title: "Por puesto",
        items: [
          { label: "Directivos", slug: "directivo-escritorios" },
          { label: "Ejecutivos", slug: "ejecutivo" },
          { label: "Mesas de trabajo", slug: "mesas-de-trabajo" },
        ],
      },
    ],
  },
  {
    label: "Sillas",
    href: "/catalogo/sillas",
    blurb:
      "361 modelos. De la operativa de uso diario a la directiva de piel. Todas se pueden tapizar en el color de tu marca.",
    featuredCategorySlug: "ejecutivo-sillas",
    columns: [
      {
        title: "Por puesto",
        items: [
          { label: "Directivas", slug: "directivo" },
          { label: "Ejecutivas", slug: "ejecutivo-sillas" },
          { label: "Secretariales", slug: "secretariales" },
          { label: "Operativas", slug: "operativas" },
          { label: "De visita", slug: "de-visita" },
          { label: "Capacitación", slug: "capacitacion" },
          { label: "Industriales", slug: "industriales" },
          { label: "Bancos", slug: "bancos" },
        ],
      },
    ],
  },
  {
    label: "Almacenamiento",
    href: "/catalogo/otros-muebles",
    blurb:
      "Archivo y guardado para equipo de trabajo. Lámina calibre comercial o madera laminada con herrajes de calidad.",
    featuredCategorySlug: "libreros",
    columns: [
      {
        title: "Mobiliario",
        items: [
          { label: "Libreros", slug: "libreros" },
          { label: "Archiveros", slug: "archiveros" },
          { label: "Cajoneras", slug: "cajoneras" },
          { label: "Credenzas", slug: "credenza" },
        ],
      },
      {
        // El cliente pidió que los muebles metálicos vivan junto con el
        // almacenamiento (antes eran un grupo aparte en la barra).
        title: "Metálicos",
        items: [
          { label: "Lockers", slug: "lockers" },
          { label: "Cajas fuertes", slug: "caja-fuerte" },
          { label: "Muebles metálicos", slug: "muebles-metalicos" },
        ],
      },
    ],
  },
  {
    label: "Recepciones",
    href: "/catalogo/recepciones",
    blurb:
      "Lo primero que ve tu cliente. Recepciones a medida con el logo y los colores de tu marca.",
    featuredCategorySlug: "recepciones",
    columns: [
      {
        title: "Modelos",
        items: [{ label: "Recepciones", slug: "recepciones" }],
      },
    ],
  },
  {
    // Nomenclatura comercial actual para los centros de trabajo lineales
    // que el dump sigue llamando "centros-de-trabajo".
    label: "Estaciones bench",
    href: "/catalogo/centros-de-trabajo",
    blurb:
      "Mesas lineales para equipos que comparten espacio. Estructura metálica con cubiertas en melamina o madera.",
    featuredCategorySlug: "centros-de-trabajo",
    columns: [
      {
        title: "Modelos",
        items: [
          { label: "Centros de trabajo", slug: "centros-de-trabajo" },
        ],
      },
    ],
  },

  /* ── Fila 2 ────────────────────────────────────────────────────── */
  {
    label: "Mesas de juntas",
    href: "/catalogo/mesas-de-trabajo",
    blurb:
      "Mesas para sala de juntas, capacitación y consejo. Formas rectangular, racetrack y modular.",
    featuredCategorySlug: "mesas-de-trabajo",
    columns: [
      {
        title: "Modelos",
        items: [{ label: "Mesas de trabajo", slug: "mesas-de-trabajo" }],
      },
    ],
  },
  {
    label: "Salas de espera",
    href: "/catalogo/sala-de-espera",
    blurb:
      "Sillones y bancas para lobbies, consultorios y áreas de atención a cliente.",
    featuredCategorySlug: "sala-de-espera",
    columns: [
      {
        title: "Mobiliario",
        items: [
          { label: "Sala de espera", slug: "sala-de-espera" },
          { label: "Sillones directivos", slug: "directivos" },
          { label: "Sillones ejecutivos", slug: "ejecutivos" },
        ],
      },
    ],
  },
  {
    // El cliente lo quiere en el menú aunque aún no haya página activa:
    // el valor comercial es que aquí sí se publican precios. Link al
    // catálogo general mientras no haya sección propia.
    label: "Ofertas",
    href: "/catalogo",
    blurb:
      "Piezas con precio público listo para comprar. Sección en construcción.",
    featuredCategorySlug: "muebles-en-general",
    columns: [
      {
        title: "Próximamente",
        items: [],
      },
    ],
  },
  {
    label: "Línea Terraza / Restaurante",
    href: "/catalogo/linea-de-restaruante",
    blurb:
      "Mobiliario para hostelería y espacios al aire libre. Materiales con resistencia a la intemperie.",
    featuredCategorySlug: "linea-de-restaruante",
    columns: [
      {
        title: "Línea",
        items: [
          { label: "Línea Restaurante", slug: "linea-de-restaruante" },
          { label: "Línea Escolar", slug: "linea-escolar" },
          { label: "Interiorismo", slug: "interiorismo-otros-muebles" },
          { label: "Fitness", slug: "fitness" },
          { label: "Góndola", slug: "gondola" },
        ],
      },
    ],
  },
];

/**
 * Navegación principal: el servicio de proyectos B2B va primero.
 * El catálogo de piezas sueltas vive en un solo desplegable, "Productos",
 * que agrupa todo el mega menú de arriba.
 *
 * "Espacios" y "Arquitectos y constructoras" se ocultaron del header: eran
 * anclas internas de /proyectos y saturaban la barra. La página sigue
 * teniendo esas secciones, pero el header no las anuncia dos veces.
 */
export const primaryLinks = [
  { label: "Proyectos", href: "/proyectos" },
] as const;

/** Etiqueta del desplegable que agrupa el catálogo. */
export const PRODUCTS_MENU_LABEL = "Productos";

/** Enlaces secundarios, a la derecha de "Productos". */
export const navLinks = [
  { label: "Catálogos PDF", href: "/catalogos" },
  { label: "Nosotros", href: "/nosotros" },
  { label: "Contacto", href: "/contacto" },
] as const;
