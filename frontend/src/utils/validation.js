// The rules match backend/README.md. Text is checked after trimming, because the backend stores it trimmed.
function validateText(value, label, min, max) {
  const { length } = value.trim();
  if (length < min || length > max) return `${label} must have ${min} to ${max} characters.`;
  return null;
}

export function validatePurpose(value) {
  return validateText(value, "Purpose", 3, 100);
}

export function validateReason(value) {
  return validateText(value, "Reason", 3, 200);
}

// The value comes from an input, so it is a string
export function validateAttendees(value, capacity) {
  const attendees = Number(value); // "" becomes 0 and is rejected below
  if (!Number.isInteger(attendees) || attendees < 1) return "Enter a whole number of at least 1.";
  if (attendees > capacity) return `This room allows at most ${capacity} people.`;
  return null;
}
