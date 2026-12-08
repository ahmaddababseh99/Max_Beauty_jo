import Link from "@/components/Link";
import { JsonLd } from "@/components/JsonLd";
import { getLocale, getT } from "@/lib/locale-server";
import { breadcrumbLd } from "@/lib/seo";

/** The visible "you are here" trail, plus the same trail as a BreadcrumbList for search results. */
export async function Breadcrumb({ items }: { items: { label: string; href?: string }[] }) {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const all = [{ label: t.common.home, href: "/" }, ...items];
  return (
    <nav className="crumb" aria-label={t.a11y.breadcrumb}>
      <JsonLd data={breadcrumbLd(locale, all)} />
      {/* --crumb-links: how many links lead to the page (the one-line phone layout in globals.css) */}
      <ol style={{ "--crumb-links": all.length - 1 } as React.CSSProperties}>
        {all.map((c, i) => (
          <li key={i}>
            {c.href && i < all.length - 1 ? <Link href={c.href}>{c.label}</Link> : <span aria-current={i === all.length - 1 ? "page" : undefined}>{c.label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}
