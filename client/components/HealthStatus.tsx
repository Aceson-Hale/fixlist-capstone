"use client";

import { useLoad } from "@/lib/useLoad";

type Health = { status: string; database: string };

// Shows whether the backend is awake and has reached the database
export default function HealthStatus() {
  const { data: health, error, retry } = useLoad<Health>("/api/health");

  return (
    <section>
      <h2>System check</h2>
      {!health && !error && <p role="status">Checking…</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {health && (
        <p role="status">
          Server: {health.status} · Database: {health.database}
        </p>
      )}
      <button type="button" onClick={retry}>
        Check again
      </button>
    </section>
  );
}
