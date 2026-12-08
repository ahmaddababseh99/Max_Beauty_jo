import { describe, expect, it } from "vitest";
import { byName } from "./sort";

describe("byName (A–Z)", () => {
  it("orders Latin A–Z ignoring case and accents, then Arabic names", () => {
    const names = ["Vichy", "باستل", "avène", "Bioderma", "CeraVe", "سنتيلا", "ISDIN", "3M"].map((name) => ({ name }));
    expect(names.sort(byName).map((x) => x.name)).toEqual(["3M", "avène", "Bioderma", "CeraVe", "ISDIN", "Vichy", "باستل", "سنتيلا"]);
  });
});
