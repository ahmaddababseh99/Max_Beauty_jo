import { MESSAGES, type Locale } from "@/messages";

/** Round to 2 decimals (money maths). */
export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** "19.80 JD" in English, "19.80 د.أ" in Arabic */
export const money = (n: number, locale: Locale) => `${round2(n).toFixed(2)} ${MESSAGES[locale].money.currency}`;

/** 50 → "50", 12.5 → "12.5" */
export const percent = (n: number) => String(round2(n)).replace(/\.0+$/, "");

/** "2028-01-01" → "01/2028" (the date Strapi stores for expiry). Null when missing or malformed. */
export function monthYear(date: string | null | undefined): string | null {
  const m = /^(\d{4})-(\d{2})/.exec(date ?? "");
  return m ? `${m[2]}/${m[1]}` : null;
}

/** final = round2(price × (1 − discount ÷ 100)) — same formula as Strapi (CLAUDE.md §6). */
export const finalPrice = (price: number, discountPercent: number) => round2(price * (1 - discountPercent / 100));
