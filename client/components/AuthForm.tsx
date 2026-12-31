"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api";
import { saveLogin } from "@/lib/auth";

type LoginResult = { token: string; user: { role: string } };

// The login and signup forms are the same, except signup also asks for a name.
export default function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const isSignup = mode === "signup";

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsSending(true);
    setError("");
    try {
      if (isSignup) {
        await apiFetch("/signup", { method: "POST", body: { name, email, password } });
        router.push("/login?notice=created");
      } else {
        const { token, user } = await apiFetch<LoginResult>("/login", {
          method: "POST",
          body: { email, password },
        });
        saveLogin(token, user.role);
        router.push("/dashboard");
      }
    } catch (err) {
      setError((err as Error).message);
      setIsSending(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      {isSignup && (
        <label>
          Name
          <input
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            required
          />
        </label>
      )}
      <label>
        Email
        <input
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </label>
      <label>
        Password{isSignup && " (at least 8 characters)"}
        <input
          type="password"
          autoComplete={isSignup ? "new-password" : "current-password"}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          minLength={isSignup ? 8 : undefined}
          required
        />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={isSending}>
        {isSending ? "Please wait…" : isSignup ? "Sign up" : "Log in"}
      </button>
    </form>
  );
}
