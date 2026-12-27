"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import DeleteButton from "@/components/DeleteButton";
import JobPhoto from "@/components/JobPhoto";
import LoadState from "@/components/LoadState";
import RequireLogin from "@/components/RequireLogin";
import { formatPrice, STATUS_LABELS, type Job } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";

function JobDetails() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const { data: job, error, retry } = useLoad<Job>(`/jobs/${id}`);
  if (!job) return <LoadState error={error} retry={retry} />;

  return (
    <>
      <h1>{job.title}</h1>
      <dl>
        <dt>Status</dt>
        <dd>{STATUS_LABELS[job.status]}</dd>
        <dt>Price</dt>
        <dd>{formatPrice(job.price)}</dd>
        <dt>Address</dt>
        <dd>{job.address}</dd>
        <dt>Customer</dt>
        <dd>
          {job.customer?.name}, {job.customer?.phone}
        </dd>
      </dl>
      <div className="buttons">
        <Link href={`/jobs/${job.id}/edit`} className="button">
          Edit
        </Link>
        <DeleteButton
          label="Delete"
          question="Delete this job?"
          path={`/jobs/${job.id}`}
          onDeleted={() => router.push("/jobs")}
        />
      </div>
      <JobPhoto job={job} />
    </>
  );
}

export default function JobPage() {
  return (
    <main>
      <Link href="/jobs">Back to my jobs</Link>
      <RequireLogin>
        <JobDetails />
      </RequireLogin>
    </main>
  );
}
