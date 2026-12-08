import { notFound } from "next/navigation";
import { lang } from "next/root-params";
import { isLocale, MESSAGES, type Locale, type Messages } from "@/messages";

// Server Components only: the language of the page being rendered (the [lang] root segment, "en" or "ar").
// Route Handlers and Server Actions can't read root params; they take the locale from the request instead.

export async function getLocale(): Promise<Locale> {
  const value = await lang();
  if (!isLocale(value)) notFound();
  return value;
}

/** The interface wording for the page's language (messages/en.ts or messages/ar.ts). */
export async function getT(): Promise<Messages> {
  return MESSAGES[await getLocale()];
}
