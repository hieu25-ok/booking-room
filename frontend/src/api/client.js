const BASE_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:3101";

// An error with the HTTP status and the backend error code, so callers can react to each case
export class ApiError extends Error {
  constructor(status, message, code) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

let authToken = null; // kept only in memory, never in localStorage
let onUnauthorized = () => {}; // called when the current session is rejected with 401

export function setAuthToken(token) {
  authToken = token;
}

export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

// Backend error codes (see backend/README.md) and the text shown to the user
const ERROR_MESSAGES = {
  INVALID_INPUT: "Some of the entered data is not valid.",
  INVALID_CREDENTIALS: "Invalid username or password.",
  UNAUTHENTICATED: "Your session has expired. Please sign in again.",
  FORBIDDEN: "You don't have permission to do this.",
  NOT_FOUND: "The requested record was not found.",
  SLOT_TAKEN: "This time slot has just been booked by someone else.",
  CAPACITY_EXCEEDED: "There are too many attendees for this room.",
  ALREADY_CANCELLED: "This booking has already been cancelled.",
  INTERNAL_ERROR: "The server ran into a problem. Please try again.",
};

export async function request(path, { method = "GET", body, signal } = {}) {
  const sentToken = authToken; // the user may change before the response arrives
  const headers = {};
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (sentToken) headers.Authorization = `Bearer ${sentToken}`;

  let res;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (err) {
    if (err.name === "AbortError") throw err; // cancelled on purpose, not a failure
    throw new ApiError(0, "Cannot reach the server. Please check that it is running.");
  }

  let data = null;
  if (res.status !== 204) { // 204 has no body to parse
    try {
      data = await res.json();
    } catch (err) {
      if (err.name === "AbortError") throw err;
      if (res.ok) throw new ApiError(res.status, "The server sent an unreadable response.");
    }
  }

  if (!res.ok) {
    const code = data?.errorCode;
    const message = ERROR_MESSAGES[code] ?? `Request failed (${res.status}).`;
    // A late 401 for an old token must not sign out the user who is signed in now
    if (res.status === 401 && sentToken && sentToken === authToken) onUnauthorized(message);
    throw new ApiError(res.status, message, code);
  }
  return data;
}
