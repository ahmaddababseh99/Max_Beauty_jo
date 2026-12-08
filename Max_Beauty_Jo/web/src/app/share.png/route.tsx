import { ImageResponse } from "next/og";
import { cacheLife, cacheTag } from "next/cache";
import { TAGS } from "@/lib/cache-tags";
import { loadChrome } from "@/lib/data";
import { DEFAULT_LOCALE } from "@/messages";

/**
 * /share.png: the default share card (Open Graph / X, 1200×630) for pages without their own picture — the store's
 * logo from Strapi (Global → Logo) on the site's background with a short accent line. Uploading a picture in Strapi
 * Global → SEO → Share image replaces it everywhere (lib/seo.ts).
 */
export async function GET() {
  const chrome = await loadChrome(DEFAULT_LOCALE);
  const logo = chrome.logo;
  const src = logo ? await asDataUrl(logo.url) : null;
  const width = 640;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "#fffdfc" }}>
        {logo && src ? (
          // eslint-disable-next-line @next/next/no-img-element -- drawn into the PNG, not a page
          <img src={src} alt="" width={width} height={Math.round((width * logo.height) / logo.width)} />
        ) : (
          <div style={{ fontSize: 96, fontWeight: 700, color: "#2b1426" }}>{chrome.siteNameEn ?? chrome.siteName}</div>
        )}
        <div style={{ marginTop: 44, width: 72, height: 4, borderRadius: 2, background: "#a8174a" }} />
      </div>
    ),
    { width: 1200, height: 630 },
  );
}

/** The logo as a data: URL. The image renderer refuses to fetch local addresses (Strapi in development), so the
 *  file is read here: only PNG / JPEG / WebP, at most 2 MB; anything else falls back to the store's name. */
async function asDataUrl(url: string): Promise<string | null> {
  "use cache";
  cacheLife("cms");
  cacheTag(TAGS.site);
  try {
    const res = await fetch(url);
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
    if (!res.ok || !["image/png", "image/jpeg", "image/webp"].includes(type)) return null;
    const bytes = await res.arrayBuffer();
    if (bytes.byteLength > 2_000_000) return null;
    return `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
  } catch {
    return null;
  }
}
