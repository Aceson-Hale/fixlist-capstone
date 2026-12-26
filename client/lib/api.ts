// The Express backend's address, without a slash at the end.
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4001").replace(/\/+$/, "");
