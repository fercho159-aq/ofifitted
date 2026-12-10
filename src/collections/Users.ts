import type { CollectionConfig } from "payload";

/**
 * Usuarios del panel de administración (Payload Auth).
 * `auth: true` agrega email + contraseña y el login de /admin.
 */
export const Users: CollectionConfig = {
  slug: "users",
  labels: { singular: "Usuario", plural: "Usuarios" },
  admin: { useAsTitle: "email" },
  auth: true,
  fields: [
    {
      name: "nombre",
      type: "text",
      label: "Nombre",
    },
  ],
};
