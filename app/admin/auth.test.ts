import { describe, it, expect, vi } from "vitest";

vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => { throw new Error(`REDIRECT:${url}`); },
}));

import { requireAdmin } from "./actions";
import { createClient } from "@/lib/supabase/server";

function clientWithUser(user: unknown) {
  return { auth: { getUser: async () => ({ data: { user }, error: null }) } };
}

describe("requireAdmin", () => {
  it("redirects to login when no session", async () => {
    (createClient as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(clientWithUser(null));
    await expect(requireAdmin()).rejects.toThrow("REDIRECT:/admin/login");
  });
  it("returns the user when authenticated", async () => {
    (createClient as unknown as ReturnType<typeof vi.fn>).mockResolvedValue(
      clientWithUser({ id: "u1", email: "a@b.c" }),
    );
    const user = await requireAdmin();
    expect(user).toMatchObject({ id: "u1" });
  });
});
