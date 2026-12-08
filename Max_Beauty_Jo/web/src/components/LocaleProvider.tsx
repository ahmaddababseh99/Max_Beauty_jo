"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useMemo, type ReactNode } from "react";
import { localePath, splitLocale } from "@/lib/locale";
import { DEFAULT_LOCALE, MESSAGES, type Locale } from "@/messages";

// The page's language for Client Components (set once in the root layout from the [lang] segment).
const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

export const useLocale = () => useContext(LocaleContext);

/** The interface wording for the page's language. */
export const useT = () => MESSAGES[useLocale()];

/** Adds the language prefix ("/en") to an internal path on pages that aren't in the main language. */
export function useLocalePath() {
  const locale = useLocale();
  return useCallback((href: string) => localePath(locale, href), [locale]);
}

/** The current path without the language prefix: "/en/shop" and "/shop" both give "/shop". Needs a Suspense boundary. */
export function useLocalPathname() {
  // main-language pages are served from /ar/… internally (src/proxy.ts); splitLocale strips either prefix
  return splitLocale(usePathname() || "/").path;
}

/** useRouter() whose push / replace / prefetch stay in the page's language. */
export function useLocaleRouter() {
  const router = useRouter();
  const lp = useLocalePath();
  return useMemo(
    () => ({
      ...router,
      push: (href: string, options?: Parameters<typeof router.push>[1]) => router.push(lp(href), options),
      replace: (href: string, options?: Parameters<typeof router.replace>[1]) => router.replace(lp(href), options),
      prefetch: (href: string, options?: Parameters<typeof router.prefetch>[1]) => router.prefetch(lp(href), options),
    }),
    [router, lp],
  );
}
