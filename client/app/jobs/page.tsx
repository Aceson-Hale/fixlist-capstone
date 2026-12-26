import RequireLogin from "@/components/RequireLogin";

export default function JobsPage() {
  return (
    <main>
      <h1>My jobs</h1>
      <RequireLogin>
        <p>You&apos;re logged in. Your jobs will go here.</p>
      </RequireLogin>
    </main>
  );
}
