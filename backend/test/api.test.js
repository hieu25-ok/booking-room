import assert from 'node:assert/strict';
import { afterEach, beforeEach, test } from 'node:test';
import { createApp } from '../src/app.js';

let app;
let base;

beforeEach(async () => {
  app = createApp();
  await new Promise((resolve) => app.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${app.address().port}`;
});
afterEach(() => new Promise((resolve) => app.close(resolve)));

async function call(path, { token, body } = {}) {
  const response = await fetch(base + path, {
    method: body ? 'POST' : 'GET',
    headers: {
      ...(token && { Authorization: `Bearer ${token}` }),
      ...(body && { 'Content-Type': 'application/json' }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: response.status, data: response.status === 204 ? null : await response.json() };
}
const login = async (username) =>
  (await call('/auth/login', { body: { username, password: 'demo-pass' } })).data.token;
const valid = { slotId: 'r1-10', purpose: 'Team meeting', attendees: 3 };

test('session: login, me, logout', async () => {
  assert.deepEqual(await call('/auth/login', { body: { username: 'alice', password: 'x' } }), { status: 401, data: { errorCode: 'INVALID_CREDENTIALS' } });
  const token = await login('alice');
  assert.deepEqual((await call('/auth/me', { token })).data, { id: 'alice', displayName: 'Alice', role: 'editor' });
  assert.equal((await call('/auth/logout', { token, body: {} })).status, 204);
  assert.equal((await call('/auth/me', { token })).status, 401);
});

test('booking: validation, roles, ownership and conflicts', async () => {
  const [alice, bob, viewer] = [await login('alice'), await login('bob'), await login('viewer')];
  for (const bad of [{ purpose: 'ab' }, { purpose: '    ' }, { attendees: '3' }, { attendees: 0 }, { extra: 1 }]) {
    assert.equal((await call('/bookings', { token: alice, body: { ...valid, ...bad } })).status, 400);
  }
  assert.equal((await call('/bookings', { token: viewer, body: valid })).status, 403);
  assert.equal((await call('/bookings', { token: alice, body: { ...valid, slotId: 'nope' } })).status, 404);
  assert.equal((await call('/bookings', { token: alice, body: { ...valid, attendees: 5 } })).data.errorCode, 'CAPACITY_EXCEEDED');
  const made = await call('/bookings', { token: alice, body: valid });
  assert.equal(made.status, 201);
  assert.equal((await call('/bookings', { token: bob, body: valid })).data.errorCode, 'SLOT_TAKEN');
  assert.equal((await call('/rooms', { token: bob })).data[0].slots[0].available, false);
  assert.equal((await call(`/bookings/${made.data.id}`, { token: bob })).status, 404);
  assert.deepEqual((await call('/bookings', { token: bob })).data, []);
});

test('cancel: owner or coordinator, frees the slot, only once', async () => {
  const [alice, bob, viewer, coordinator] = [await login('alice'), await login('bob'), await login('viewer'), await login('coordinator')];
  const { id } = (await call('/bookings', { token: alice, body: valid })).data;
  const body = { reason: 'Not needed' };
  assert.equal((await call(`/bookings/${id}/cancel`, { token: bob, body })).status, 404);
  assert.equal((await call('/bookings/v1/cancel', { token: viewer, body })).status, 403);
  assert.equal((await call('/bookings', { token: coordinator })).data.length, 2);
  const cancelled = await call(`/bookings/${id}/cancel`, { token: alice, body });
  assert.equal(cancelled.data.status, 'cancelled');
  assert.equal(cancelled.data.cancelReason, 'Not needed');
  assert.equal((await call(`/bookings/${id}/cancel`, { token: coordinator, body })).data.errorCode, 'ALREADY_CANCELLED');
  assert.equal((await call('/bookings', { token: bob, body: valid })).status, 201);
});

test('two users book the same slot at the same time: one wins', async () => {
  const tokens = [await login('alice'), await login('bob')];
  const results = await Promise.all(tokens.map((token) => call('/bookings', { token, body: valid })));
  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
});
