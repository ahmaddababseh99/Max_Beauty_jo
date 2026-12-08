import { DEFAULT_LOCALE, LOCALES, type Locale } from "@/messages";

// URLs per language: the main language (DEFAULT_LOCALE, Arabic) has plain paths ("/shop"); the other one adds its
// code ("/en/shop"). Slugs are the same in both languages, so switching language only adds or removes the prefix.

const PREFIX = new RegExp(`^/(${LOCALES.join("|")})(?=$|[/?#])`);

/** "/shop" → "/en/shop" for English; the main language keeps the plain path. External links, "/api" and "#…" stay as they are. */
export function localePath(locale: Locale, href: string): string {
  if (locale === DEFAULT_LOCALE || !href.startsWith("/") || href.startsWith("//")) return href;
  if (/^\/(api|_next)(\/|$)/.test(href) || PREFIX.test(href)) return href;
  if (href === "/") return `/${locale}`;
  return /^\/[?#]/.test(href) ? `/${locale}${href.slice(1)}` : `/${locale}${href}`;
}

/** "/en/shop?x=1" → { locale: "en", path: "/shop?x=1" }; "/shop" → { locale: "ar", path: "/shop" }. */
export function splitLocale(href: string): { locale: Locale; path: string } {
  const m = PREFIX.exec(href);
  if (!m) return { locale: DEFAULT_LOCALE, path: href || "/" };
  const rest = href.slice(m[0].length);
  return { locale: m[1] as Locale, path: !rest ? "/" : rest.startsWith("/") ? rest : `/${rest}` };
}

/** The same page in another language. */
export const switchLocale = (href: string, to: Locale) => localePath(to, splitLocale(href).path);
