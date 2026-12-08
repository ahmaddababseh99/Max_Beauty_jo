import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, LOCALES } from "@/messages";

// Languages in the URL: the main language (Arabic) has plain paths and is served from app/[lang] with lang = "ar";
// English pages start with /en. So "/shop" is rewritten (not redirected) to "/ar/shop", "/en/shop" is served as is,
// and a typed "/ar/shop" redirects to the plain "/shop" so every Arabic page has one address.
const under = (pathname: string, locale: string) => pathname === `/${locale}` || pathname.startsWith(`/${locale}/`);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (LOCALES.some((l) => l !== DEFAULT_LOCALE && under(pathname, l))) return NextResponse.next();
  const url = request.nextUrl.clone();
  if (under(pathname, DEFAULT_LOCALE)) {
    url.pathname = pathname.slice(DEFAULT_LOCALE.length + 1) || "/";
    return NextResponse.redirect(url, 308);
  }
  url.pathname = pathname === "/" ? `/${DEFAULT_LOCALE}` : `/${DEFAULT_LOCALE}${pathname}`;
  return NextResponse.rewrite(url);
}

export const config = {
  // pages only: not the API routes, Next's own files, or files with an extension (favicon, images…)
  matcher: ["/((?!api/|_next/|.*\\.\\w+$).*)"],
};
