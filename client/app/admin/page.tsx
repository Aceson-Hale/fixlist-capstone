"use client";

import LoadState from "@/components/LoadState";
import RequireLogin from "@/components/RequireLogin";
import { formatPrice, STATUS_LABELS, type Job } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";

type AdminJob = Job & { worker: string | null };

// View only, so these jobs have no links or buttons. The server decides who may
// see them: anyone who isn't an admin gets its error message here instead.
function AllJobs() {
  const { data: jobs, error, retry } = useLoad<AdminJob[]>("/admin/jobs");
  if (!jobs) return <LoadState error={error} retry={retry} />;
  if (jobs.length === 0) return <p>Nobody has added a job yet.</p>;

  return (
    <ul className="cards">
      {jobs.map((job) => (
        <li key={job.id}>
          <strong>{job.title}</strong>
          <p>Worker: {job.worker ?? "Unknown"}</p>
          <p>Customer: {job.customer?.name}</p>
          <p>{job.address}</p>
          <p>
            {STATUS_LABELS[job.status]} · {formatPrice(job.price)}
          </p>
        </li>
      ))}
    </ul>
  );
}

export default function AdminPage() {
  return (
    <main>
      <h1>Everyone&apos;s jobs</h1>
      <RequireLogin>
        <AllJobs />
      </RequireLogin>
    </main>
  );
}
