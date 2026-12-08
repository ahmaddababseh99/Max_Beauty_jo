/**
 * The two-letter "element" symbol of an ingredient, from its English name (Niacinamide → Ni, Hyaluronic acid → Hy),
 * else the first two letters of the Arabic name. Used by the /learn dictionary tiles and the homepage articles section.
 */
export function symbolOf(e: { name: string; nameEn: string | null }): string {
  const word = (e.nameEn ?? "").match(/[A-Za-z]+/)?.[0];
  if (word) return word[0].toUpperCase() + (word[1] ?? "").toLowerCase();
  return [...e.name.replace(/^ال/, "")].slice(0, 2).join("");
}
