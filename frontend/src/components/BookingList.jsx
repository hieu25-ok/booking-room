import BookingItem from "./BookingItem.jsx";

function BookingList({
  bookings,
  slotDetails,
  showOwner,
  canCancel,
  busy,
  openBookingId,
  onOpenBooking,
  onClose,
  onCancelBooking,
}) {
  return (
    <ul className="card-list">
      {bookings.map((booking) => (
        <BookingItem
          key={booking.id}
          booking={booking}
          slot={slotDetails[booking.slotId]}
          showOwner={showOwner}
          canCancel={canCancel}
          busy={busy}
          isOpen={booking.id === openBookingId}
          onOpen={() => onOpenBooking(booking.id)}
          onClose={onClose}
          onCancelBooking={onCancelBooking}
        />
      ))}
    </ul>
  );
}

export default BookingList;
