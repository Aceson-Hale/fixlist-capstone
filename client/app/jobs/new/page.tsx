"use client";

import Link from "next/link";
import JobForm from "@/components/JobForm";
import LoadState from "@/components/LoadState";
import RequireLogin from "@/components/RequireLogin";
import type { Customer } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";

function NewJob() {
  const customers = useLoad<Customer[]>("/customers");
  if (!customers.data) return <LoadState error={customers.error} retry={customers.retry} />;
  return <JobForm customers={customers.data} />;
}

export default function NewJobPage() {
  return (
    <main>
      <Link href="/jobs">Back to my jobs</Link>
      <h1>Add a job</h1>
      <RequireLogin>
        <NewJob />
      </RequireLogin>
    </main>
  );
}
