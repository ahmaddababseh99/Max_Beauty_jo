import type { Metadata } from "next";
import { NewHome } from "@/components/newhome/NewHome";
import { JsonLd } from "@/components/JsonLd";
import { loadCatalog, loadChrome, loadHome, loadSeoSettings } from "@/lib/data";
import { getLocale } from "@/lib/locale-server";
import { pageMetadata, storeLd, withShipping } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const [{ seo }, chrome, catalog, settings] = await Promise.all([loadHome(locale), loadChrome(locale), loadCatalog(locale), loadSeoSettings(locale)]);
  // Strapi's homepage SEO title already has the store's name, so the layout's " · name" isn't added again
  return pageMetadata({
    locale, path: "/", chrome, absoluteTitle: true,
    title: seo.title ?? chrome.seo.title ?? chrome.siteName,
    description: withShipping(locale, seo.description ?? chrome.seo.description, catalog.settings.deliveryTime, settings.patterns.shipping),
    image: seo.image,
    canonical: seo.canonical,
  });
}

/**
 * Homepage: the sections of Strapi's Homepage dynamic zone, in the admin's order, in the design that was previewed at
 * /new-home (owner's request 2026-12-06: it is now the homepage). The previous design's components stay in
 * components/home: content pages (/pages/[slug]) still render their sections with HomeSections.
 */
export default async function Home() {
  const locale = await getLocale();
  const [{ sections }, catalog, chrome, settings] = await Promise.all([loadHome(locale), loadCatalog(locale), loadChrome(locale), loadSeoSettings(locale)]);
  return (
    <>
      <JsonLd data={storeLd(locale, chrome, settings.socialLinks)} />
      <NewHome sections={sections} catalog={catalog} />
    </>
  );
}
