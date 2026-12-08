import Image from "next/image";
import Link from "@/components/Link";
import type { SiteChrome } from "@/lib/mappers";
import { getT } from "@/lib/locale-server";

// Styling ported from the demo's .ft (Tailwind utilities). `[display:grid]`, not `grid`: the shared
// `.grid` class (globals.css) would add its own columns and gap.
const LINK = "block text-[#e9d6e0] no-underline py-1 px-0 text-[15px] hover:text-white";

/** The footer is plum in both colour schemes, so it shows the logo for dark backgrounds (Strapi: Global → Logo (dark)),
 *  or the site name as text when there is none. */
export async function SiteFooter({ siteName, logoDark, footer }: Pick<SiteChrome, "siteName" | "logoDark" | "footer">) {
  const t = await getT();
  return (
    <footer className="bg-plum text-[#e9d6e0] pt-12 px-0 pb-6">
      <div className="wrap">
        {/* phones (owner 2026-12-08): the logo and text across, then the link columns side by side on one row
            (تسوّق · مساعدة · السياسات; at most three a row), the links a little smaller so they fit */}
        <div
          className="[display:grid] grid-cols-[1.4fr_repeat(var(--cols,3),minmax(0,1fr))] gap-7 max-tab-l:grid-cols-[1fr_1fr] max-ph:grid-cols-[repeat(var(--ph-cols,3),minmax(0,1fr))] max-ph:gap-x-3 max-ph:[&_nav_a]:text-[14px] max-ph:[&_nav_a]:leading-[1.45] max-ph:[&_nav_a]:py-[7px]"
          style={{ "--cols": footer.columns.length, "--ph-cols": Math.max(1, Math.min(3, footer.columns.length)) } as React.CSSProperties}
        >
          <div className="max-ph:col-span-full">
            <Link href="/" className="block text-[#ff9dbb] no-underline py-1 px-0 text-[15px] font-head font-bold hover:text-white">
              {logoDark ? <Image className="block h-[40px] w-auto mb-1.5" src={logoDark.url} alt={logoDark.alt} width={logoDark.width} height={logoDark.height} sizes="220px" /> : siteName}
            </Link>
            {footer.text && <p className="text-[#cdb3c2] text-[15px]">{footer.text}</p>}
          </div>
          {footer.columns.map((c, i) => (
            <nav key={i} aria-label={c.title ?? t.a11y.footerNav}>
              {/* h2 for the document outline, styled like the demo's footer h4 (body font, bold) */}
              {c.title && <h2 className="text-white mt-0 mx-0 mb-2.5 text-[15px] font-body font-bold leading-[1.8]">{c.title}</h2>}
              <ul className="list-none m-0 p-0">
                {c.links.map((l, j) => (
                  <li key={j}>
                    <Link className={LINK} href={l.href}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        {footer.copyright && (
          <div className="[border-top:1px_solid_#4a2a40] mt-7 pt-4 text-[13px] text-[#bfa3b3] flex justify-between flex-wrap gap-2.5">
            <span>{footer.copyright}</span>
          </div>
        )}
      </div>
    </footer>
  );
}
