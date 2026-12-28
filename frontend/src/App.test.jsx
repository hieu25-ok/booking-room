import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import App from "./App.jsx";

describe("App", () => {
  it("shows the application name", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "Room booking" })).toBeInTheDocument();
  });
});
