import path from "path";
import { fileURLToPath } from "url";

import { buildConfig } from "payload";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { es } from "@payloadcms/translations/languages/es";
import { vercelBlobStorage } from "@payloadcms/storage-vercel-blob";
import sharp from "sharp";

import { Users } from "./collections/Users";
import { Media } from "./collections/Media";
import { Categorias } from "./collections/Categorias";
import { Productos } from "./collections/Productos";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

const serverURL =
  process.env.NEXT_PUBLIC_SERVER_URL || "https://www.ofifitted.com";

// Vercel Blob guarda las imágenes subidas desde el panel. El token lo inyecta
// Vercel al crear el store (BLOB_READ_WRITE_TOKEN). Sin token (desarrollo
// local), el plugin no se activa y las subidas van a disco.
const blobToken = process.env.BLOB_READ_WRITE_TOKEN;

export default buildConfig({
  serverURL,
  admin: {
    user: Users.slug,
    meta: {
      titleSuffix: "· Ofifitted",
      description:
        "Panel de administración de Ofifitted: catálogo, productos y categorías.",
      icons: [{ rel: "icon", url: "/icon.png" }],
      openGraph: {
        title: "Ofifitted · Panel de administración",
        description: "Gestión del catálogo de Ofifitted.",
        images: [
          {
            url: `${serverURL}/brand/og-default.jpg`,
            width: 1200,
            height: 630,
          },
        ],
      },
    },
  },
  collections: [Users, Media, Categorias, Productos],
  i18n: {
    supportedLanguages: { es },
    fallbackLanguage: "es",
  },
  editor: lexicalEditor(),
  plugins: blobToken
    ? [
        vercelBlobStorage({
          enabled: true,
          collections: { media: true },
          token: blobToken,
        }),
      ]
    : [],
  secret: process.env.PAYLOAD_SECRET || "",
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  db: postgresAdapter({
    pool: {
      // Local usa DATABASE_URI (.env.local). En Vercel, la integración de
      // Neon inyecta POSTGRES_URL / DATABASE_URL (con o sin prefijo STORAGE_).
      connectionString:
        process.env.DATABASE_URI ||
        process.env.POSTGRES_URL ||
        process.env.DATABASE_URL ||
        process.env.STORAGE_POSTGRES_URL ||
        process.env.STORAGE_DATABASE_URL ||
        "",
    },
  }),
  sharp,
});
