import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { WorkCard } from "./WorkCard";
import type { Work } from "@/lib/works";

const work: Work = {
  id: "1", slug: "encre", title: "Encre", description: "desc",
  category: "illustration", image_path: "1.png", published: true,
  sort_order: 0, created_at: "t",
};

describe("WorkCard", () => {
  it("links to the work and shows title + sized image", () => {
    render(<WorkCard work={work} imageUrl="http://img/1.png" />);
    expect(screen.getByRole("link")).toHaveAttribute("href", "/work/encre");
    expect(screen.getByText("Encre")).toBeInTheDocument();
    const img = screen.getByRole("img");
    expect(img).toHaveAttribute("width");
    expect(img).toHaveAttribute("height");
    expect(img).toHaveAttribute("alt", "Encre");
  });
});
