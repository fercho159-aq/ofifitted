import Link from "next/link";

import type { Category } from "@/lib/catalog";
import { cn } from "@/lib/utils";

/**
 * Barra de filtro por línea y subcategoría.
 *
 * Pegada (sticky) justo debajo del header —petición del cliente: el filtro
 * "debe acompañar con el scroll"—. Se usa igual en categoría, subcategoría
 * y ficha de producto: la raíz de la línea actúa como "Todos" y cada
 * subcategoría es un chip, resaltando la actual.
 *
 * Es navegación pura (enlaces), así que vive como componente de servidor:
 * la categoría activa llega por prop desde cada página, no hace falta
 * estado de cliente ni usePathname.
 */
export function CatalogFilter({
  root,
  subcategories,
  activeSlug,
}: {
  root: Category;
  subcategories: Category[];
  activeSlug: string;
}) {
  // Sin subcategorías y parado en la propia raíz no hay nada que filtrar.
  if (subcategories.length === 0 && root.slug === activeSlug) return null;

  return (
    <nav
      aria-label="Filtrar por línea y subcategoría"
      className="sticky top-[var(--header-h)] z-40 border-y border-ink-200 bg-paper/90 backdrop-blur-md"
    >
      <div className="container-page flex items-center gap-2 overflow-x-auto py-3 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <span className="mr-1 hidden shrink-0 text-xs font-medium tracking-wide text-ink-400 uppercase sm:inline">
          {root.name}
        </span>
        <FilterChip
          href={`/catalogo/${root.slug}`}
          label="Todos"
          count={root.productCount}
          active={activeSlug === root.slug}
        />
        {subcategories.map((sub) => (
          <FilterChip
            key={sub.slug}
            href={`/catalogo/${sub.slug}`}
            label={sub.name}
            count={sub.productCount}
            active={activeSlug === sub.slug}
          />
        ))}
      </div>
    </nav>
  );
}

function FilterChip({
  href,
  label,
  count,
  active,
}: {
  href: string;
  label: string;
  count: number;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group inline-flex shrink-0 items-baseline gap-1.5 border px-3.5 py-1.5 text-sm whitespace-nowrap transition-colors",
        active
          ? "border-accent-600 bg-accent-600 text-white"
          : "border-ink-900/15 bg-white text-ink-700 hover:border-accent-600 hover:text-accent-600"
      )}
    >
      {label}
      <span
        className={cn(
          "text-xs tabular-nums",
          active ? "text-white/70" : "text-ink-400"
        )}
      >
        {count}
      </span>
    </Link>
  );
}
