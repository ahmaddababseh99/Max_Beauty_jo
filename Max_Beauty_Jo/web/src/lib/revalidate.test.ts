import { describe, expect, it } from "vitest";
import { TAGS } from "./cache-tags";
import { isAuthorized, tagsFor, webhookPayloadSchema } from "./revalidate";

const SECRET = "a-very-long-shared-secret-123";

describe("isAuthorized", () => {
  it("accepts the right bearer token", () => {
    expect(isAuthorized(`Bearer ${SECRET}`, SECRET)).toBe(true);
    expect(isAuthorized(`bearer   ${SECRET}`, SECRET)).toBe(true);
  });
  it("rejects a missing, malformed or wrong token", () => {
    expect(isAuthorized(null, SECRET)).toBe(false);
    expect(isAuthorized("", SECRET)).toBe(false);
    expect(isAuthorized(SECRET, SECRET)).toBe(false); // no "Bearer"
    expect(isAuthorized("Bearer wrong", SECRET)).toBe(false);
    expect(isAuthorized(`Bearer ${SECRET}x`, SECRET)).toBe(false);
  });
  it("never authorizes when no secret is configured", () => {
    expect(isAuthorized("Bearer ", "")).toBe(false);
  });
});

describe("webhookPayloadSchema", () => {
  it("accepts a Strapi payload and keeps unknown keys", () => {
    const r = webhookPayloadSchema.safeParse({ event: "entry.publish", model: "global", uid: "api::global.global", entry: { id: 1 } });
    expect(r.success).toBe(true);
  });
  it("rejects bodies without an event", () => {
    expect(webhookPayloadSchema.safeParse({ model: "global" }).success).toBe(false);
    expect(webhookPayloadSchema.safeParse("hello").success).toBe(false);
    expect(webhookPayloadSchema.safeParse({ event: 42 }).success).toBe(false);
  });
});

describe("tagsFor", () => {
  it("maps single types of /storefront/site to the site tag", () => {
    for (const model of ["global", "homepage", "quiz", "consult-page", "learn-page"]) {
      expect(tagsFor({ event: "entry.publish", model })).toEqual([TAGS.site]);
    }
  });
  it("maps catalog content to the catalog tag", () => {
    for (const model of ["product", "category", "brand", "governorate", "store-setting", "ingredient"]) {
      expect(tagsFor({ event: "entry.update", model })).toEqual([TAGS.catalog]);
    }
  });
  it("ignores content the storefront never reads", () => {
    for (const model of ["order", "customer", "coupon", "newsletter-subscriber"]) {
      expect(tagsFor({ event: "entry.create", model })).toEqual([]);
    }
  });
  it("refreshes everything for media and unknown events", () => {
    expect(tagsFor({ event: "media.update" })).toEqual([TAGS.site, TAGS.catalog]);
    expect(tagsFor({ event: "entry.publish" })).toEqual([TAGS.site, TAGS.catalog]);
  });
});
