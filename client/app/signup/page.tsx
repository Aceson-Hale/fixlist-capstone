import Link from "next/link";
import AuthForm from "@/components/AuthForm";

export default function SignupPage() {
  return (
    <main>
      <h1>Sign up</h1>
      <p>FixList keeps track of every handyman job, from quote to done.</p>
      <AuthForm mode="signup" />
      <p>
        Already have an account? <Link href="/login">Log in</Link>
      </p>
    </main>
  );
}
