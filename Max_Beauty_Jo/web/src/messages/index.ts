import { ar } from "./ar";
import { en } from "./en";
import type { Messages } from "./types";

export type { Messages };

/** The store's languages. Arabic is the main one, at "/" (owner's choice, 2026-12-04); English is at "/en". */
export const LOCALES = ["ar", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "ar";

export const isLocale = (value: unknown): value is Locale => value === "en" || value === "ar";

export const MESSAGES: Record<Locale, Messages> = { en, ar };

/** Text direction and the matching HTML attributes for a language. */
export const dirOf = (locale: Locale) => (locale === "ar" ? "rtl" : "ltr");
