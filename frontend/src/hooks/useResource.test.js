import { describe, it, expect, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useResource } from "./useResource.js";

// A fetcher whose responses are finished by the test, in any order
function createFetcher() {
  const calls = [];
  const fetcher = vi.fn((signal) => new Promise((resolve, reject) => {
    calls.push({ signal, resolve, reject });
  }));
  return { fetcher, calls };
}

describe("useResource", () => {
  it("does not let a late response replace newer data", async () => {
    const { fetcher, calls } = createFetcher();
    const { result } = renderHook(() => useResource(fetcher));
    act(() => result.current.reload());

    await act(async () => calls[1].resolve("new"));
    await act(async () => calls[0].resolve("old"));

    expect(calls[0].signal.aborted).toBe(true);
    expect(result.current.data).toBe("new");
  });

  it("keeps the previous data when a refresh fails", async () => {
    const { fetcher, calls } = createFetcher();
    const { result } = renderHook(() => useResource(fetcher));
    await act(async () => calls[0].resolve("first"));

    act(() => result.current.reload());
    await act(async () => calls[1].reject(new Error("Failed")));

    expect(result.current.data).toBe("first");
    expect(result.current.error.message).toBe("Failed");
    expect(result.current.loading).toBe(false);
  });
});
