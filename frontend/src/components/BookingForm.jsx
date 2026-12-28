import { useEffect, useRef, useState } from "react";
import { validateAttendees, validatePurpose } from "../utils/validation.js";
import ErrorMessage from "./ErrorMessage.jsx";
import FormField from "./FormField.jsx";

// onSubmit(values) rejects when the user can correct the problem or try again in this form
function BookingForm({ title, capacity, submitting, onSubmit, onCancel }) {
  const [purpose, setPurpose] = useState("");
  const [attendees, setAttendees] = useState(""); // a string while editing, sent as a number
  const [errors, setErrors] = useState({}); // { purpose, attendees, form }
  const purposeRef = useRef(null);
  const attendeesRef = useRef(null);

  useEffect(() => {
    purposeRef.current.focus(); // the form has just opened
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    const newErrors = {
      purpose: validatePurpose(purpose),
      attendees: validateAttendees(attendees, capacity),
    };
    setErrors(newErrors);
    if (newErrors.purpose) return purposeRef.current.focus();
    if (newErrors.attendees) return attendeesRef.current.focus();

    try {
      await onSubmit({ purpose: purpose.trim(), attendees: Number(attendees) });
    } catch (err) {
      if (err.code === "CAPACITY_EXCEEDED") {
        setErrors({ attendees: err.message });
        attendeesRef.current?.focus();
      } else {
        setErrors({ form: err.message });
      }
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="inline-form" aria-label={title}>
      <FormField
        id="purpose"
        label="Purpose"
        ref={purposeRef}
        value={purpose}
        error={errors.purpose}
        onChange={(e) => setPurpose(e.target.value)}
      />
      <FormField
        id="attendees"
        label={`Number of attendees (1 to ${capacity})`}
        type="number"
        min="1"
        ref={attendeesRef}
        value={attendees}
        error={errors.attendees}
        onChange={(e) => setAttendees(e.target.value)}
      />
      <ErrorMessage message={errors.form} />
      <div className="form-actions">
        {/* aria-disabled keeps the keyboard focus here; the parent ignores repeated submits */}
        <button type="submit" aria-disabled={submitting}>
          {submitting ? "Booking…" : "Confirm booking"}
        </button>
        <button type="button" className="button-secondary" onClick={onCancel} disabled={submitting}>
          Close
        </button>
      </div>
    </form>
  );
}

export default BookingForm;
