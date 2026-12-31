"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useIsLoggedIn } from "@/lib/auth";

// The home page only sends people to the right place.
export default function HomePage() {
  const router = useRouter();
  const isLoggedIn = useIsLoggedIn();

  useEffect(() => {
    if (isLoggedIn !== null) router.replace(isLoggedIn ? "/dashboard" : "/login");
  }, [isLoggedIn, router]);

  return (
    <main>
      <p>Loading…</p>
    </main>
  );
}
