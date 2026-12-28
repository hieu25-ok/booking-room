import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dashboard from "./Dashboard.jsx";
import * as bookingApi from "../api/booking.js";
import { ApiError } from "../api/client.js";

vi.mock("../api/booking.js", () => ({
  getRooms: vi.fn(),
  getBookings: vi.fn(),
}));

const ROOMS = [
  {
    id: "r1",
    name: "Vltava",
    description: "Small meeting room",
    capacity: 4,
    slots: [
      { id: "r1-10", startsAt: "10:00", endsAt: "12:00", available: true },
      { id: "r1-12", startsAt: "12:00", endsAt: "14:00", available: false },
    ],
  },
];
const BOOKING = {
  id: "b1",
  ownerId: "alice",
  slotId: "r1-12",
  purpose: "Study group",
  attendees: 3,
  status: "confirmed",
  cancelReason: null,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(bookingApi.getRooms).mockResolvedValue(ROOMS);
  vi.mocked(bookingApi.getBookings).mockResolvedValue([]);
});

const roomsSection = () => screen.getByRole("region", { name: "Rooms today" });
const bookingsSection = () => screen.getByRole("region", { name: "My bookings" });

describe("Dashboard lists", () => {
  it("shows a loading state first", async () => {
    render(<Dashboard />);
    expect(within(roomsSection()).getByText("Loading…")).toBeInTheDocument();
    expect(within(bookingsSection()).getByText("Loading…")).toBeInTheDocument();
    expect(await screen.findByText("Vltava")).toBeInTheDocument();
    expect(screen.queryByText("Loading…")).not.toBeInTheDocument();
  });

  it("shows every slot of a room as free or taken", async () => {
    render(<Dashboard />);
    const slots = within(await screen.findByRole("list", { name: "Time slots for Vltava" })).getAllByRole("listitem");
    expect(slots).toHaveLength(2);
    expect(slots[0]).toHaveTextContent("10:00–12:00Free");
    expect(slots[1]).toHaveTextContent("12:00–14:00Taken");
    expect(screen.getByText("Capacity: 4 people")).toBeInTheDocument();
  });

  it("shows a booking with its room name, time, purpose, attendees and status", async () => {
    vi.mocked(bookingApi.getBookings).mockResolvedValue([BOOKING]);
    render(<Dashboard />);
    const bookings = within(bookingsSection());
    expect(await bookings.findByRole("heading", { name: "Vltava" })).toBeInTheDocument();
    expect(bookings.getByText("12:00–14:00")).toBeInTheDocument();
    expect(bookings.getByText("Study group")).toBeInTheDocument();
    expect(bookings.getByText("3")).toBeInTheDocument();
    expect(bookings.getByText("Confirmed")).toBeInTheDocument();
  });

  it("shows empty states", async () => {
    vi.mocked(bookingApi.getRooms).mockResolvedValue([]);
    render(<Dashboard />);
    expect(await screen.findByText("There are no rooms.")).toBeInTheDocument();
    expect(await screen.findByText("You have no bookings yet.")).toBeInTheDocument();
  });

  it("shows a load error and loads the rooms after Try again", async () => {
    vi.mocked(bookingApi.getRooms).mockRejectedValueOnce(new ApiError(500, "The server ran into a problem."));
    const user = userEvent.setup();
    render(<Dashboard />);

    expect(await screen.findByRole("alert")).toHaveTextContent("The server ran into a problem.");
    await user.click(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByText("Vltava")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(bookingApi.getRooms).toHaveBeenCalledTimes(2);
  });
});
