import type { CollectionConfig } from "payload";

/**
 * Productos del catálogo. Modelo pensado para ser editable y claro:
 * datos básicos, imágenes, categorías, ficha técnica (medidas) y SEO.
 */
export const Productos: CollectionConfig = {
  slug: "productos",
  labels: { singular: "Producto", plural: "Productos" },
  admin: {
    useAsTitle: "titulo",
    defaultColumns: ["titulo", "slug", "visible"],
    group: "Catálogo",
    description: "Alta, edición y baja de productos del catálogo.",
    listSearchableFields: ["titulo", "slug"],
  },
  access: { read: () => true },
  fields: [
    {
      type: "tabs",
      tabs: [
        {
          label: "General",
          fields: [
            {
              name: "titulo",
              type: "text",
              label: "Título",
              required: true,
            },
            {
              name: "slug",
              type: "text",
              label: "Slug (URL)",
              required: true,
              unique: true,
              index: true,
              admin: {
                description:
                  "Parte de la dirección web, ej: 'silla-viena'. Sin espacios ni acentos.",
              },
            },
            {
              name: "visible",
              type: "checkbox",
              label: "Visible en el sitio",
              defaultValue: true,
              admin: {
                description:
                  "Desmárcalo para ocultar el producto del sitio sin borrarlo.",
              },
            },
            {
              name: "excerpt",
              type: "textarea",
              label: "Resumen corto",
              admin: { description: "Una o dos líneas para listados y tarjetas." },
            },
            {
              name: "descripcion",
              type: "richText",
              label: "Descripción",
            },
            {
              name: "categorias",
              type: "relationship",
              relationTo: "categorias",
              hasMany: true,
              label: "Categorías",
            },
          ],
        },
        {
          label: "Imágenes",
          fields: [
            {
              name: "imagenes",
              type: "array",
              label: "Imágenes",
              labels: { singular: "Imagen", plural: "Imágenes" },
              admin: {
                description:
                  "La primera imagen es la principal. Arrastra para reordenar.",
              },
              fields: [
                {
                  name: "url",
                  type: "text",
                  label: "Ruta / URL de la imagen",
                  required: true,
                },
                {
                  name: "alt",
                  type: "text",
                  label: "Texto alternativo (SEO/accesibilidad)",
                },
                {
                  type: "row",
                  fields: [
                    { name: "width", type: "number", label: "Ancho (px)", admin: { width: "50%" } },
                    { name: "height", type: "number", label: "Alto (px)", admin: { width: "50%" } },
                  ],
                },
                {
                  name: "blurDataURL",
                  type: "textarea",
                  label: "Placeholder (blur)",
                  admin: {
                    description: "Generado automáticamente. No es necesario editarlo.",
                  },
                },
              ],
            },
          ],
        },
        {
          label: "Ficha técnica",
          fields: [
            {
              name: "medidas",
              type: "text",
              label: "Medidas generales",
              admin: { description: "Ej: 180 × 220 × 180 cm." },
            },
            {
              name: "especificaciones",
              type: "array",
              label: "Especificaciones",
              labels: { singular: "Especificación", plural: "Especificaciones" },
              admin: { description: "Ej: Estructura → Metálica perfil 2\" × 2\"." },
              fields: [
                {
                  type: "row",
                  fields: [
                    { name: "etiqueta", type: "text", label: "Característica", admin: { width: "40%" } },
                    { name: "valor", type: "text", label: "Detalle", admin: { width: "60%" } },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: "SEO",
          fields: [
            {
              name: "seo",
              type: "group",
              label: "SEO",
              fields: [
                {
                  name: "metaTitulo",
                  type: "text",
                  label: "Título SEO",
                  admin: { description: "Si se deja vacío, se usa el título del producto." },
                },
                {
                  name: "metaDescripcion",
                  type: "textarea",
                  label: "Descripción SEO",
                  admin: { description: "Ideal 150-160 caracteres." },
                },
                {
                  name: "ogImagen",
                  type: "text",
                  label: "Imagen para compartir (URL)",
                  admin: { description: "Si se deja vacío, se usa la imagen principal." },
                },
              ],
            },
          ],
        },
      ],
    },
    {
      name: "wpId",
      type: "number",
      label: "ID heredado",
      admin: { readOnly: true, position: "sidebar", hidden: true },
    },
    {
      name: "catalogos",
      type: "array",
      label: "Catálogos PDF",
      admin: { position: "sidebar", hidden: true },
      fields: [{ name: "slug", type: "text" }],
    },
  ],
};
