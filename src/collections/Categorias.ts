import type { CollectionConfig } from "payload";

/**
 * Categorías del catálogo. Una subcategoría es una categoría con "padre".
 */
export const Categorias: CollectionConfig = {
  slug: "categorias",
  labels: { singular: "Categoría", plural: "Categorías" },
  admin: {
    useAsTitle: "nombre",
    defaultColumns: ["nombre", "slug", "padre", "orden"],
    group: "Catálogo",
    description: "Líneas y subcategorías del catálogo.",
  },
  access: { read: () => true },
  fields: [
    {
      name: "nombre",
      type: "text",
      label: "Nombre",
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
          "Parte de la dirección web, ej: 'sillas'. Sin espacios ni acentos.",
      },
    },
    {
      name: "padre",
      type: "relationship",
      relationTo: "categorias",
      label: "Categoría padre",
      admin: {
        description: "Déjalo vacío si es una categoría principal (línea).",
      },
    },
    {
      name: "descripcion",
      type: "textarea",
      label: "Descripción",
    },
    {
      name: "orden",
      type: "number",
      label: "Orden",
      admin: { description: "Menor = aparece primero." },
    },
    {
      name: "wpId",
      type: "number",
      label: "ID heredado",
      admin: { readOnly: true, position: "sidebar", hidden: true },
    },
  ],
};
