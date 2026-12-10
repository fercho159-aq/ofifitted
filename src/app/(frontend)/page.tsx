import { CatalogShortcut } from "@/components/home/CatalogShortcut";
import { Hero } from "@/components/home/Hero";
import { Testimonials } from "@/components/home/Testimonials";
import { PartnersSection } from "@/components/projects/PartnersSection";
import { ProcessSection } from "@/components/projects/ProcessSection";
import { ProjectQuoteSection } from "@/components/projects/ProjectQuoteSection";
import { SpacesSection } from "@/components/projects/SpacesSection";
import { VideoReel } from "@/components/projects/VideoReel";
import {
  getCatalogStats,
  getCategoryBySlug,
  getCategoryCover,
  getProductBySlug,
  getRootCategories,
} from "@/lib/catalog";

/**
 * Home orientada a proyectos B2B.
 *
 * Orden: promesa (hero) → qué espacios equipamos → cómo trabajamos →
 * socios comerciales → prueba social → brief de proyecto. El catálogo de
 * piezas sueltas cierra la página como complemento, no como protagonista.
 */
export default async function HomePage() {
  // Foto de ambiente (oficina de dirección completa), no un recorte de
  // producto: el hero vende el espacio terminado, no el mueble.
  const heroProduct = await getProductBySlug("centuria-directivo-2");
  let heroImage = heroProduct?.images[0] ?? null;
  if (!heroImage) {
    const fallback = await getCategoryBySlug("directivo-escritorios");
    heroImage = fallback ? await getCategoryCover(fallback) : null;
  }

  const roots = (await getRootCategories()).slice(0, 6);
  const catalogCards = await Promise.all(
    roots.map(async (category) => ({
      category,
      cover: await getCategoryCover(category),
    })),
  );

  const stats = await getCatalogStats();

  return (
    <>
      {heroImage && <Hero image={heroImage} />}
      <SpacesSection />
      <VideoReel />
      <ProcessSection />
      <PartnersSection />
      <Testimonials />
      <ProjectQuoteSection />
      <CatalogShortcut cards={catalogCards} productCount={stats.products} />
    </>
  );
}
