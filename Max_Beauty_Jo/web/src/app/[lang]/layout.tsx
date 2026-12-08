import type { Metadata } from "next";
import { IBM_Plex_Sans_Arabic, Readex_Pro } from "next/font/google";
import { AnnouncementBar } from "@/components/AnnouncementBar";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { IconSprite } from "@/components/Icon";
import { LocaleProvider } from "@/components/LocaleProvider";
import { ResizeCalm } from "@/components/ResizeCalm";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { Toast } from "@/components/Toast";
import { loadChrome } from "@/lib/data";
import { serverEnv } from "@/lib/env";
import { getLocale } from "@/lib/locale-server";
import { clip, siteUrl } from "@/lib/seo";
import { dirOf, LOCALES, MESSAGES } from "@/messages";
import "../globals.css";

// Both fonts cover Arabic and Latin, so English pages keep the same look.
const readex = Readex_Pro({ subsets: ["arabic", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-readex", display: "swap" });
const plex = IBM_Plex_Sans_Arabic({ subsets: ["arabic", "latin"], weight: ["400", "500", "600", "700"], variable: "--font-plex", display: "swap" });

// Arabic at "/", English at "/en" (see src/proxy.ts)
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

// Site-wide defaults for search engines; every indexable page adds its own title, description, canonical address,
// hreflang and share card with pageMetadata() (lib/seo.ts). Pages that must stay out of Google set robots noindex.
export async function generateMetadata(): Promise<Metadata> {
  const chrome = await loadChrome(await getLocale());
  const env = serverEnv();
  const size = (i: { width: number; height: number }) => `${i.width}x${i.height}`;
  return {
    // relative URLs in metadata (the fallback favicon) become absolute on the store's address
    metadataBase: siteUrl(),
    // a page's title + " · MaxBeautyjo" (the site name from Strapi Global); pages without a title get Global's SEO title
    title: { default: chrome.seo.title ?? chrome.siteName, template: `%s · ${chrome.siteName}` },
    description: clip(chrome.seo.description),
    applicationName: chrome.siteName,
    verification: {
      google: env.GOOGLE_SITE_VERIFICATION,
      other: env.BING_SITE_VERIFICATION ? { "msvalidate.01": env.BING_SITE_VERIFICATION } : undefined,
    },
    // the browser tab and phone home-screen icons come from Strapi (Global → Favicon / App icon), so a new upload
    // there changes them; public/favicon.ico is only the fallback (no app/favicon.ico: it would outrank Strapi's)
    icons: {
      icon: chrome.favicon ? [{ url: chrome.favicon.url, sizes: size(chrome.favicon) }] : [{ url: "/favicon.ico" }],
      apple: chrome.appIcon ? [{ url: chrome.appIcon.url, sizes: size(chrome.appIcon) }] : undefined,
    },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLocale();
  const chrome = await loadChrome(locale);
  return (
    // data-scroll-behavior: globals.css scrolls smoothly (in-page links), but page changes should jump straight to the top
    <html lang={locale} dir={dirOf(locale)} className={`${readex.variable} ${plex.variable}`} data-scroll-behavior="smooth">
      <body>
        <LocaleProvider locale={locale}>
          <IconSprite />
          <ResizeCalm />
          <a className="skip" href="#view">
            {MESSAGES[locale].a11y.skipToContent}
          </a>
          <AnnouncementBar items={chrome.announcements} />
          <SiteHeader
            siteName={chrome.siteName}
            siteNameEn={chrome.siteNameEn}
            logo={chrome.logo}
            logoDark={chrome.logoDark}
            searchPlaceholder={chrome.searchPlaceholder}
            nav={chrome.nav}
          />
          <main id="view" tabIndex={-1}>
            {children}
          </main>
          <SiteFooter siteName={chrome.siteName} logoDark={chrome.logoDark} footer={chrome.footer} />
          <CartDrawer />
          <Toast />
        </LocaleProvider>
      </body>
    </html>
  );
}
