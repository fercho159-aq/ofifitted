import type { CollectionConfig } from "payload";

/**
 * Imágenes subidas desde el panel. Por ahora se guardan en disco local
 * (suficiente para desarrollo). En Fase 2 se conecta Vercel Blob para
 * producción.
 */
export const Media: CollectionConfig = {
  slug: "media",
  labels: { singular: "Imagen", plural: "Medios" },
  access: { read: () => true },
  fields: [
    {
      name: "alt",
      type: "text",
      label: "Texto alternativo (SEO/accesibilidad)",
    },
  ],
  upload: true,
};
