"use client";

import Link from "next/link";
import { logOut, useIsLoggedIn } from "@/lib/auth";

export default function Nav() {
  const isLoggedIn = useIsLoggedIn();

  return (
    <nav className="nav" aria-label="Main">
      <Link href="/" className="brand">
        FixList
      </Link>
      {isLoggedIn === true && (
        <>
          <Link href="/jobs">My jobs</Link>
          <button type="button" onClick={() => logOut()}>
            Log out
          </button>
        </>
      )}
      {isLoggedIn === false && (
        <>
          <Link href="/login">Log in</Link>
          <Link href="/signup">Sign up</Link>
        </>
      )}
    </nav>
  );
}
