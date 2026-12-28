import { useRef, useState } from "react";
import { cancelBooking, createBooking, getBookings, getRooms } from "../api/booking.js";
import { useAuth } from "../auth/AuthContext.js";
import BookingList from "../components/BookingList.jsx";
import ListSection from "../components/ListSection.jsx";
import Notice from "../components/Notice.jsx";
import RoomList from "../components/RoomList.jsx";
import { useResource } from "../hooks/useResource.js";

// A booking contains only slotId, so the room name and time come from the rooms
function getSlotDetails(rooms) {
  return Object.fromEntries(
    rooms.flatMap((room) => room.slots.map((slot) => [slot.id, { ...slot, roomName: room.name }]))
  );
}

function Dashboard() {
  const { isEditor } = useAuth();
  const rooms = useResource(getRooms);
  const bookings = useResource(getBookings);
  const [openFormId, setOpenFormId] = useState(null); // id of the slot or booking whose form is open
  const [notice, setNotice] = useState(null); // { type: "success" | "error", text }
  const [busy, setBusy] = useState(false); // disables the controls while a change is being sent
  const busyRef = useRef(false); // changes immediately, so it also stops a second call before the next render

  function openForm(id) {
    setNotice(null);
    setOpenFormId(id);
  }

  function closeForm() {
    setOpenFormId(null);
  }

  // Runs one change at a time. A conflict means the screen is out of date, so both lists are loaded again.
  // Any other error is thrown back to the open form, which shows it and keeps the entered values.
  async function runAction(send, { successText, conflictCode, conflictHint }) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      await send();
      setNotice({ type: "success", text: successText });
    } catch (err) {
      if (err.code !== conflictCode) throw err;
      setNotice({ type: "error", text: `${err.message} ${conflictHint}` });
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
    closeForm();
    rooms.reload();
    bookings.reload();
  }

  function handleBook(room, slot, values) {
    return runAction(() => createBooking({ slotId: slot.id, ...values }), {
      successText: `You booked ${room.name} for ${slot.startsAt}–${slot.endsAt}.`,
      conflictCode: "SLOT_TAKEN",
      conflictHint: "The rooms have been refreshed, please choose another slot.",
    });
  }

  function handleCancelBooking(bookingId, label, reason) {
    return runAction(() => cancelBooking(bookingId, reason), {
      successText: `The booking ${label} was cancelled.`,
      conflictCode: "ALREADY_CANCELLED",
      conflictHint: "The bookings have been refreshed.",
    });
  }

  // Wait for the first load of the rooms, otherwise bookings would briefly appear without a room name
  const roomsPending = rooms.loading && !rooms.data;

  return (
    <>
      <Notice notice={notice} />

      <ListSection
        id="rooms-heading"
        title="Rooms today"
        loading={rooms.loading}
        error={rooms.error}
        onRetry={rooms.reload}
        items={rooms.data}
        emptyText="There are no rooms."
      >
        <RoomList
          rooms={rooms.data}
          canBook={isEditor}
          busy={busy}
          openSlotId={openFormId}
          onOpenSlot={openForm}
          onCloseSlot={closeForm}
          onBook={handleBook}
        />
      </ListSection>

      <ListSection
        id="bookings-heading"
        title="My bookings"
        loading={bookings.loading || roomsPending}
        error={bookings.error}
        onRetry={bookings.reload}
        items={roomsPending ? null : bookings.data}
        emptyText="You have no bookings yet."
      >
        <BookingList
          bookings={bookings.data}
          slotDetails={getSlotDetails(rooms.data ?? [])}
          canCancel={isEditor}
          busy={busy}
          openBookingId={openFormId}
          onOpenBooking={openForm}
          onClose={closeForm}
          onCancelBooking={handleCancelBooking}
        />
      </ListSection>
    </>
  );
}

export default Dashboard;
