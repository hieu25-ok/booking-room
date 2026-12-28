# Architecture

## Main parts

```
pages/Dashboard        state of the screen, booking and cancelling
  components/          what the user sees; reports actions through callbacks
  hooks/useResource    loading, error, reload and cancelling of read requests
auth/AuthProvider      signed-in user, sign-in, sign-out, end of session
api/booking, api/auth  one function per backend operation
api/client             address, token, JSON, errors, 401
utils/validation       rules for the form fields
```

`App` shows `LoginForm` when nobody is signed in, otherwise `Header` and `Dashboard`. Components in `components/` do not call the booking API.

## Data flow

**Reading.** `useResource(getRooms)` loads data when `Dashboard` appears and returns `data`, `error`, `loading` and `reload`. `ListSection` turns them into the loading, error and empty states. A booking contains only `slotId`, so `Dashboard` finds the room name and time in the rooms data.

**Changing.** Booking and cancelling both go through `runAction` in `Dashboard`:

1. Stop if another change is running.
2. Send the request and wait for the answer.
3. On success or a conflict, show the result, close the form and reload both lists.
4. On any other error, pass it to the open form, which shows it and keeps the entered values.

## State

| State | Place |
|---|---|
| Token | Variable in `api/client.js`, memory only |
| User, reason why the session ended | `AuthProvider` |
| Rooms, bookings | `useResource` in `Dashboard` |
| Open form, notice, running change, filter | `Dashboard` |
| Entered values, field errors | The form itself |

The filtered rooms are calculated during rendering and are not stored.

## Decisions

| Decision | Reason |
|---|---|
| One `request()` function | The token, error messages and 401 are handled in one place |
| No router or state library | There is one screen and little shared state |
| Reload after a change instead of editing local data | The server decides availability, and other users may have changed it |
| Success only after the server answers | A failed request can never look successful |
| Lock in a ref and `busy` in state | The ref changes immediately and stops a second call; the state updates the buttons |
| A 401 counts only if its token is still the current one | A late answer for the previous user must not sign out the new one |
| Requests are aborted on reload and unmount | A late response cannot replace newer data |
| Signed-in screens unmount when the session ends | Their private data is removed with them |
| Validation in the browser and errors from the server | The browser gives fast feedback, the server has the final word |
| Forms open next to the slot or booking | The context stays visible and the keyboard order is natural |
| Submit buttons use `aria-disabled` | A `disabled` button would lose the keyboard focus |

Hidden buttons are only a convenience. Permissions are enforced by the backend.
