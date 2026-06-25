import { describe, it, expect } from "vitest";
import { slugify, isValidSlug, uniqueSlug } from "./slug";

describe("slugify", () => {
  it("lowercases, strips accents, hyphenates", () => {
    expect(slugify("Été à l'Encre!")).toBe("ete-a-l-encre");
  });
  it("collapses repeats and trims hyphens", () => {
    expect(slugify("  Hello   World  ")).toBe("hello-world");
  });
  it("returns 'oeuvre' for empty input", () => {
    expect(slugify("***")).toBe("oeuvre");
  });
});

describe("isValidSlug", () => {
  it("accepts lowercase, digits, hyphens", () => {
    expect(isValidSlug("hero-2")).toBe(true);
  });
  it("rejects uppercase and spaces", () => {
    expect(isValidSlug("Hero 2")).toBe(false);
  });
});

describe("uniqueSlug", () => {
  it("returns base when free", async () => {
    expect(await uniqueSlug("art", async () => false)).toBe("art");
  });
  it("appends a counter when taken", async () => {
    const taken = new Set(["art", "art-2"]);
    expect(await uniqueSlug("art", async (s) => taken.has(s))).toBe("art-3");
  });
});
