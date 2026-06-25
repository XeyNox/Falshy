import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Button } from "./Button";

describe("Button", () => {
  it("renders an anchor when href is given", () => {
    render(<Button href="/work">Voir</Button>);
    expect(screen.getByRole("link", { name: "Voir" })).toHaveAttribute("href", "/work");
  });
  it("renders a button when no href", () => {
    render(<Button>Envoyer</Button>);
    expect(screen.getByRole("button", { name: "Envoyer" })).toBeInTheDocument();
  });
});
