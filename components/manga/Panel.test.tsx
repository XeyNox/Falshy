import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Panel } from "./Panel";

describe("Panel", () => {
  it("renders children and merges className", () => {
    render(<Panel className="extra">Case</Panel>);
    const el = screen.getByText("Case");
    expect(el).toBeInTheDocument();
    expect(el.className).toContain("extra");
  });
});
