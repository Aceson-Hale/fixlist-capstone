"use client";

import Link from "next/link";
import LoadState from "@/components/LoadState";
import RequireLogin from "@/components/RequireLogin";
import type { Customer } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";

function CustomerList() {
  const { data: customers, error, retry } = useLoad<Customer[]>("/customers");
  if (!customers) return <LoadState error={error} retry={retry} />;
  if (customers.length === 0) {
    return <p>No customers yet. You can add one while adding a job.</p>;
  }

  return (
    <ul className="cards">
      {customers.map((customer) => (
        <li key={customer.id}>
          <strong>{customer.name}</strong>
          <p>{customer.phone}</p>
          <Link href={`/customers/${customer.id}/edit`}>Edit</Link>
        </li>
      ))}
    </ul>
  );
}

export default function CustomersPage() {
  return (
    <main>
      <h1>My customers</h1>
      <RequireLogin>
        <CustomerList />
      </RequireLogin>
    </main>
  );
}
