// Search normalisation for Arabic + Latin: case, diacritics and common letter variants
// so "ريتينول" / "رِيتينول" / "Retinol" / "retinol" all match.

const TASHKEEL = /[ؐ-ًؚ-ٰٟۖ-ۭـ]/g; // harakat, small high signs, tatweel

export function normalize(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "") // Latin accents (Avène → avene)
    .replace(TASHKEEL, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Every word of the query must appear somewhere in the haystack (already normalised). */
export function matchesQuery(haystack: string, query: string): boolean {
  const words = normalize(query).split(" ").filter(Boolean);
  return words.every((w) => haystack.includes(w));
}

/** Up to two initials for a brand without a logo ("Advanced Pharma Care" → "AP"). */
export function initials(name: string): string {
  const words = name.replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? name).slice(0, 2)).toUpperCase();
}
