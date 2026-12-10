import {
  getCategoryBySlug,
  getCategoryCover,
  type ProductImage,
} from "@/lib/catalog";
import { megaMenu, navLinks, primaryLinks } from "@/lib/taxonomy";

import { HeaderClient } from "./HeaderClient";

export type NavItem = {
  label: string;
  href: string;
  count: number;
};

export type NavColumn = {
  title: string;
  href: string | null;
  items: NavItem[];
};

export type NavGroup = {
  label: string;
  href: string;
  blurb: string;
  columns: NavColumn[];
  featured: {
    label: string;
    href: string;
    image: ProductImage;
  } | null;
};

/**
 * Resuelve el mega menú contra el catálogo real.
 *
 * Corre en el servidor durante el build: el cliente recibe la estructura ya
 * armada, con conteos e imagen de portada, y no vuelve a tocar el catálogo.
 */
async function buildNav(): Promise<NavGroup[]> {
  return Promise.all(
    megaMenu.map(async (group) => {
      const columns: NavColumn[] = await Promise.all(
        group.columns.map(async (col) => ({
          title: col.title,
          href: col.href ? `/catalogo/${col.href}` : null,
          items: (
            await Promise.all(
              col.items.map(async (item) => {
                const category = await getCategoryBySlug(item.slug);
                if (!category) return [];
                return [
                  {
                    label: item.label,
                    href: `/catalogo/${category.slug}`,
                    count: category.productCount,
                  },
                ];
              }),
            )
          ).flat(),
        })),
      );

      const featuredCategory = await getCategoryBySlug(
        group.featuredCategorySlug,
      );
      const cover = featuredCategory
        ? await getCategoryCover(featuredCategory)
        : null;

      return {
        label: group.label,
        href: group.href,
        blurb: group.blurb,
        columns,
        featured:
          featuredCategory && cover
            ? {
                label: featuredCategory.name,
                href: `/catalogo/${featuredCategory.slug}`,
                image: cover,
              }
            : null,
      };
    }),
  );
}

export async function Header() {
  return (
    <HeaderClient
      groups={await buildNav()}
      primary={[...primaryLinks]}
      links={[...navLinks]}
    />
  );
}
