# Room booking

React frontend for the practice assignment *Mock hackathon: Room booking*. Users sign in, see the rooms and their time slots, book a free slot, and view and cancel their bookings. The backend in `backend/` was supplied and is unchanged.

- [Architecture](docs/architecture.md)
- [API integration](docs/api-integration.md)
- [Unit test scenarios](docs/unit-test-scenarios.md)

## Setup

Requires npm and Node.js 22.13 or later in version 22, or version 24. Use two terminals, both starting in the repository root.

**1. Backend** on `http://127.0.0.1:3101`

```bash
cd backend
npm run setup
npm start
```

**2. Frontend** on `http://localhost:5173`

```bash
cd frontend
npm ci
npm start
```

Open `http://localhost:5173`. The password of every account is `demo-pass` (public exercise credentials).

| Username | Role | Can do |
|---|---|---|
| `alice`, `bob` | editor | Book free slots, see and cancel own bookings |
| `viewer` | viewer | See rooms and own bookings |
| `coordinator` | coordinator | See all bookings with their owner, cancel any confirmed booking |

Restarting the backend resets all data and ends all sessions.

## Commands

Run in `frontend/`.

| Command | Purpose |
|---|---|
| `npm start` | Development server |
| `npm test` | Unit tests, no backend needed |
| `npm run build` | Production build in `dist/` |
| `npm run lint` | ESLint |

## API address

The app reads `VITE_API_URL` and uses `http://127.0.0.1:3101` when it is not set. To change it, copy `frontend/.env.example` to `frontend/.env`, edit the value and restart the frontend.

## Results of the checks

`npm test`: 5 files, 47 tests, all passing.

The scenarios below were run on 28 December 2026 in Chromium with the supplied backend, using browser automation scripts written by the AI assistant. The scripts are not part of the repository.

| Scenario | Result |
|---|---|
| Wrong password shows an error, the username is kept | OK |
| Name and role are shown after sign-in | OK |
| Local Storage and Session Storage are empty after sign-in | OK |
| Alice signs out, Bob signs in and does not see Alice's booking | OK |
| Backend restarted while signed in: the next request returns to sign-in and explains why | OK |
| Rooms request blocked: error is shown, Try again loads the rooms | OK |
| Booking with an empty form: errors next to both fields, no request sent | OK |
| Alice books a slot that Bob has open in his form: Bob sees an explanation and refreshed rooms | OK |
| Simulated 500 when booking: error is shown, entered values are kept | OK |
| Cancelling: Keep booking sends no request, confirming frees the slot | OK |
| Booking cancelled in another session: explanation and refreshed data | OK |
| Coordinator sees owners and cancels bookings of other users | OK |
| Sign-in, booking and cancelling with a keyboard only | OK |
| 375 px and 1280 px: no horizontal page scrolling | OK |
| axe-core accessibility scan of sign-in, dashboard and both forms at both widths | No violations |

Not checked: a real screen reader and browsers other than Chromium. The 403 and `CAPACITY_EXCEEDED` responses are covered in the user interface by unit tests only, because the app hides or validates these cases before a request is sent.

## Use of AI

Claude (Anthropic) wrote the application code, the tests and this documentation, one part at a time, following my architecture. It also ran the checks listed above. I set the direction, reviewed each part and committed it.

## Division of work

Individual work.

## Limitations

- Reloading the page signs the user out, because the token is kept only in memory (required).
- Data is refreshed after the user's own actions, not when another user changes something.
- Sign-out ends the session in the app immediately. If the server cannot be reached at that moment, the token stays valid on the server until it expires (one hour).
- If the connection is lost after a booking was sent, the app reports an error although the server may have saved the booking. Signing in again shows the actual state.
- The coordinator sees the owner's ID, because the API does not return the name.
