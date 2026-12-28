import { useRef } from "react";
import BookingForm from "./BookingForm.jsx";

function RoomSlot({ room, slot, canBook, busy, isOpen, onOpen, onClose, onBook }) {
  const bookButtonRef = useRef(null);
  const time = `${slot.startsAt}–${slot.endsAt}`;

  function handleCancel() {
    onClose();
    bookButtonRef.current.focus(); // back to where the user started
  }

  return (
    <li className="slot">
      <span>{time}</span>
      <span className={slot.available ? "badge badge-free" : "badge badge-taken"}>
        {slot.available ? "Free" : "Taken"}
      </span>
      {canBook && slot.available && (
        <button
          type="button"
          ref={bookButtonRef}
          className="button-secondary slot-action"
          aria-label={`Book ${room.name} ${time}`}
          aria-expanded={isOpen}
          disabled={busy}
          onClick={isOpen ? onClose : onOpen}
        >
          Book
        </button>
      )}
      {isOpen && (
        <BookingForm
          title={`Book ${room.name} ${time}`}
          capacity={room.capacity}
          submitting={busy}
          onSubmit={onBook}
          onCancel={handleCancel}
        />
      )}
    </li>
  );
}

export default RoomSlot;
