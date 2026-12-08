// A–Z ordering for names that mix Latin and Arabic: Latin A–Z first, then Arabic ا–ي; case and accents ignored.
const collator = new Intl.Collator(["en", "ar"], { sensitivity: "base", numeric: true });
const isArabic = (s: string) => /^[\s\u0600-\u06ff]/.test(s);

export function byName<T extends { name: string }>(a: T, b: T): number {
  return Number(isArabic(a.name)) - Number(isArabic(b.name)) || collator.compare(a.name, b.name);
}
