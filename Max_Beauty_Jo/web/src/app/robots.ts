import type { MetadataRoute } from "next";
import { localePath } from "@/lib/locale";
import { siteUrl } from "@/lib/seo";
import { LOCALES } from "@/messages";

/**
 * /robots.txt. Crawlers may visit every page except the API and the product listings' filtered / sorted / searched /
 * later-page addresses ("/shop?skin=oily", "/categories/x?page=2"): those are endless combinations of the same
 * products, and each listing's plain address is its canonical one (and the sitemap lists every product).
 * Checkout, order tracking and the wishlist stay crawlable on purpose: their "noindex" keeps them out of results,
 * which crawlers can only see if they may open the page.
 */
const LISTINGS = ["/shop", "/offers", "/categories/*", "/brands/*", "/concerns/*"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", ...LOCALES.flatMap((l) => LISTINGS.map((path) => `${localePath(l, path)}?`))],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
