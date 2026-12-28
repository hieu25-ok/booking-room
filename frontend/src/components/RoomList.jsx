import RoomSlot from "./RoomSlot.jsx";

function RoomList({ rooms, canBook, busy, openSlotId, onOpenSlot, onCloseSlot, onBook }) {
  return (
    <ul className="card-list room-list">
      {rooms.map((room) => (
        <li key={room.id} className="card">
          <h3>{room.name}</h3>
          <p className="muted">{room.description}</p>
          <p>Capacity: {room.capacity} people</p>
          <ul className="slot-list" aria-label={`Time slots for ${room.name}`}>
            {room.slots.map((slot) => (
              <RoomSlot
                key={slot.id}
                room={room}
                slot={slot}
                canBook={canBook}
                busy={busy}
                isOpen={slot.id === openSlotId}
                onOpen={() => onOpenSlot(slot.id)}
                onClose={onCloseSlot}
                onBook={(values) => onBook(room, slot, values)}
              />
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

export default RoomList;
