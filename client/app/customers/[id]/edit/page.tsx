import Link from "next/link";
import CustomerForm from "@/components/CustomerForm";
import RequireLogin from "@/components/RequireLogin";

export default function EditCustomerPage() {
  return (
    <main>
      <Link href="/customers">Back to my customers</Link>
      <h1>Edit customer</h1>
      <RequireLogin>
        <CustomerForm />
      </RequireLogin>
    </main>
  );
}
