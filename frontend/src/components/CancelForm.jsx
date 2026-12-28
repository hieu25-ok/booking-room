import { useEffect, useRef, useState } from "react";
import { validateReason } from "../utils/validation.js";
import ErrorMessage from "./ErrorMessage.jsx";
import FormField from "./FormField.jsx";

// onSubmit(reason) rejects when the user can try again in this form
function CancelForm({ title, submitting, onSubmit, onClose }) {
  const [reason, setReason] = useState("");
  const [errors, setErrors] = useState({}); // { reason, form }
  const reasonRef = useRef(null);

  useEffect(() => {
    reasonRef.current.focus(); // the form has just opened
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    const reasonError = validateReason(reason);
    setErrors({ reason: reasonError });
    if (reasonError) return reasonRef.current.focus();

    try {
      await onSubmit(reason.trim());
    } catch (err) {
      setErrors({ form: err.message });
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="inline-form" aria-label={title}>
      <FormField
        id="reason"
        label="Reason for cancelling"
        ref={reasonRef}
        value={reason}
        error={errors.reason}
        onChange={(e) => setReason(e.target.value)}
      />
      <ErrorMessage message={errors.form} />
      <div className="form-actions">
        <button type="submit" aria-disabled={submitting}>
          {submitting ? "Cancelling…" : "Confirm cancellation"}
        </button>
        <button type="button" className="button-secondary" onClick={onClose} disabled={submitting}>
          Keep booking
        </button>
      </div>
    </form>
  );
}

export default CancelForm;
