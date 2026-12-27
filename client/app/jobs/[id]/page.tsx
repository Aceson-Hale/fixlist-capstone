"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import JobPhoto from "@/components/JobPhoto";
import LoadState from "@/components/LoadState";
import RequireLogin from "@/components/RequireLogin";
import { apiFetch } from "@/lib/api";
import { formatPrice, STATUS_LABELS, type Job } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";

function DeleteJob({ id }: { id: string }) {
  const router = useRouter();
  const [isAsking, setIsAsking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    setIsDeleting(true);
    setError("");
    try {
      await apiFetch(`/jobs/${id}`, { method: "DELETE" });
      router.push("/jobs");
    } catch (err) {
      setError((err as Error).message);
      setIsDeleting(false);
    }
  }

  if (!isAsking) {
    return (
      <button type="button" className="danger" onClick={() => setIsAsking(true)}>
        Delete
      </button>
    );
  }
  return (
    <div>
      <p>Delete this job? This can&apos;t be undone.</p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="buttons">
        <button type="button" className="danger" onClick={handleDelete} disabled={isDeleting}>
          {isDeleting ? "Deleting…" : "Yes, delete it"}
        </button>
        <button type="button" onClick={() => setIsAsking(false)} disabled={isDeleting}>
          Keep it
        </button>
      </div>
    </div>
  );
}

function JobDetails() {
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
        <DeleteJob id={job.id} />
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
