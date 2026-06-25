import { describe, it, expect } from "vitest";
import { imageObjectPath } from "./storage";

describe("imageObjectPath", () => {
  it("builds id.ext lowercased", () => {
    expect(imageObjectPath("abc", "Cover.PNG")).toBe("abc.png");
  });
  it("defaults to .bin when no extension", () => {
    expect(imageObjectPath("abc", "noext")).toBe("abc.bin");
  });
});
