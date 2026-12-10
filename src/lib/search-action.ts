"use server";

import {
  getCategories,
  getProductCategories,
  getProducts,
  type ProductImage,
} from "./catalog";
import { displayName } from "./taxonomy";

export type SearchResult = {
  slug: string;
  title: string;
  image: ProductImage | null;
  category: string | null;
  categorySlug: string | null;
};

export type SearchResponse = {
  results: SearchResult[];
  total: number;
  /** Categorías cuyo nombre contiene la consulta. */
  categories: { slug: string; name: string; count: number }[];
};

const RESULT_LIMIT = 6;

function scoreTitle(title: string, q: string, words: string[]): number {
  if (title === q) return 100;
  if (title.startsWith(q)) return 80;
  if (title.includes(q)) return 60;
  const matched = words.filter((w) => title.includes(w));
  if (matched.length === words.length) return 40;
  if (matched.length > 0) return 20 * (matched.length / words.length);
  return 0;
}

export async function searchProducts(query: string): Promise<SearchResponse> {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return { results: [], total: 0, categories: [] };

  const words = q.split(/\s+/);
  const products = await getProducts();

  const matches: { product: (typeof products)[number]; score: number }[] = [];
  for (const p of products) {
    const score = scoreTitle(p.title.toLowerCase(), q, words);
    if (score > 0) matches.push({ product: p, score });
  }
  matches.sort((a, b) => b.score - a.score);

  const results: SearchResult[] = await Promise.all(
    matches.slice(0, RESULT_LIMIT).map(async (m) => {
      const cat = (await getProductCategories(m.product))[0] ?? null;
      return {
        slug: m.product.slug,
        title: m.product.title,
        image: m.product.images[0] ?? null,
        category: cat ? displayName(cat.slug, cat.name) : null,
        categorySlug: cat?.slug ?? null,
      };
    }),
  );

  const categories = (await getCategories())
    .filter((c) => c.productCount > 0)
    .map((c) => ({
      slug: c.slug,
      name: displayName(c.slug, c.name),
      count: c.productCount,
    }))
    .filter((c) => c.name.toLowerCase().includes(q))
    .slice(0, 3);

  return { results, total: matches.length, categories };
}
