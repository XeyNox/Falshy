import { describe, it, expect, vi } from "vitest";
import { listPublished, getBySlug, createWork, getPublishedBySlug, normalizeCategory } from "./works";
import type { SupabaseClient } from "@supabase/supabase-js";

// Minimal chainable query-builder mock that resolves to {data,error}.
function mockClient(result: { data: unknown; error: unknown }) {
  const builder: Record<string, unknown> = {};
  for (const m of ["select", "insert", "update", "delete", "eq", "order"]) {
    builder[m] = vi.fn(() => builder);
  }
  builder.single = vi.fn(() => Promise.resolve(result));
  // awaiting the builder itself resolves to result (for list queries)
  (builder as { then: unknown }).then = (res: (v: unknown) => unknown) =>
    Promise.resolve(result).then(res);
  return { from: vi.fn(() => builder), _builder: builder } as unknown as
    SupabaseClient & { _builder: typeof builder };
}

describe("listPublished", () => {
  it("queries works, ordered, and returns rows", async () => {
    const rows = [{ id: "1", slug: "a", title: "A", image_path: "p",
      description: null, category: null, published: true, sort_order: 0,
      created_at: "t" }];
    const c = mockClient({ data: rows, error: null });
    const out = await listPublished(c);
    expect(c.from).toHaveBeenCalledWith("works");
    expect(out).toEqual(rows);
    expect(c._builder.eq).toHaveBeenCalledWith("published", true);
  });
  it("throws on error", async () => {
    const c = mockClient({ data: null, error: { message: "boom" } });
    await expect(listPublished(c)).rejects.toThrow("boom");
  });
});

describe("getBySlug", () => {
  it("returns null when not found", async () => {
    const c = mockClient({ data: null, error: { code: "PGRST116", message: "no rows" } });
    expect(await getBySlug(c, "missing")).toBeNull();
  });
  it("throws on a non-not-found error", async () => {
    const c = mockClient({ data: null, error: { code: "XX000", message: "db down" } });
    await expect(getBySlug(c, "x")).rejects.toThrow("db down");
  });
});

describe("getPublishedBySlug", () => {
  it("filters to published rows", async () => {
    const row = { id: "1", slug: "a", title: "A", image_path: "p",
      description: null, category: null, published: true, sort_order: 0, created_at: "t" };
    const c = mockClient({ data: row, error: null });
    const out = await getPublishedBySlug(c, "a");
    expect(c._builder.eq).toHaveBeenCalledWith("published", true);
    expect(out).toEqual(row);
  });
  it("returns null when not found", async () => {
    const c = mockClient({ data: null, error: { code: "PGRST116", message: "no rows" } });
    expect(await getPublishedBySlug(c, "missing")).toBeNull();
  });
});

describe("normalizeCategory", () => {
  it("keeps a known category", () => {
    expect(normalizeCategory("Logos")).toBe("Logos");
    expect(normalizeCategory("Scènes OBS")).toBe("Scènes OBS");
  });
  it("rejects unknown / empty / non-string values to null", () => {
    expect(normalizeCategory("illu")).toBeNull();
    expect(normalizeCategory("")).toBeNull();
    expect(normalizeCategory(null)).toBeNull();
    expect(normalizeCategory(42)).toBeNull();
  });
});

describe("createWork", () => {
  it("inserts and returns the created row", async () => {
    const row = { id: "9", slug: "new", title: "New", image_path: "p",
      description: null, category: null, published: false, sort_order: 0,
      created_at: "t" };
    const c = mockClient({ data: row, error: null });
    const out = await createWork(c, { slug: "new", title: "New", image_path: "p" });
    expect(out).toEqual(row);
  });
});
