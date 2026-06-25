import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { SpeechBubble } from "./SpeechBubble";

describe("SpeechBubble", () => {
  it("renders its content", () => {
    render(<SpeechBubble>Salut</SpeechBubble>);
    expect(screen.getByText("Salut")).toBeInTheDocument();
  });
});
