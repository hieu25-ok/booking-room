import { request } from "./client.js";

export function getRooms(signal) {
  return request("/rooms", { signal }); // rooms with their time slots
}

export function getBookings(signal) {
  return request("/bookings", { signal }); // own bookings, the coordinator gets all
}

export function createBooking({ slotId, purpose, attendees }) {
  return request("/bookings", { method: "POST", body: { slotId, purpose, attendees } }); // attendees must be a number
}

export function cancelBooking(bookingId, reason) {
  return request(`/bookings/${bookingId}/cancel`, { method: "POST", body: { reason } });
}
