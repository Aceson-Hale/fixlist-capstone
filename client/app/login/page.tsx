import Link from "next/link";
import AuthForm from "@/components/AuthForm";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const { notice } = await searchParams;

  return (
    <main>
      <h1>Log in</h1>
      {notice === "created" && <p role="status">Account created. You can log in now.</p>}
      {notice === "expired" && <p role="status">Your login has expired. Please log in again.</p>}
      <AuthForm mode="login" />
      <p>
        New here? <Link href="/signup">Sign up</Link>
      </p>
    </main>
  );
}
