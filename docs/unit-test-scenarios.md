# Unit test scenarios

Run `npm test` in `frontend/`. The API is replaced: `vi.mock` for the functions in `api/`, a fake `fetch` for `api/client.js`. No backend is needed.

Tests marked **required** cover the scenarios listed in the assignment.

## Booking and cancelling (`src/pages/Dashboard.test.jsx`)

| Scenario | Type | Expected result | Test |
|---|---|---|---|
| Booking succeeds | Success | Success message, form closed, both lists reloaded | reports success, closes the form and refreshes both lists |
| Slot was taken (**required**) | Error | Explanation, no success, rooms reloaded | when the slot was taken, explains it, does not report success and refreshes the rooms |
| Another failure: 500, 403 (**required**) | Error | Message, values kept, no success | on 500 / on 403 shows the error, keeps the values and does not report success |
| Too many attendees reported by the server | Error | Message at the field, values kept | when there are too many attendees, shows it at the field and keeps the values |
| Invalid form, 5 variants (**required**) | Error | Message, no request | does not send a request with … |
| Repeated clicks (**required**) | Error | One request, success only after the answer | sends only one request for repeated clicks |
| Booking form closed | Success | No request, focus returns to Book | closes the form without a request and returns focus to the Book button |
| User who is not an editor | Success | No Book buttons | shows no Book buttons to a user who is not an editor |
| Taken slot | Success | No Book button for it | offers Book only for free slots |
| Cancelling succeeds | Success | Reason sent, success message, both lists reloaded | sends the reason, reports success and refreshes both lists |
| User keeps the booking | Success | No request, focus returns to the button | lets the user change their mind without sending a request |
| Invalid reason | Error | Message, no request | does not send a request without a valid reason |
| Already cancelled elsewhere | Error | Explanation, no success, both lists reloaded | when it was already cancelled, explains it, does not report success and refreshes both lists |
| Cancelling fails with 500 | Error | Message, reason kept, no success | on a server error keeps the reason and does not report success |
| Cancelled booking, or a viewer | Success | No cancel button | offers no cancel button for a cancelled booking or to a viewer |

## Lists, filter and coordinator (`src/pages/Dashboard.test.jsx`)

| Scenario | Type | Expected result | Test |
|---|---|---|---|
| First load | Success | Loading text, then data | shows a loading state first |
| Rooms loaded | Success | Every slot marked free or taken | shows every slot of a room as free or taken |
| Booking loaded | Success | Room, time, purpose, attendees, status | shows a booking with its room name, time, purpose, attendees and status |
| No data | Success | Empty messages | shows empty states |
| Loading fails | Error | Message, Try again loads the data | shows a load error and loads the rooms after Try again |
| Filter by people | Success | Only large enough rooms | shows only rooms for at least the entered number of people |
| No room matches | Success | Explanation, filter kept | explains when no room is large enough and keeps the filter |
| Booking in a hidden room | Success | Room name still shown | keeps the room details of bookings in rooms that are filtered out |
| Coordinator | Success | Owner shown, can cancel, cannot book | sees the owner of every booking and can cancel it, but cannot book |

## Session (`src/App.test.jsx`, `src/components/LoginForm.test.jsx`)

| Scenario | Type | Expected result | Test |
|---|---|---|---|
| Sign-in succeeds | Success | Name and role shown | shows the user's name and role after sign-in |
| Identity cannot be loaded | Error | Message, user stays signed out | stays signed out when the identity cannot be loaded |
| Sign-out without a connection | Error | User is signed out | signs out even when the server cannot be reached |
| 401 during a session | Error | Sign-in form with the reason | returns to the sign-in form and explains why after a 401 |
| Different user, late response | Error | No data of the previous user | does not show the previous user's data, even when it arrives late |
| Wrong password | Error | Message, can try again | shows an error for invalid credentials and lets the user try again |
| Empty sign-in field | Error | Message, no request | does not send a request when a field is empty |
| Sign-in submitted twice | Error | One request | sends only one request when the form is submitted twice |

## Requests (`src/api/client.test.js`, `src/hooks/useResource.test.js`)

| Scenario | Type | Expected result | Test |
|---|---|---|---|
| Protected request | Success | Bearer token sent | sends the token as a Bearer header |
| 204 response | Success | `null`, no parsing | returns null for 204 without parsing a body |
| Response with `errorCode` | Error | Readable `ApiError` | turns an errorCode into a readable ApiError |
| No connection | Error | `ApiError` with status 0 | reports a network failure as an ApiError with status 0 |
| Cancelled request | Error | `AbortError` kept | keeps an AbortError so a cancelled request is not shown as a failure |
| 401 while signed in | Error | Session handler called with the reason | calls the unauthorized handler with the reason on 401 while signed in |
| 403 | Error | Session handler not called | does not call the unauthorized handler on 403 |
| Late 401 for an old token | Error | Session handler not called | ignores a late 401 that belongs to the previous user's token |
| Late response after a reload | Error | Newer data stays | does not let a late response replace newer data |
| Refresh fails | Error | Previous data stays | keeps the previous data when a refresh fails |
