import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Header } from "./Header";

describe("Header", () => {
  it("shows brand and gallery link", () => {
    render(<Header />);
    expect(screen.getByText("Falshy")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /portfolio/i })).toHaveAttribute("href", "/work");
  });

  it("shows admin login link", () => {
    render(<Header />);
    expect(screen.getByRole("link", { name: /connexion/i })).toHaveAttribute("href", "/admin/login");
  });
});
