import { useCallback, useEffect, useState } from "react";

// Loads data with fetcher(signal). The fetcher must be a stable function, for example one from api/.
export function useResource(fetcher) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [reloadCount, setReloadCount] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    fetcher(signal)
      .then((result) => {
        if (signal.aborted) return; // a newer request has replaced this one
        setData(result);
        setError(null);
        setLoading(false);
      })
      .catch((err) => {
        if (signal.aborted) return;
        setError(err); // previous data stays visible
        setLoading(false);
      });

    return () => controller.abort(); // runs before the next load and on unmount
  }, [fetcher, reloadCount]);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadCount((count) => count + 1); // the changed dependency runs the effect again
  }, []);

  return { data, error, loading, reload };
}
