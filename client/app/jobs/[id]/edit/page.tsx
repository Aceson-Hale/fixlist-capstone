"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import JobForm from "@/components/JobForm";
import LoadState from "@/components/LoadState";
import RequireLogin from "@/components/RequireLogin";
import type { Customer, Job } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";

function EditJob() {
  const { id } = useParams<{ id: string }>();
  const job = useLoad<Job>(`/jobs/${id}`);
  const customers = useLoad<Customer[]>("/customers");

  if (!job.data) return <LoadState error={job.error} retry={job.retry} />;
  if (!customers.data) return <LoadState error={customers.error} retry={customers.retry} />;
  return (
    <>
      <Link href={`/jobs/${id}`}>Back to this job</Link>
      <JobForm job={job.data} customers={customers.data} />
    </>
  );
}

export default function EditJobPage() {
  return (
    <main>
      <h1>Edit job</h1>
      <RequireLogin>
        <EditJob />
      </RequireLogin>
    </main>
  );
}
