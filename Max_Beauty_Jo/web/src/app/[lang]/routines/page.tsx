import type { Metadata } from "next";
import Link from "@/components/Link";
import { Breadcrumb } from "@/components/Breadcrumb";
import { BundleCard } from "@/components/home/HomeSections";
import { loadCatalog, loadChrome, loadSeoSettings } from "@/lib/data";
import { percent } from "@/lib/format";
import { getLocale, getT } from "@/lib/locale-server";
import { pageMetadata, withShipping } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const [chrome, catalog, settings] = await Promise.all([loadChrome(locale), loadCatalog(locale), loadSeoSettings(locale)]);
  const { routines } = settings.pages;
  return pageMetadata({
    locale, path: "/routines", chrome, title: routines.title ?? t.seo.routinesTitle,
    description: routines.description ?? withShipping(locale, t.seo.routines(chrome.siteName), catalog.settings.deliveryTime, settings.patterns.shipping),
    // Strapi's share image, else the first routine bundle's picture
    image: routines.image ?? catalog.bundles.find((b) => b.image)?.image ?? null,
    canonical: routines.canonical,
  });
}

/** /routines: every ready-made routine bundle; "أضف الباقة" adds all of it and applies the bundle coupon. */
export default async function RoutinesPage() {
  const t = await getT();
  const locale = await getLocale();
  const catalog = await loadCatalog(locale);
  const pct = catalog.settings.bundleCoupon?.percent;
  return (
    <div className="wrap">
      <Breadcrumb items={[{ label: t.routines.title }]} />
      <div className="sh">
        <div>
          <h1 className="page-title">{t.routines.title}</h1>
          <p>
            {t.routines.intro(pct ? percent(pct) : null)} {t.routines.quizCta} <Link href="/skin-quiz">{t.routines.quizLink}</Link>.
          </p>
        </div>
      </div>
      {catalog.bundles.length ? (
        <div className="[display:grid] grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4 pb-14">
          {catalog.bundles.map((b) => <BundleCard key={b.slug} bundle={b} catalog={catalog} label={t.bundle.add} />)}
        </div>
      ) : (
        <div className="empty mb-14"><p>{t.routines.empty}</p></div>
      )}
    </div>
  );
}
