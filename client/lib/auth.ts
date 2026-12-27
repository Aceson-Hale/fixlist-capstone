import { useSyncExternalStore } from "react";

// The login token is kept in the browser, so it survives a page refresh.
const TOKEN_KEY = "fixlist-token";
// Only used to show or hide the admin link. The server checks the real role.
const ROLE_KEY = "fixlist-role";
const CHANGE_EVENT = "fixlist-token-change";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveLogin(token: string, role: string) {
  localStorage.setItem(ROLE_KEY, role);
  localStorage.setItem(TOKEN_KEY, token);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

// Forgets the token, then loads the login page fresh so nothing from the
// last person stays on screen.
export function logOut(notice?: "expired") {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(ROLE_KEY);
  window.location.assign(notice ? `/login?notice=${notice}` : "/login");
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onChange); // logged in or out in another tab
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

// true or false, or null for the moment before the browser has checked
export function useIsLoggedIn(): boolean | null {
  return useSyncExternalStore<boolean | null>(subscribe, () => getToken() !== null, () => null);
}

export function useIsAdmin(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(ROLE_KEY) === "admin",
    () => false,
  );
}
