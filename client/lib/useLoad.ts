import { useEffect, useState } from "react";
import { apiFetch } from "./api";

type Result<T> = { key: string; data?: T; error?: string };

// Loads something from the backend when a page opens, or when the path changes.
export function useLoad<T>(path: string) {
  const [tries, setTries] = useState(0);
  const [result, setResult] = useState<Result<T> | null>(null);
  const key = `${path} ${tries}`;

  useEffect(() => {
    let ignore = false; // true once a newer request has replaced this one
    apiFetch<T>(path).then(
      (data) => !ignore && setResult({ key, data }),
      (err: Error) => !ignore && setResult({ key, error: err.message }),
    );
    return () => {
      ignore = true;
    };
  }, [path, key]);

  // An answer to an older request doesn't count
  const current = result?.key === key ? result : null;
  return {
    data: current?.data,
    error: current?.error,
    retry: () => setTries((count) => count + 1),
  };
}
