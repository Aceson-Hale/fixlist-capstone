"use client";

import { useEffect, useState } from "react";
import { API_URL } from "@/lib/api";

type Health = { status: string; database: string };

export default function HomePage() {
  const [health, setHealth] = useState<Health | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    async function checkHealth() {
      try {
        const res = await fetch(`${API_URL}/health`);
        if (!res.ok) throw new Error("Health check failed");
        setHealth(await res.json());
      } catch {
        setFailed(true);
      }
    }
    checkHealth();
  }, []);

  return (
    <main>
      <h1>FixList</h1>
      {failed && <p className="error">Can&apos;t reach the server.</p>}
      {!failed && !health && <p>Checking the server. This can take a minute if it was asleep…</p>}
      {health && (
        <p>
          Server: {health.status}. Database: {health.database}.
        </p>
      )}
    </main>
  );
}
