import { request } from "./client.js";

export function login(username, password) {
  return request("/auth/login", { method: "POST", body: { username, password } }); // { token, expiresAt }
}

export function getMe() {
  return request("/auth/me"); // { id, displayName, role }
}

export function logout() {
  return request("/auth/logout", { method: "POST", body: {} }); // 204, the backend requires an empty object
}
