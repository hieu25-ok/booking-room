import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Dashboard from "./Dashboard.jsx";
import * as bookingApi from "../api/booking.js";
import { ApiError } from "../api/client.js";
import { useAuth } from "../auth/AuthContext.js";

vi.mock("../api/booking.js", () => ({
  getRooms: vi.fn(),
  getBookings: vi.fn(),
  createBooking: vi.fn(),
  cancelBooking: vi.fn(),
}));

vi.mock("../auth/AuthContext.js", () => ({
  useAuth: vi.fn(),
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
  vi.resetAllMocks();
  vi.mocked(useAuth).mockReturnValue({ isEditor: true });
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

const BOOK_BUTTON = { name: "Book Vltava 10:00–12:00" };

// Opens the form for the free slot and fills it in
async function fillForm(user, { purpose = "Team meeting", attendees = "3" } = {}) {
  await user.click(await screen.findByRole("button", BOOK_BUTTON));
  if (purpose) await user.type(screen.getByLabelText("Purpose"), purpose);
  if (attendees) await user.type(screen.getByLabelText(/Number of attendees/), attendees);
}

const confirmButton = () => screen.getByRole("button", { name: "Confirm booking" });

describe("Creating a booking", () => {
  it("shows no Book buttons to a user who is not an editor", async () => {
    vi.mocked(useAuth).mockReturnValue({ isEditor: false });
    render(<Dashboard />);
    expect(await screen.findByText("Vltava")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Book/ })).not.toBeInTheDocument();
  });

  it("offers Book only for free slots", async () => {
    render(<Dashboard />);
    expect(await screen.findByRole("button", BOOK_BUTTON)).toBeEnabled();
    expect(screen.queryByRole("button", { name: "Book Vltava 12:00–14:00" })).not.toBeInTheDocument();
  });

  it("reports success, closes the form and refreshes both lists", async () => {
    vi.mocked(bookingApi.createBooking).mockResolvedValue({ id: "b1" });
    const user = userEvent.setup();
    render(<Dashboard />);
    await fillForm(user, { purpose: "  Team meeting  " });
    await user.click(confirmButton());

    const status = await screen.findByRole("status");
    expect(status).toHaveTextContent("You booked Vltava for 10:00–12:00.");
    expect(status).toHaveFocus();
    expect(bookingApi.createBooking).toHaveBeenCalledWith({ slotId: "r1-10", purpose: "Team meeting", attendees: 3 });
    expect(screen.queryByLabelText("Purpose")).not.toBeInTheDocument();
    expect(bookingApi.getRooms).toHaveBeenCalledTimes(2);
    expect(bookingApi.getBookings).toHaveBeenCalledTimes(2);
  });

  it("when the slot was taken, explains it, does not report success and refreshes the rooms", async () => {
    vi.mocked(bookingApi.createBooking).mockRejectedValue(
      new ApiError(409, "This time slot has just been taken.", "SLOT_TAKEN")
    );
    const user = userEvent.setup();
    render(<Dashboard />);
    await fillForm(user);
    await user.click(confirmButton());

    expect(await screen.findByRole("alert")).toHaveTextContent("This time slot has just been taken.");
    expect(screen.queryByText(/You booked/)).not.toBeInTheDocument();
    expect(bookingApi.getRooms).toHaveBeenCalledTimes(2);
  });

  it("when there are too many attendees, shows it at the field and keeps the values", async () => {
    vi.mocked(bookingApi.createBooking).mockRejectedValue(
      new ApiError(409, "There are too many attendees for this room.", "CAPACITY_EXCEEDED")
    );
    const user = userEvent.setup();
    render(<Dashboard />);
    await fillForm(user);
    await user.click(confirmButton());

    const attendees = screen.getByLabelText(/Number of attendees/);
    expect(await screen.findByRole("alert")).toHaveTextContent("There are too many attendees for this room.");
    expect(attendees).toHaveAccessibleDescription("There are too many attendees for this room.");
    expect(attendees).toHaveValue(3);
    expect(attendees).toHaveFocus();
    expect(screen.getByLabelText("Purpose")).toHaveValue("Team meeting");
    expect(screen.queryByText(/You booked/)).not.toBeInTheDocument();
  });

  it.each([
    [500, "INTERNAL_ERROR", "The server ran into a problem. Please try again."],
    [403, "FORBIDDEN", "You don't have permission to do this."],
  ])("on %i shows the error, keeps the values and does not report success", async (status, code, message) => {
    vi.mocked(bookingApi.createBooking).mockRejectedValue(new ApiError(status, message, code));
    const user = userEvent.setup();
    render(<Dashboard />);
    await fillForm(user);
    await user.click(confirmButton());

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(screen.queryByText(/You booked/)).not.toBeInTheDocument();
    expect(screen.getByLabelText("Purpose")).toHaveValue("Team meeting");
    expect(confirmButton()).toHaveAttribute("aria-disabled", "false");
  });

  it.each([
    ["a short purpose", { purpose: "ab" }, "Purpose must have 3 to 100 characters."],
    ["a purpose with only spaces", { purpose: "     " }, "Purpose must have 3 to 100 characters."],
    ["no attendees", { attendees: "" }, "Enter a whole number of at least 1."],
    ["a decimal number", { attendees: "2.5" }, "Enter a whole number of at least 1."],
    ["more attendees than the capacity", { attendees: "5" }, "This room allows at most 4 people."],
  ])("does not send a request with %s", async (_, values, message) => {
    const user = userEvent.setup();
    render(<Dashboard />);
    await fillForm(user, values);
    await user.click(confirmButton());

    expect(screen.getByRole("alert")).toHaveTextContent(message);
    expect(bookingApi.createBooking).not.toHaveBeenCalled();
  });

  it("sends only one request for repeated clicks", async () => {
    let finish;
    vi.mocked(bookingApi.createBooking).mockReturnValue(new Promise((resolve) => { finish = resolve; }));
    const user = userEvent.setup();
    render(<Dashboard />);
    await fillForm(user);

    const button = confirmButton();
    act(() => { // both clicks happen before React renders again
      button.click();
      button.click();
    });
    await user.click(button);

    expect(bookingApi.createBooking).toHaveBeenCalledTimes(1);
    expect(button).toHaveAttribute("aria-disabled", "true");
    expect(screen.queryByText(/You booked/)).not.toBeInTheDocument();

    await act(async () => finish({ id: "b1" }));
    expect(screen.getByRole("status")).toHaveTextContent("You booked Vltava");
  });

  it("closes the form without a request and returns focus to the Book button", async () => {
    const user = userEvent.setup();
    render(<Dashboard />);
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Close" }));

    expect(screen.queryByLabelText("Purpose")).not.toBeInTheDocument();
    expect(screen.getByRole("button", BOOK_BUTTON)).toHaveFocus();
    expect(bookingApi.createBooking).not.toHaveBeenCalled();
  });
});

const CANCEL_BUTTON = { name: "Cancel booking Vltava 12:00–14:00" };

describe("Cancelling a booking", () => {
  beforeEach(() => {
    vi.mocked(bookingApi.getBookings).mockResolvedValue([BOOKING]);
  });

  async function fillReason(user, reason) {
    await user.click(await screen.findByRole("button", CANCEL_BUTTON));
    await user.type(screen.getByLabelText("Reason for cancelling"), reason);
  }
  const confirmCancel = () => screen.getByRole("button", { name: "Confirm cancellation" });

  it("sends the reason, reports success and refreshes both lists", async () => {
    vi.mocked(bookingApi.cancelBooking).mockResolvedValue({ ...BOOKING, status: "cancelled" });
    const user = userEvent.setup();
    render(<Dashboard />);
    await fillReason(user, " Not needed ");
    await user.click(confirmCancel());

    expect(await screen.findByRole("status")).toHaveTextContent("The booking Vltava 12:00–14:00 was cancelled.");
    expect(bookingApi.cancelBooking).toHaveBeenCalledWith("b1", "Not needed");
    expect(bookingApi.getRooms).toHaveBeenCalledTimes(2);
    expect(bookingApi.getBookings).toHaveBeenCalledTimes(2);
  });

  it("lets the user change their mind without sending a request", async () => {
    const user = userEvent.setup();
    render(<Dashboard />);
    await fillReason(user, "Not needed");
    await user.click(screen.getByRole("button", { name: "Keep booking" }));

    expect(screen.queryByLabelText("Reason for cancelling")).not.toBeInTheDocument();
    expect(screen.getByRole("button", CANCEL_BUTTON)).toHaveFocus();
    expect(bookingApi.cancelBooking).not.toHaveBeenCalled();
  });

  it("does not send a request without a valid reason", async () => {
    const user = userEvent.setup();
    render(<Dashboard />);
    await fillReason(user, "    ");
    await user.click(confirmCancel());

    expect(screen.getByRole("alert")).toHaveTextContent("Reason must have 3 to 200 characters.");
    expect(bookingApi.cancelBooking).not.toHaveBeenCalled();
  });

  it("when it was already cancelled, explains it, does not report success and refreshes both lists", async () => {
    vi.mocked(bookingApi.cancelBooking).mockRejectedValue(
      new ApiError(409, "This booking has already been cancelled.", "ALREADY_CANCELLED")
    );
    const user = userEvent.setup();
    render(<Dashboard />);
    await fillReason(user, "Not needed");
    await user.click(confirmCancel());

    expect(await screen.findByRole("alert")).toHaveTextContent("This booking has already been cancelled.");
    expect(screen.queryByText(/was cancelled\./)).not.toBeInTheDocument();
    expect(bookingApi.getRooms).toHaveBeenCalledTimes(2);
    expect(bookingApi.getBookings).toHaveBeenCalledTimes(2);
  });

  it("on a server error keeps the reason and does not report success", async () => {
    vi.mocked(bookingApi.cancelBooking).mockRejectedValue(
      new ApiError(500, "The server ran into a problem. Please try again.", "INTERNAL_ERROR")
    );
    const user = userEvent.setup();
    render(<Dashboard />);
    await fillReason(user, "Not needed");
    await user.click(confirmCancel());

    expect(await screen.findByRole("alert")).toHaveTextContent("The server ran into a problem.");
    expect(screen.getByLabelText("Reason for cancelling")).toHaveValue("Not needed");
    expect(screen.queryByText(/was cancelled\./)).not.toBeInTheDocument();
  });

  it("offers no cancel button for a cancelled booking or to a viewer", async () => {
    vi.mocked(bookingApi.getBookings).mockResolvedValue([{ ...BOOKING, status: "cancelled", cancelReason: "Not needed" }]);
    const { unmount } = render(<Dashboard />);
    expect(await screen.findByText("Cancelled")).toBeInTheDocument();
    expect(screen.queryByRole("button", CANCEL_BUTTON)).not.toBeInTheDocument();
    unmount();

    vi.mocked(bookingApi.getBookings).mockResolvedValue([BOOKING]);
    vi.mocked(useAuth).mockReturnValue({ isEditor: false });
    render(<Dashboard />);
    expect(await screen.findByText("Confirmed")).toBeInTheDocument();
    expect(screen.queryByRole("button", CANCEL_BUTTON)).not.toBeInTheDocument();
  });
});

describe("Room filter", () => {
  const BIG_ROOM = { id: "r3", name: "Morava", description: "Lecture room", capacity: 30, slots: [] };

  beforeEach(() => {
    vi.mocked(bookingApi.getRooms).mockResolvedValue([...ROOMS, BIG_ROOM]);
  });

  it("shows only rooms for at least the entered number of people", async () => {
    const user = userEvent.setup();
    render(<Dashboard />);
    const filter = await screen.findByLabelText("Show rooms for at least (people)");

    await user.type(filter, "4"); // equal to the capacity of Vltava
    expect(screen.getByText("Showing 2 of 2 rooms")).toBeInTheDocument();

    await user.clear(filter);
    await user.type(filter, "5");
    expect(screen.queryByText("Vltava")).not.toBeInTheDocument();
    expect(screen.getByText("Morava")).toBeInTheDocument();

    await user.clear(filter);
    expect(screen.getByText("Vltava")).toBeInTheDocument();
  });

  it("explains when no room is large enough and keeps the filter", async () => {
    const user = userEvent.setup();
    render(<Dashboard />);
    await user.type(await screen.findByLabelText("Show rooms for at least (people)"), "99");
    expect(screen.getByText("No room is large enough.")).toBeInTheDocument();
    expect(screen.getByLabelText("Show rooms for at least (people)")).toHaveValue(99);
  });

  it("keeps the room details of bookings in rooms that are filtered out", async () => {
    vi.mocked(bookingApi.getBookings).mockResolvedValue([BOOKING]);
    const user = userEvent.setup();
    render(<Dashboard />);
    await user.type(await screen.findByLabelText("Show rooms for at least (people)"), "10");
    expect(within(roomsSection()).queryByText("Vltava")).not.toBeInTheDocument();
    expect(within(bookingsSection()).getByText("Vltava")).toBeInTheDocument();
  });
});

describe("Coordinator", () => {
  it("sees the owner of every booking and can cancel it, but cannot book", async () => {
    vi.mocked(useAuth).mockReturnValue({ isEditor: false, isCoordinator: true });
    vi.mocked(bookingApi.getBookings).mockResolvedValue([BOOKING]);
    vi.mocked(bookingApi.cancelBooking).mockResolvedValue({ ...BOOKING, status: "cancelled" });
    const user = userEvent.setup();
    render(<Dashboard />);

    const bookings = within(screen.getByRole("region", { name: "All bookings" }));
    expect(await bookings.findByText("alice")).toBeInTheDocument();
    expect(screen.queryByRole("button", BOOK_BUTTON)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", CANCEL_BUTTON));
    await user.type(screen.getByLabelText("Reason for cancelling"), "Maintenance");
    await user.click(screen.getByRole("button", { name: "Confirm cancellation" }));
    expect(await screen.findByRole("status")).toHaveTextContent("was cancelled.");
    expect(bookingApi.cancelBooking).toHaveBeenCalledWith("b1", "Maintenance");
  });
});
