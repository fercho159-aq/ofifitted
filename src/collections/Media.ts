import type { CollectionConfig } from "payload";

/**
 * Biblioteca de imágenes. Es una colección de subida (upload): Payload muestra
 * un área para arrastrar/soltar, miniatura y subida masiva.
 *
 * En local los archivos se guardan en disco; en producción, el adaptador de
 * Vercel Blob (ver payload.config.ts) los guarda en el almacén para que
 * persistan. Las dimensiones (ancho/alto) las calcula sharp al subir.
 */
export const Media: CollectionConfig = {
  slug: "media",
  labels: { singular: "Imagen", plural: "Medios" },
  admin: {
    group: "Catálogo",
    description:
      "Imágenes del catálogo. Puedes subir aquí, o más fácil, directamente desde cada producto.",
    useAsTitle: "filename",
    defaultColumns: ["filename", "alt", "updatedAt"],
  },
  access: { read: () => true },
  upload: {
    // Solo imágenes.
    mimeTypes: ["image/*"],
    focalPoint: false,
    crop: false,
  },
  fields: [
    {
      name: "alt",
      type: "text",
      label: "Texto alternativo (SEO/accesibilidad)",
      admin: {
        description:
          "Describe la imagen en pocas palabras. Ayuda a buscadores y lectores de pantalla.",
      },
    },
  ],
};
