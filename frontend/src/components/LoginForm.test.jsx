import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import LoginForm from "./LoginForm.jsx";
import { ApiError } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.js";

vi.mock("../auth/AuthContext.js", () => ({
  useAuth: vi.fn(),
}));

const login = vi.fn();

beforeEach(() => {
  login.mockReset();
  vi.mocked(useAuth).mockReturnValue({ login, sessionMessage: null });
});

describe("LoginForm", () => {
  it("shows an error for invalid credentials and lets the user try again", async () => {
    login.mockRejectedValue(new ApiError(401, "Invalid username or password.", "INVALID_CREDENTIALS"));
    const user = userEvent.setup();
    render(<LoginForm />);

    await user.type(screen.getByLabelText("Username"), "alice");
    await user.type(screen.getByLabelText("Password"), "wrong");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(login).toHaveBeenCalledWith("alice", "wrong");
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid username or password.");
    expect(screen.getByRole("button", { name: "Sign in" })).toHaveAttribute("aria-disabled", "false");
    expect(screen.getByLabelText("Username")).toHaveValue("alice");
  });

  it("does not send a request when a field is empty", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("Username"), "alice");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Enter your username and password.");
    expect(login).not.toHaveBeenCalled();
  });

  it("sends only one request when the form is submitted twice", async () => {
    login.mockReturnValue(new Promise(() => {})); // the server has not answered yet
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("Username"), "alice");
    await user.type(screen.getByLabelText("Password"), "demo-pass{Enter}{Enter}");
    expect(login).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Signing in…" })).toHaveAttribute("aria-disabled", "true");
  });
});
