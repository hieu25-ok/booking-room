# Room booking: local backend

Requires Node.js 20 or later. No database or Docker is needed.

```bash
npm run setup
npm start
```

- API: `http://127.0.0.1:3101`
- Swagger UI: `http://127.0.0.1:3101/api-docs/`
- OpenAPI: `http://127.0.0.1:3101/openapi.json`

To use another port, set the `PORT` environment variable. All data and sessions are in memory, so a restart resets everything. `npm test` checks this backend only. You must write your own frontend tests.

## Accounts

The password for every account is `demo-pass`. These are public exercise credentials.

| Username | Role |
|---|---|
| `alice`, `bob` | editor |
| `viewer` | viewer |
| `coordinator` | coordinator |

## API contract

All operations except `GET /health`, `POST /auth/login` and the documentation require `Authorization: Bearer TOKEN`. Tokens are valid for one hour. POST bodies are JSON with `Content-Type: application/json`. Unexpected or missing fields, wrong types and query parameters give 400. Status is 200 unless stated otherwise.

| Operation | Who | Body | Result |
|---|---|---|---|
| `POST /auth/login` | anyone | `username`, `password` | `token`, `expiresAt` |
| `GET /auth/me` | signed in | | `id`, `displayName`, `role` |
| `POST /auth/logout` | signed in | `{}` | 204, the token stops working |
| `GET /rooms` | signed in | | rooms with their time slots |
| `GET /bookings` | signed in | | own bookings; the coordinator gets all |
| `GET /bookings/{id}` | owner, coordinator | | one booking |
| `POST /bookings` | editor | `slotId`, `purpose`, `attendees` | 201 and the booking |
| `POST /bookings/{id}/cancel` | owner with role editor, coordinator | `reason` | the cancelled booking |

**Room:** `id`, `name`, `description`, `capacity`, `slots`. Each slot has `id`, `startsAt`, `endsAt`, `available`. All slots are for today.

**Booking:** `id`, `ownerId`, `slotId`, `purpose`, `attendees`, `status` (`confirmed` or `cancelled`), `cancelReason` (text or `null`), `createdAt`.

**Input rules:** `purpose` has 3 to 100 characters, `reason` has 3 to 200 characters, and neither may contain only spaces. `attendees` is an integer of at least 1.

Cancelling a booking makes its slot available again. The cancelled booking stays in the list.

## Errors

Errors have the form `{"errorCode": "..."}`.

| Status | Codes |
|---|---|
| 400 | `INVALID_INPUT` |
| 401 | `INVALID_CREDENTIALS` (login), `UNAUTHENTICATED` |
| 403 | `FORBIDDEN` |
| 404 | `NOT_FOUND`, also for another user's booking |
| 409 | `SLOT_TAKEN`, `CAPACITY_EXCEEDED` (more attendees than the room allows), `ALREADY_CANCELLED` |
| 413, 415 | `BODY_TOO_LARGE`, `UNSUPPORTED_MEDIA_TYPE` |
| 500 | `INTERNAL_ERROR` |
