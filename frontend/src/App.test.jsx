import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App.jsx";
import * as authApi from "./api/auth.js";
import * as bookingApi from "./api/booking.js";
import { ApiError, request, setAuthToken } from "./api/client.js";

vi.mock("./api/auth.js", () => ({
  login: vi.fn(),
  getMe: vi.fn(),
  logout: vi.fn(),
}));

vi.mock("./api/booking.js", () => ({
  getRooms: vi.fn(),
  getBookings: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(authApi.login).mockResolvedValue({ token: "alice-token" });
  vi.mocked(authApi.getMe).mockResolvedValue({ id: "alice", displayName: "Alice", role: "editor" });
  vi.mocked(authApi.logout).mockResolvedValue(null);
  vi.mocked(bookingApi.getRooms).mockResolvedValue([]);
  vi.mocked(bookingApi.getBookings).mockResolvedValue([]);
});

afterEach(() => {
  vi.unstubAllGlobals();
  setAuthToken(null);
});

async function signIn(user) {
  await user.type(screen.getByLabelText("Username"), "alice");
  await user.type(screen.getByLabelText("Password"), "demo-pass");
  await user.click(screen.getByRole("button", { name: "Sign in" }));
  await screen.findByText("Alice");
}

describe("App session", () => {
  it("shows the user's name and role after sign-in", async () => {
    const user = userEvent.setup();
    render(<App />);
    await signIn(user);
    expect(screen.getByText(/Signed in as/)).toHaveTextContent("Signed in as Alice (editor)");
  });

  it("stays signed out when the identity cannot be loaded", async () => {
    vi.mocked(authApi.getMe).mockRejectedValue(new ApiError(500, "The server ran into a problem."));
    const user = userEvent.setup();
    render(<App />);
    await user.type(screen.getByLabelText("Username"), "alice");
    await user.type(screen.getByLabelText("Password"), "demo-pass");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("The server ran into a problem.");
    expect(screen.queryByRole("button", { name: "Sign out" })).not.toBeInTheDocument();
  });

  it("signs out even when the server cannot be reached", async () => {
    vi.mocked(authApi.logout).mockRejectedValue(new ApiError(0, "Cannot reach the server."));
    const user = userEvent.setup();
    render(<App />);
    await signIn(user);
    await user.click(screen.getByRole("button", { name: "Sign out" }));
    expect(screen.getByLabelText("Username")).toHaveValue("");
    expect(screen.queryByText("Alice")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("returns to the sign-in form and explains why after a 401", async () => {
    const user = userEvent.setup();
    render(<App />);
    await signIn(user);

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ errorCode: "UNAUTHENTICATED" }), { status: 401 })
    ));
    await act(() => request("/rooms").catch(() => {})); // any protected request that is rejected

    expect(screen.getByRole("alert")).toHaveTextContent("Your session has expired. Please sign in again.");
    expect(screen.queryByText("Alice")).not.toBeInTheDocument();
  });

  it("does not show the previous user's data, even when it arrives late", async () => {
    let sendAliceBookings;
    vi.mocked(bookingApi.getBookings).mockReturnValueOnce(
      new Promise((resolve) => { sendAliceBookings = resolve; })
    );
    const user = userEvent.setup();
    render(<App />);
    await signIn(user);
    await user.click(screen.getByRole("button", { name: "Sign out" }));

    vi.mocked(authApi.getMe).mockResolvedValue({ id: "bob", displayName: "Bob", role: "editor" });
    await user.type(screen.getByLabelText("Username"), "bob");
    await user.type(screen.getByLabelText("Password"), "demo-pass");
    await user.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("You have no bookings yet.")).toBeInTheDocument();

    await act(async () => sendAliceBookings([
      { id: "b1", slotId: "r1-10", purpose: "Alice's secret", attendees: 2, status: "confirmed", cancelReason: null },
    ]));
    expect(screen.queryByText("Alice's secret")).not.toBeInTheDocument();
    expect(screen.getByText("You have no bookings yet.")).toBeInTheDocument();
  });
});
