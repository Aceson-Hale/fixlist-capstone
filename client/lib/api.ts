import { getToken, logOut } from "./auth";

// The Express backend's address, without a slash at the end.
const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4001").replace(/\/+$/, "");

// Every request to the backend goes through here. It attaches the login token,
// and turns any failure into an Error with a message we can show.
export async function apiFetch<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const headers = new Headers();
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  // For a file (FormData), the browser sets the Content-Type itself
  const isFile = options.body instanceof FormData;
  if (options.body !== undefined && !isFile) headers.set("Content-Type", "application/json");

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: options.method,
      headers,
      body: isFile ? (options.body as FormData) : JSON.stringify(options.body),
    });
  } catch {
    throw new Error("Can't reach the server. Please try again in a minute.");
  }

  // On /login a 401 means a wrong password. Anywhere else the token is
  // missing or too old, so go back to the login page.
  if (res.status === 401 && path !== "/login") {
    logOut("expired");
    throw new Error("Please log in again.");
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.error ?? "Something went wrong. Please try again.");
  return data as T;
}
