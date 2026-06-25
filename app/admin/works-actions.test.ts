import { describe, it, expect, vi, beforeEach } from "vitest";

// vi.hoisted ensures these are accessible inside vi.mock factories (Vitest 4 TDZ requirement)
const { guard, created, uploaded } = vi.hoisted(() => ({
  guard: vi.fn(),
  created: vi.fn(),
  uploaded: vi.fn(async () => "abc.png"),
}));

vi.mock("./actions-guard", () => ({ requireAdmin: guard }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn(async () => ({})) }));
vi.mock("@/lib/works", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/works")>();
  return {
    normalizeCategory: actual.normalizeCategory,
    createWork: (...a: unknown[]) => created(...a),
    slugExists: async () => false,
  };
});
vi.mock("@/lib/storage", () => ({ uploadWorkImage: uploaded }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

import { createWorkAction } from "./works-actions";

beforeEach(() => { guard.mockReset(); created.mockReset(); });

function fd(entries: Record<string, string | File>) {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.append(k, v);
  return f;
}

describe("createWorkAction", () => {
  it("checks admin then creates with a generated slug", async () => {
    const file = new File(["x"], "Cover.png", { type: "image/png" });
    await createWorkAction(fd({ title: "Mon Œuvre", description: "", category: "Logos",
      published: "on", image: file }));
    expect(guard).toHaveBeenCalled();
    expect(created).toHaveBeenCalled();
    const arg = created.mock.calls[0][1];
    expect(arg.slug).toBe("mon-oeuvre");
    expect(arg.published).toBe(true);
    expect(arg.category).toBe("Logos");
  });

  it("drops an unknown category to null", async () => {
    const file = new File(["x"], "Cover.png", { type: "image/png" });
    await createWorkAction(fd({ title: "X", description: "", category: "illu",
      published: "on", image: file }));
    expect(created.mock.calls[0][1].category).toBeNull();
  });
});
