import { apiError } from "./api-response";
import { DEFAULT_LOCALE, isLocale, type Locale } from "@/messages";

/** For Route Handlers and Server Actions (they can't read the [lang] segment): the storefront sends its language as
 *  ?locale= on every API call, or a "locale" form field. Missing → the main language (Arabic); anything other than "en" / "ar" → null. */
export function parseLocale(value: unknown): Locale | null {
  if (value === undefined || value === null || value === "") return DEFAULT_LOCALE;
  return isLocale(value) ? value : null;
}

/** The ?locale= of an API request. */
export const requestLocale = (request: Request) => parseLocale(new URL(request.url).searchParams.get("locale"));

export const badLocale = () => apiError(400, 'locale must be "en" or "ar"', { field: "locale" });
