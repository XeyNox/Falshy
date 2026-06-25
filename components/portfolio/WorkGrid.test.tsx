import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { WorkGrid } from "./WorkGrid";
import type { Work } from "@/lib/works";

const make = (id: string): { work: Work; imageUrl: string } => ({
  work: { id, slug: `s${id}`, title: `T${id}`, description: null, category: null,
    image_path: `${id}.png`, published: true, sort_order: 0, created_at: "t" },
  imageUrl: `http://img/${id}.png`,
});

describe("WorkGrid", () => {
  it("renders one card per item", () => {
    render(<WorkGrid items={[make("1"), make("2")]} />);
    expect(screen.getAllByRole("link")).toHaveLength(2);
  });
  it("shows an empty message when no items", () => {
    render(<WorkGrid items={[]} />);
    expect(screen.getByText(/aucune œuvre/i)).toBeInTheDocument();
  });
});
