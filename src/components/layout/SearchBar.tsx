"use client";

import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

import { searchProducts, type SearchResponse } from "@/lib/search-action";
import { cn } from "@/lib/utils";

/* ────────────────────────────────────────────────────────────────────
   Buscador del header.

   Comparte el idioma visual del mega menú: panel plano de bordes
   rectos, fondo paper, sombra baja y filamento rojo bajo el input al
   enfocar. Las miniaturas son cuadradas (sin radio) para no entrar en
   conflicto con el resto del sitio. En móvil ocupa casi todo el ancho,
   en escritorio se abre como popover ~440px debajo del ícono.
   ──────────────────────────────────────────────────────────────────── */

const EMPTY: SearchResponse = { results: [], total: 0, categories: [] };

/** Atajos rápidos cuando no hay query: llevan al listado de categoría. */
const QUICK_LINKS = [
  { label: "Sillas ejecutivas", href: "/catalogo/ejecutivo-sillas" },
  { label: "Escritorios directivos", href: "/catalogo/directivo-escritorios" },
  { label: "Sillas de visita", href: "/catalogo/de-visita" },
  { label: "Sala de espera", href: "/catalogo/sala-de-espera" },
];

export function SearchBar({ onOpenChange }: { onOpenChange?: (open: boolean) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [data, setData] = useState<SearchResponse>(EMPTY);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const close = useCallback(() => {
    setOpen(false);
    setQuery("");
    setData(EMPTY);
  }, []);

  const doSearch = useCallback((q: string) => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (q.trim().length < 2) {
      setData(EMPTY);
      setLoading(false);
      return;
    }
    setLoading(true);
    debounceRef.current = setTimeout(async () => {
      const r = await searchProducts(q);
      setData(r);
      setLoading(false);
    }, 200);
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  // Ctrl+K / Cmd+K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      if (e.key === "Escape" && open) close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);

  // Click outside
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        close();
      }
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [open, close]);

  const hasQuery = query.trim().length >= 2;
  const { results, total, categories } = data;
  const remaining = Math.max(0, total - results.length);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          onOpenChange?.(next);
        }}
        aria-label="Buscar productos"
        aria-expanded={open}
        className={cn(
          "flex h-10 w-10 items-center justify-center transition-colors",
          open ? "text-accent-600" : "text-ink-600 hover:text-accent-600"
        )}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
          <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
          <path d="M16 16l4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-label="Buscador de productos"
            className="fixed top-[calc(var(--header-h)+1px)] right-4 left-4 z-[90] overflow-hidden border border-ink-200 bg-paper shadow-[0_24px_48px_-24px_rgb(26_25_23/0.25)] sm:absolute sm:top-full sm:right-0 sm:left-auto sm:mt-1 sm:w-[28rem]"
          >
            {/* ── Input con filamento rojo abajo ──────────────────── */}
            <div className="group relative flex items-center gap-3 border-b border-ink-100 px-4">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="shrink-0 text-ink-400" aria-hidden>
                <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
                <path d="M16 16l4.5 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
              <input
                ref={inputRef}
                type="search"
                placeholder="Buscar sillas, escritorios, lockers…"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  doSearch(e.target.value);
                }}
                className="peer h-12 flex-1 bg-transparent text-sm text-ink-900 outline-none placeholder:text-ink-400"
              />
              <button
                type="button"
                onClick={close}
                className="hidden shrink-0 border border-ink-200 px-1.5 py-0.5 font-mono text-[10px] tracking-wide text-ink-500 transition-colors hover:border-ink-400 hover:text-ink-700 sm:inline-block"
                aria-label="Cerrar buscador"
              >
                ESC
              </button>
              {/* Filamento rojo: full al enfocar/escribir, stub en reposo. */}
              <span
                aria-hidden
                className={cn(
                  "pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left bg-accent-600 transition-all duration-300 ease-[var(--ease-brand)]",
                  hasQuery || loading
                    ? "scale-x-100"
                    : "scale-x-0 peer-focus:scale-x-100"
                )}
              />
            </div>

            {/* ── Contenido ───────────────────────────────────────── */}
            {!hasQuery ? (
              // Estado vacío: atajos al catálogo.
              <div className="px-4 py-4">
                <p className="eyebrow mb-2 text-ink-400">Atajos</p>
                <ul className="divide-y divide-ink-100">
                  {QUICK_LINKS.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        onClick={close}
                        className="flex items-center justify-between py-2.5 text-sm text-ink-700 transition-colors hover:text-accent-600"
                      >
                        <span>{link.label}</span>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" className="text-ink-300" aria-hidden>
                          <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </Link>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-[11px] leading-relaxed text-ink-400">
                  Escribe al menos 2 caracteres para buscar en el catálogo.
                </p>
              </div>
            ) : loading && results.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-ink-400">
                Buscando…
              </p>
            ) : results.length === 0 && categories.length === 0 ? (
              // Sin resultados: redirige al catálogo general.
              <div className="px-4 py-6 text-center">
                <p className="text-sm text-ink-600">
                  No encontramos productos para{" "}
                  <span className="font-medium text-ink-900">
                    “{query}”
                  </span>
                  .
                </p>
                <Link
                  href="/catalogo"
                  onClick={close}
                  className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-accent-600 hover:text-accent-700"
                >
                  Ver todo el catálogo →
                </Link>
              </div>
            ) : (
              <div className="max-h-[70vh] overflow-y-auto">
                {/* Conteo de resultados (estilo Requiez). */}
                <div className="flex items-center justify-between border-b border-ink-100 px-4 py-2.5">
                  <p className="text-sm font-medium text-ink-900">
                    Resultados{" "}
                    <span className="tabular-nums text-ink-400">({total})</span>
                  </p>
                </div>

                {/* Coincidencias por nombre de categoría — llevan al listado. */}
                {categories.length > 0 && (
                  <div className="border-b border-ink-100 px-4 py-3">
                    <p className="eyebrow mb-2 text-ink-400">Categorías</p>
                    <ul className="space-y-1">
                      {categories.map((c) => (
                        <li key={c.slug}>
                          <Link
                            href={`/catalogo/${c.slug}`}
                            onClick={close}
                            className="flex items-baseline justify-between gap-2 py-1 text-sm text-ink-800 transition-colors hover:text-accent-600"
                          >
                            <span>{c.name}</span>
                            <span className="text-[11px] tabular-nums text-ink-300">
                              {c.count}
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Productos */}
                {results.length > 0 && (
                  <div className="px-2 py-2">
                    <p className="eyebrow px-2 pt-1 pb-2 text-ink-400">
                      Productos
                    </p>
                    <ul>
                      {results.map((r) => (
                        <li key={r.slug}>
                          <Link
                            href={`/producto/${r.slug}`}
                            onClick={close}
                            className="group flex items-center gap-3 px-2 py-2 transition-colors hover:bg-ink-50"
                          >
                            {r.image ? (
                              <div className="relative h-12 w-12 shrink-0 overflow-hidden bg-ink-100">
                                <Image
                                  src={r.image.src}
                                  alt=""
                                  width={r.image.width}
                                  height={r.image.height}
                                  placeholder="blur"
                                  blurDataURL={r.image.blurDataURL}
                                  sizes="48px"
                                  className="h-full w-full object-cover"
                                />
                              </div>
                            ) : (
                              <div className="flex h-12 w-12 shrink-0 items-center justify-center bg-ink-100">
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="text-ink-300" aria-hidden>
                                  <rect x="3" y="3" width="18" height="18" stroke="currentColor" strokeWidth="1.5" />
                                </svg>
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-ink-800 group-hover:text-accent-600">
                                {r.title}
                              </p>
                              {r.category && (
                                <p className="mt-0.5 text-[11px] tracking-wide text-ink-400 uppercase">
                                  {r.category}
                                </p>
                              )}
                            </div>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="shrink-0 text-ink-300 transition-colors group-hover:text-accent-600" aria-hidden>
                              <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Ver más en catálogo */}
                {remaining > 0 && (
                  <Link
                    href="/catalogo"
                    onClick={close}
                    className="flex items-center justify-between border-t border-ink-100 bg-ink-50/60 px-4 py-3 text-sm font-medium text-accent-600 transition-colors hover:bg-ink-100"
                  >
                    <span>
                      <span className="tabular-nums">+{remaining}</span> producto
                      {remaining === 1 ? "" : "s"} más
                    </span>
                    <span>Ver catálogo →</span>
                  </Link>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
