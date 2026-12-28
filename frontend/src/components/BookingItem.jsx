import { useRef } from "react";
import CancelForm from "./CancelForm.jsx";

// slot is missing when the rooms could not be loaded
function BookingItem({ booking, slot, showOwner, canCancel, busy, isOpen, onOpen, onClose, onCancelBooking }) {
  const cancelButtonRef = useRef(null);
  const isConfirmed = booking.status === "confirmed";
  const roomName = slot ? slot.roomName : "Room details unavailable";
  const time = slot ? `${slot.startsAt}–${slot.endsAt}` : "Unknown";
  const label = slot ? `${roomName} ${time}` : booking.purpose; // identifies the booking in buttons and messages

  function handleKeep() {
    onClose();
    cancelButtonRef.current.focus(); // back to where the user started
  }

  return (
    <li className="card">
      <h3>{roomName}</h3>
      <dl className="booking-details">
        {showOwner && (
          <div>
            <dt>Booked by</dt>
            <dd>{booking.ownerId}</dd>
          </div>
        )}
        <div>
          <dt>Time</dt>
          <dd>{time}</dd>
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
      {canCancel && isConfirmed && (
        <button
          type="button"
          ref={cancelButtonRef}
          className="button-secondary booking-action"
          aria-label={`Cancel booking ${label}`}
          aria-expanded={isOpen}
          disabled={busy}
          onClick={isOpen ? onClose : onOpen}
        >
          Cancel booking
        </button>
      )}
      {isOpen && (
        <CancelForm
          title={`Cancel booking ${label}`}
          submitting={busy}
          onSubmit={(reason) => onCancelBooking(booking.id, label, reason)}
          onClose={handleKeep}
        />
      )}
    </li>
  );
}

export default BookingItem;
