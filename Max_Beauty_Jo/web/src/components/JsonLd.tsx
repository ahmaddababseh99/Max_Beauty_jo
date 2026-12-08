// Structured data for search engines (schema.org JSON-LD, built in lib/seo.ts). "<" is escaped so text from Strapi
// can never close the script tag.
export function JsonLd({ data }: { data: object | object[] | null }) {
  if (!data || (Array.isArray(data) && !data.length)) return null;
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
