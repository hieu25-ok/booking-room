import { cancelBookingSchema, createBookingSchema, emptySchema, loginSchema } from './schemas.js';

const ref = (name) => ({ $ref: `#/components/schemas/${name}` });
const list = (name) => ({ type: 'array', items: ref(name) });
const string = { type: 'string' };
const json = (schema) => ({ content: { 'application/json': { schema } } });

function operation(summary, { body, id, ok = 200, result, errors = {}, isPublic }) {
  const all = { 400: ['INVALID_INPUT'], ...(isPublic ? {} : { 401: ['UNAUTHENTICATED'] }), ...errors, 500: ['INTERNAL_ERROR'] };
  if (body) Object.assign(all, { 413: ['BODY_TOO_LARGE'], 415: ['UNSUPPORTED_MEDIA_TYPE'] });
  const responses = { [ok]: { description: 'Success', ...(result ? json(result) : {}) } };
  for (const [status, codes] of Object.entries(all)) {
    responses[status] = {
      description: codes.join(' or '),
      ...json({ type: 'object', required: ['errorCode'], properties: { errorCode: { type: 'string', enum: codes } } }),
    };
  }
  return {
    summary,
    ...(isPublic ? {} : { security: [{ bearerAuth: [] }] }),
    ...(id ? { parameters: [{ name: 'id', in: 'path', required: true, schema: string }] } : {}),
    ...(body ? { requestBody: { required: true, ...json(body) } } : {}),
    responses,
  };
}

export const specification = {
  openapi: '3.0.3',
  info: { title: 'Room booking API', version: '1.0.0', description: 'Local practice backend.' },
  servers: [{ url: '/' }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer' } },
    schemas: {
      User: { type: 'object', properties: { id: string, displayName: string, role: string } },
      Slot: { type: 'object', properties: { id: string, startsAt: string, endsAt: string, available: { type: 'boolean' } } },
      Room: { type: 'object', properties: { id: string, name: string, description: string, capacity: { type: 'integer' }, slots: list('Slot') } },
      Booking: {
        type: 'object',
        properties: {
          id: string, ownerId: string, slotId: string, purpose: string, attendees: { type: 'integer' },
          status: { type: 'string', enum: ['confirmed', 'cancelled'] },
          cancelReason: { type: 'string', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
  paths: {
    '/health': { get: operation('Health check', { isPublic: true, result: { type: 'object', properties: { status: string } } }) },
    '/auth/login': { post: operation('Sign in', { isPublic: true, body: loginSchema, result: { type: 'object', properties: { token: string, expiresAt: string } }, errors: { 401: ['INVALID_CREDENTIALS'] } }) },
    '/auth/me': { get: operation('Current user', { result: ref('User') }) },
    '/auth/logout': { post: operation('Sign out', { body: emptySchema, ok: 204 }) },
    '/rooms': { get: operation('List rooms with their time slots', { result: list('Room') }) },
    '/bookings': {
      get: operation('List own bookings (coordinator: all bookings)', { result: list('Booking') }),
      post: operation('Create a booking (editor)', { body: createBookingSchema, ok: 201, result: ref('Booking'), errors: { 403: ['FORBIDDEN'], 404: ['NOT_FOUND'], 409: ['SLOT_TAKEN', 'CAPACITY_EXCEEDED'] } }),
    },
    '/bookings/{id}': { get: operation('Get one booking', { id: true, result: ref('Booking'), errors: { 404: ['NOT_FOUND'] } }) },
    '/bookings/{id}/cancel': { post: operation('Cancel a booking (owner with role editor, or coordinator)', { id: true, body: cancelBookingSchema, result: ref('Booking'), errors: { 403: ['FORBIDDEN'], 404: ['NOT_FOUND'], 409: ['ALREADY_CANCELLED'] } }) },
  },
};
