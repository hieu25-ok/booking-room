import { describe, it, expect, vi, afterEach } from "vitest";
import { request, setAuthToken, setUnauthorizedHandler, ApiError } from "./client.js";

// Replaces the browser fetch with one that returns the given response
function mockFetchResponse(status, body) {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status })
  ));
}

afterEach(() => {
  vi.unstubAllGlobals();
  setAuthToken(null);
  setUnauthorizedHandler(() => {});
});

describe("request", () => {
  it("sends the token as a Bearer header", async () => {
    mockFetchResponse(200, []);
    setAuthToken("abc");
    await request("/rooms");
    const [, options] = vi.mocked(fetch).mock.calls[0];
    expect(options.headers.Authorization).toBe("Bearer abc");
  });

  it("returns null for 204 without parsing a body", async () => {
    mockFetchResponse(204);
    await expect(request("/auth/logout", { method: "POST", body: {} })).resolves.toBeNull();
  });

  it("turns an errorCode into a readable ApiError", async () => {
    mockFetchResponse(409, { errorCode: "SLOT_TAKEN" });
    const error = await request("/bookings", { method: "POST", body: {} }).catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(409);
    expect(error.code).toBe("SLOT_TAKEN");
    expect(error.message).toBe("This time slot has just been booked by someone else.");
  });

  it("reports a network failure as an ApiError with status 0", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    const error = await request("/rooms").catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
  });

  it("keeps an AbortError so a cancelled request is not shown as a failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("Aborted", "AbortError")));
    await expect(request("/rooms")).rejects.toMatchObject({ name: "AbortError" });
  });

  it("calls the unauthorized handler with the reason on 401 while signed in", async () => {
    mockFetchResponse(401, { errorCode: "UNAUTHENTICATED" });
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    setAuthToken("expired");
    await expect(request("/rooms")).rejects.toThrow(ApiError);
    expect(onUnauthorized).toHaveBeenCalledExactlyOnceWith("Your session has expired. Please sign in again.");
  });

  it("does not call the unauthorized handler on 403", async () => {
    mockFetchResponse(403, { errorCode: "FORBIDDEN" });
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    setAuthToken("abc");
    await expect(request("/bookings")).rejects.toMatchObject({ status: 403 });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it("ignores a late 401 that belongs to the previous user's token", async () => {
    let respond;
    vi.stubGlobal("fetch", vi.fn().mockReturnValue(new Promise((resolve) => { respond = resolve; })));
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);

    setAuthToken("alice-token");
    const pending = request("/rooms");
    setAuthToken("bob-token"); // another user signs in before the response arrives
    respond(new Response(JSON.stringify({ errorCode: "UNAUTHENTICATED" }), { status: 401 }));

    await expect(pending).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).not.toHaveBeenCalled();
  });
});
