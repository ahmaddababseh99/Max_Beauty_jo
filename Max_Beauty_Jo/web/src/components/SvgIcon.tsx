import { sanitizeSvgFragment } from "@/lib/svg";

/** A 24×24 line icon whose shapes come from Strapi (concerns, articles). The markup is sanitised again here. */
export function SvgIcon({ markup, className }: { markup: string; className?: string }) {
  const safe = sanitizeSvgFragment(markup);
  if (!safe) return null;
  return <svg className={className} viewBox="0 0 24 24" aria-hidden="true" dangerouslySetInnerHTML={{ __html: safe }} />;
}
