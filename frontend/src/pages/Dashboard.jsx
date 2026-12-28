import { getBookings, getRooms } from "../api/booking.js";
import BookingList from "../components/BookingList.jsx";
import ListSection from "../components/ListSection.jsx";
import RoomList from "../components/RoomList.jsx";
import { useResource } from "../hooks/useResource.js";

// A booking contains only slotId, so the room name and time come from the rooms
function getSlotDetails(rooms) {
  return Object.fromEntries(
    rooms.flatMap((room) => room.slots.map((slot) => [slot.id, { ...slot, roomName: room.name }]))
  );
}

function Dashboard() {
  const rooms = useResource(getRooms);
  const bookings = useResource(getBookings);

  // Wait for the first load of the rooms, otherwise bookings would briefly appear without a room name
  const roomsPending = rooms.loading && !rooms.data;

  return (
    <>
      <ListSection
        id="rooms-heading"
        title="Rooms today"
        loading={rooms.loading}
        error={rooms.error}
        onRetry={rooms.reload}
        items={rooms.data}
        emptyText="There are no rooms."
      >
        <RoomList rooms={rooms.data} />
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
