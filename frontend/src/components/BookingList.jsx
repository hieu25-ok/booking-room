function BookingList({ bookings, slotDetails }) {
  return (
    <ul className="card-list">
      {bookings.map((booking) => {
        const slot = slotDetails[booking.slotId]; // missing when the rooms could not be loaded
        const isConfirmed = booking.status === "confirmed";
        return (
          <li key={booking.id} className="card">
            <h3>{slot ? slot.roomName : "Room details unavailable"}</h3>
            <dl className="booking-details">
              <div>
                <dt>Time</dt>
                <dd>{slot ? `${slot.startsAt}–${slot.endsAt}` : "Unknown"}</dd>
              </div>
              <div>
                <dt>Purpose</dt>
                <dd>{booking.purpose}</dd>
              </div>
              <div>
                <dt>Attendees</dt>
                <dd>{booking.attendees}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>
                  <span className={isConfirmed ? "badge badge-free" : "badge badge-taken"}>
                    {isConfirmed ? "Confirmed" : "Cancelled"}
                  </span>
                </dd>
              </div>
              {booking.cancelReason && (
                <div>
                  <dt>Cancel reason</dt>
                  <dd>{booking.cancelReason}</dd>
                </div>
              )}
            </dl>
          </li>
        );
      })}
    </ul>
  );
}

export default BookingList;
