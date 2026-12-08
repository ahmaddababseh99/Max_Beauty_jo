import { describe, expect, it } from "vitest";
import { localePath, splitLocale, switchLocale } from "./locale";

// Arabic is the main language (plain paths); English pages start with /en.

describe("localePath", () => {
  it("keeps Arabic paths plain", () => {
    expect(localePath("ar", "/shop?concern=acne")).toBe("/shop?concern=acne");
    expect(localePath("ar", "/")).toBe("/");
  });
  it("adds /en for English", () => {
    expect(localePath("en", "/")).toBe("/en");
    expect(localePath("en", "/shop")).toBe("/en/shop");
    expect(localePath("en", "/?q=x")).toBe("/en?q=x");
    expect(localePath("en", "/#top")).toBe("/en#top");
    expect(localePath("en", "/products/a-b?x=1#y")).toBe("/en/products/a-b?x=1#y");
  });
  it("leaves external links, API routes and prefixed paths alone", () => {
    for (const href of ["https://wa.me/962790000000", "//cdn.example.com/x", "#view", "mailto:a@b.c", "/api/search?q=x", "/en/shop", "/en"]) {
      expect(localePath("en", href)).toBe(href);
    }
    expect(localePath("en", "/english-rose")).toBe("/en/english-rose");
  });
});

describe("splitLocale / switchLocale", () => {
  it("reads the language from the path", () => {
    expect(splitLocale("/en/shop?x=1")).toEqual({ locale: "en", path: "/shop?x=1" });
    expect(splitLocale("/en")).toEqual({ locale: "en", path: "/" });
    expect(splitLocale("/en?q=1")).toEqual({ locale: "en", path: "/?q=1" });
    expect(splitLocale("/english-rose")).toEqual({ locale: "ar", path: "/english-rose" });
    expect(splitLocale("/")).toEqual({ locale: "ar", path: "/" });
  });
  it("strips the internal /ar prefix too (main-language pages are served from /ar/… behind the proxy)", () => {
    expect(splitLocale("/ar/shop")).toEqual({ locale: "ar", path: "/shop" });
    expect(splitLocale("/arabic-gum")).toEqual({ locale: "ar", path: "/arabic-gum" });
  });
  it("switches between the languages", () => {
    expect(switchLocale("/products/x?y=1", "en")).toBe("/en/products/x?y=1");
    expect(switchLocale("/en/products/x?y=1", "ar")).toBe("/products/x?y=1");
    expect(switchLocale("/en", "ar")).toBe("/");
  });
});
