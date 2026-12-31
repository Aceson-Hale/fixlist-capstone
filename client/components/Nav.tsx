"use client";

import Link from "next/link";
import { logOut, useIsAdmin, useIsLoggedIn } from "@/lib/auth";

export default function Nav() {
  const isLoggedIn = useIsLoggedIn();
  const isAdmin = useIsAdmin();

  return (
    <nav className="nav" aria-label="Main">
      <Link href="/" className="brand">
        FixList
      </Link>
      {isLoggedIn === true && (
        <>
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/jobs">My jobs</Link>
          <Link href="/customers">Customers</Link>
          {isAdmin && <Link href="/admin">All jobs</Link>}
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
