import { useRef, useState } from "react";
import { createBooking, getBookings, getRooms } from "../api/booking.js";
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
  const [openSlotId, setOpenSlotId] = useState(null); // the slot whose booking form is open
  const [notice, setNotice] = useState(null); // { type: "success" | "error", text }
  const [busy, setBusy] = useState(false); // disables the controls while a change is being sent
  const busyRef = useRef(false); // changes immediately, so it also stops a second call before the next render

  function reloadAll() {
    rooms.reload();
    bookings.reload();
  }

  function handleOpenSlot(slotId) {
    setNotice(null);
    setOpenSlotId(slotId);
  }

  async function handleBook(room, slot, values) {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    setNotice(null);
    try {
      await createBooking({ slotId: slot.id, ...values });
      setOpenSlotId(null);
      setNotice({ type: "success", text: `You booked ${room.name} for ${slot.startsAt}–${slot.endsAt}.` });
      reloadAll();
    } catch (err) {
      if (err.code !== "SLOT_TAKEN") throw err; // the form stays open and shows the error
      setOpenSlotId(null);
      setNotice({ type: "error", text: `${err.message} The rooms have been refreshed, please choose another slot.` });
      reloadAll();
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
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
          openSlotId={openSlotId}
          onOpenSlot={handleOpenSlot}
          onCloseSlot={() => setOpenSlotId(null)}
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
        <BookingList bookings={bookings.data} slotDetails={getSlotDetails(rooms.data ?? [])} />
      </ListSection>
    </>
  );
}

export default Dashboard;
