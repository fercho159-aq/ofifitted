import Link from "next/link";

import { getCategoryBySlug, getRootCategory } from "@/lib/catalog";
import { megaMenu } from "@/lib/taxonomy";
import { cn } from "@/lib/utils";

/**
 * Barra lateral de categorías del catálogo (petición del cliente: una lista
 * de categorías a la izquierda, como en la referencia). Reemplaza al filtro
 * sticky superior. Aparece en categoría, subcategoría y ficha de producto.
 *
 * Toma el orden y las etiquetas curadas del mega menú y, bajo la línea
 * activa, despliega sus subcategorías resaltando la actual. Es navegación
 * pura (enlaces), así que es componente de servidor: la categoría activa
 * llega por prop.
 *
 * Desktop: lista fija que acompaña el scroll. Móvil: acordeón colapsado para
 * no comerse la vertical.
 */
export async function CatalogSidebar({ activeSlug }: { activeSlug: string }) {
  const active = await getCategoryBySlug(activeSlug);
  const rootSlug = active ? (await getRootCategory(active)).slug : activeSlug;

  const groups = await Promise.all(
    megaMenu.map(async (g) => {
      const gslug = g.href.startsWith("/catalogo/")
        ? g.href.slice("/catalogo/".length)
        : "";
      const seen = new Set<string>();
      const items = (
        await Promise.all(
          g.columns
            .flatMap((c) => c.items)
            .map(async (it) => {
              if (seen.has(it.slug)) return [];
              seen.add(it.slug);
              const cat = await getCategoryBySlug(it.slug);
              return cat
                ? [{ label: it.label, slug: it.slug, count: cat.productCount }]
                : [];
            }),
        )
      ).flat();
      const root = gslug ? await getCategoryBySlug(gslug) : undefined;
      const isActive =
        gslug === rootSlug ||
        gslug === activeSlug ||
        items.some((i) => i.slug === activeSlug);
      return {
        label: g.label,
        slug: gslug,
        href: g.href,
        count: root?.productCount,
        items,
        isActive,
      };
    }),
  );

  const list = (
    <nav aria-label="Categorías del catálogo" className="text-sm">
      <ul className="space-y-0.5">
        {groups.map((g) => (
          <li key={g.label}>
            <Link
              href={g.href}
              aria-current={g.slug === activeSlug ? "page" : undefined}
              className={cn(
                "flex items-center justify-between gap-2 py-2 transition-colors",
                g.slug === activeSlug
                  ? "font-medium text-accent-600"
                  : g.isActive
                    ? "font-medium text-ink-900"
                    : "text-ink-600 hover:text-accent-600"
              )}
            >
              <span>{g.label}</span>
              {typeof g.count === "number" && g.count > 0 && (
                <span className="text-xs tabular-nums text-ink-300">
                  {g.count}
                </span>
              )}
            </Link>

            {g.isActive && g.items.length > 0 && (
              <ul className="mb-2 ml-3 space-y-0.5 border-l border-ink-200 pl-3">
                {g.items.map((it) => (
                  <li key={it.slug}>
                    <Link
                      href={`/catalogo/${it.slug}`}
                      aria-current={it.slug === activeSlug ? "page" : undefined}
                      className={cn(
                        "flex items-center justify-between gap-2 py-1.5 text-[13px] transition-colors",
                        it.slug === activeSlug
                          ? "font-medium text-accent-600"
                          : "text-ink-500 hover:text-accent-600"
                      )}
                    >
                      <span>{it.label}</span>
                      <span className="text-[11px] tabular-nums text-ink-300">
                        {it.count}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );

  return (
    <aside className="lg:sticky lg:top-[calc(var(--header-h)+1.5rem)] lg:self-start">
      <p className="eyebrow mb-3 hidden text-ink-400 lg:block">Categorías</p>

      {/* Móvil: acordeón colapsado */}
      <details className="mb-2 border border-ink-200 lg:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-medium text-ink-900">
          Ver todas las categorías
          <span aria-hidden className="text-ink-400">
            +
          </span>
        </summary>
        <div className="border-t border-ink-200 px-4 py-2">{list}</div>
      </details>

      {/* Desktop */}
      <div className="hidden lg:block">{list}</div>
    </aside>
  );
}
