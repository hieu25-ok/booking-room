import FormField from "./FormField.jsx";

function RoomFilter({ value, onChange, disabled, shownCount, totalCount }) {
  return (
    <div className="room-filter">
      <FormField
        id="min-people"
        label="Show rooms for at least (people)"
        type="number"
        min="1"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
      />
      {/* aria-live announces the new count without moving the focus */}
      <p aria-live="polite" className="muted">Showing {shownCount} of {totalCount} rooms</p>
    </div>
  );
}

export default RoomFilter;
