function RoomList({ rooms }) {
  return (
    <ul className="card-list room-list">
      {rooms.map((room) => (
        <li key={room.id} className="card">
          <h3>{room.name}</h3>
          <p className="muted">{room.description}</p>
          <p>Capacity: {room.capacity} people</p>
          <ul className="slot-list" aria-label={`Time slots for ${room.name}`}>
            {room.slots.map((slot) => (
              <li key={slot.id} className="slot">
                <span>{slot.startsAt}–{slot.endsAt}</span>
                <span className={slot.available ? "badge badge-free" : "badge badge-taken"}>
                  {slot.available ? "Free" : "Taken"}
                </span>
              </li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

export default RoomList;
