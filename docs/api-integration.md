# API integration

The full contract is in [backend/README.md](../backend/README.md). The address is set by `VITE_API_URL`, default `http://127.0.0.1:3101`.

## Used endpoints

| Endpoint | Function | Used for |
|---|---|---|
| `POST /auth/login` | `login` | Getting the token |
| `GET /auth/me` | `getMe` | Name and role, because the login response has only the token |
| `POST /auth/logout` | `logout` | Ending the session on the server, body `{}` |
| `GET /rooms` | `getRooms` | Rooms and slots, also room names and times for bookings |
| `GET /bookings` | `getBookings` | Own bookings, or all for the coordinator |
| `POST /bookings` | `createBooking` | Booking a slot (editor) |
| `POST /bookings/{id}/cancel` | `cancelBooking` | Cancelling (editor for own bookings, coordinator for any) |

`GET /health` and `GET /bookings/{id}` are not used. Rooms are filtered in the browser, because the API rejects query parameters.

Every request after sign-in sends `Authorization: Bearer TOKEN`.

## Errors

`api/client.js` turns every failed request into an `ApiError` with `status`, `code` and a readable `message`.

| Status and code | What the app does |
|---|---|
| No connection | Says that the server cannot be reached. Lists offer Try again, forms keep their values |
| 400 `INVALID_INPUT` | Shows a message in the form. Normally prevented by validation |
| 401 `INVALID_CREDENTIALS` | Shows a message on the sign-in form |
| 401 `UNAUTHENTICATED` | Removes the token and private data, returns to sign-in and explains why. Ignored if the token is no longer the current one |
| 403 `FORBIDDEN` | Shows a message about missing permission. The user stays signed in |
| 404 `NOT_FOUND` | Shows a message in the form |
| 409 `SLOT_TAKEN` | Explains it, closes the form, reloads rooms and bookings |
| 409 `CAPACITY_EXCEEDED` | Shows the message at the attendees field, keeps the values and moves the focus there |
| 409 `ALREADY_CANCELLED` | Explains it, closes the form, reloads rooms and bookings |
| 413, 415 | Shows a general message with the status. Not expected, because the app always sends short JSON |
| 500 `INTERNAL_ERROR` | Shows a message. Lists offer Try again, forms keep their values |

A request cancelled by the app (`AbortError`) is not shown as an error.
