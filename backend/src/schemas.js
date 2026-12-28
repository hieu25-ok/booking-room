const text = (minLength, maxLength) => ({ type: 'string', minLength, maxLength, pattern: '\\S' });
const object = (properties) => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});

export const loginSchema = object({ username: text(1, 64), password: text(1, 128) });
export const emptySchema = object({});
export const createBookingSchema = object({
  slotId: text(1, 64),
  purpose: text(3, 100),
  attendees: { type: 'integer', minimum: 1, maximum: 500 },
});
export const cancelBookingSchema = object({ reason: text(3, 200) });
