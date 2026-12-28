import { randomBytes, randomUUID } from 'node:crypto';
import http from 'node:http';
import Ajv from 'ajv';
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { createData } from './data.js';
import { specification } from './openapi.js';
import { cancelBookingSchema, createBookingSchema, emptySchema, loginSchema } from './schemas.js';

const HOUR = 60 * 60 * 1000;
const roles = { alice: 'editor', bob: 'editor', viewer: 'viewer', coordinator: 'coordinator' };

function fail(status, code) {
  throw { status, code };
}

export function createApp() {
  const data = createData();
  const sessions = new Map();
  const ajv = new Ajv({ allErrors: true });

  const isTaken = (slotId) =>
    data.bookings.some((b) => b.slotId === slotId && b.status === 'confirmed');

  function authenticate(req) {
    const token = (req.get('Authorization') || '').match(/^Bearer ([a-f0-9]{64})$/)?.[1];
    const session = sessions.get(token);
    if (!session || session.expires <= Date.now()) {
      sessions.delete(token);
      fail(401, 'UNAUTHENTICATED');
    }
    return { token, id: session.id, displayName: session.displayName, role: session.role };
  }

  function findVisibleBooking(id, user) {
    const booking = data.bookings.find((b) => b.id === id);
    const visible = booking && (booking.ownerId === user.id || user.role === 'coordinator');
    return visible ? booking : fail(404, 'NOT_FOUND');
  }

  // policy: 'public', 'auth' (any signed-in user) or a list of roles
  const routes = [
    ['get', '/health', 'public', null, () => [200, { status: 'ok' }]],
    ['post', '/auth/login', 'public', loginSchema, ({ body }) => {
      if (!Object.hasOwn(roles, body.username) || body.password !== 'demo-pass') {
        fail(401, 'INVALID_CREDENTIALS');
      }
      const token = randomBytes(32).toString('hex');
      const expires = Date.now() + HOUR;
      const displayName = body.username[0].toUpperCase() + body.username.slice(1);
      sessions.set(token, { id: body.username, displayName, role: roles[body.username], expires });
      return [200, { token, expiresAt: new Date(expires).toISOString() }];
    }],
    ['get', '/auth/me', 'auth', null, ({ user }) => [
      200, { id: user.id, displayName: user.displayName, role: user.role },
    ]],
    ['post', '/auth/logout', 'auth', emptySchema, ({ user }) => {
      sessions.delete(user.token);
      return [204];
    }],
    ['get', '/rooms', 'auth', null, () => [
      200,
      data.rooms.map((room) => ({
        ...room,
        slots: data.slots
          .filter((slot) => slot.roomId === room.id)
          .map(({ id, startsAt, endsAt }) => ({ id, startsAt, endsAt, available: !isTaken(id) })),
      })),
    ]],
    ['get', '/bookings', 'auth', null, ({ user }) => [
      200, data.bookings.filter((b) => b.ownerId === user.id || user.role === 'coordinator'),
    ]],
    ['get', '/bookings/:id', 'auth', null, ({ user, id }) => [200, findVisibleBooking(id, user)]],
    ['post', '/bookings', ['editor'], createBookingSchema, ({ user, body }) => {
      const slot = data.slots.find((s) => s.id === body.slotId) ?? fail(404, 'NOT_FOUND');
      const room = data.rooms.find((r) => r.id === slot.roomId);
      if (body.attendees > room.capacity) fail(409, 'CAPACITY_EXCEEDED');
      if (isTaken(slot.id)) fail(409, 'SLOT_TAKEN');
      const booking = {
        id: randomUUID(),
        ownerId: user.id,
        slotId: slot.id,
        purpose: body.purpose.trim(),
        attendees: body.attendees,
        status: 'confirmed',
        cancelReason: null,
        createdAt: new Date().toISOString(),
      };
      data.bookings.push(booking);
      return [201, booking];
    }],
    ['post', '/bookings/:id/cancel', ['editor', 'coordinator'], cancelBookingSchema,
      ({ user, id, body }) => {
        const booking = findVisibleBooking(id, user);
        if (booking.status === 'cancelled') fail(409, 'ALREADY_CANCELLED');
        booking.status = 'cancelled';
        booking.cancelReason = body.reason.trim();
        return [200, booking];
      }],
  ];

  const app = express();
  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.set({
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Authorization, Content-Type',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Cache-Control': 'no-store',
    });
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });
  app.get('/openapi.json', (req, res) => res.json(specification));
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specification));

  const readBody = [
    (req, res, next) =>
      next(req.is('application/json') ? undefined : { status: 415, code: 'UNSUPPORTED_MEDIA_TYPE' }),
    express.json({ limit: '8kb', strict: false }),
  ];

  for (const [method, path, policy, schema, run] of routes) {
    const validate = schema && ajv.compile(schema);
    app[method](path, ...(method === 'post' ? readBody : []), (req, res) => {
      const user = policy === 'public' ? null : authenticate(req);
      if (Array.isArray(policy) && !policy.includes(user.role)) fail(403, 'FORBIDDEN');
      if (Object.keys(req.query).length > 0) fail(400, 'INVALID_INPUT');
      if (validate && !validate(req.body)) fail(400, 'INVALID_INPUT');
      const [status, result] = run({ user, body: req.body, id: req.params.id });
      if (result === undefined) return res.status(status).end();
      res.status(status).json(result);
    });
  }

  app.use(() => fail(404, 'NOT_FOUND'));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error.type === 'entity.too.large') error = { status: 413, code: 'BODY_TOO_LARGE' };
    else if (error.type === 'entity.parse.failed') error = { status: 400, code: 'INVALID_INPUT' };
    const known = error.status && error.code;
    res.status(known ? error.status : 500).json({ errorCode: known ? error.code : 'INTERNAL_ERROR' });
  });

  return http.createServer(app);
}
