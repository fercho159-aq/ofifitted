/**
 * Resuelve la foto de cada "espacio" de /proyectos contra el catálogo.
 *
 * Vive aparte de `projects.tsx` a propósito: `projects.tsx` exporta datos que
 * también consumen componentes cliente (VideoReel, etc.), y este archivo
 * importa el catálogo (Payload, server-only). Mantenerlos separados evita que
 * Payload se arrastre a un bundle de cliente.
 */
import { getProductBySlug, type ProductImage } from "./catalog";
import type { Space } from "./projects";

export async function getSpaceImage(
  space: Space,
): Promise<ProductImage | null> {
  const product = await getProductBySlug(space.image.product);
  return product?.images[space.image.index] ?? product?.images[0] ?? null;
}
