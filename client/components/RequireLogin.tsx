"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useIsLoggedIn } from "@/lib/auth";

// Wrap a page in this to send logged-out visitors to /login. It only tidies up
// the screens: the server's requireAuth is what really protects the data.
export default function RequireLogin({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const isLoggedIn = useIsLoggedIn();

  useEffect(() => {
    if (isLoggedIn === false) router.replace("/login");
  }, [isLoggedIn, router]);

  return isLoggedIn ? children : <p>Loading…</p>;
}
