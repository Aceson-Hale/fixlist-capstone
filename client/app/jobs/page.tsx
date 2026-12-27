"use client";

import Link from "next/link";
import { useState } from "react";
import DeleteButton from "@/components/DeleteButton";
import LoadState from "@/components/LoadState";
import RequireLogin from "@/components/RequireLogin";
import { formatPrice, STATUS_LABELS, type Customer, type Job } from "@/lib/types";
import { useLoad } from "@/lib/useLoad";

function JobList() {
  const [customerId, setCustomerId] = useState("");
  const [status, setStatus] = useState("");
  const customers = useLoad<Customer[]>("/customers");
  const jobs = useLoad<Job[]>(`/jobs?${new URLSearchParams({ customerId, status })}`);
  const chosenCustomer = customers.data?.find((customer) => customer.id === customerId);
  const isFiltered = customerId !== "" || status !== "";

  function handleCustomerDeleted() {
    setCustomerId("");
    customers.retry(); // loads the customer list again
  }

  return (
    <>
      <p>
        <Link href="/jobs/new">+ Add a job</Link>
      </p>
      <div className="filters">
        <label>
          Customer
          <select value={customerId} onChange={(event) => setCustomerId(event.target.value)}>
            <option value="">All customers</option>
            {customers.data?.map((customer) => (
              <option key={customer.id} value={customer.id}>
                {customer.name} ({customer.phone})
              </option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">Any status</option>
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
      </div>
      {customers.error && <p className="error">Couldn&apos;t load the customer filter.</p>}

      {!jobs.data && <LoadState error={jobs.error} retry={jobs.retry} />}
      {jobs.data?.length === 0 && (
        <p>{isFiltered ? "No jobs match these filters." : "No jobs yet. Add your first one!"}</p>
      )}
      <ul className="cards">
        {jobs.data?.map((job) => (
          <li key={job.id}>
            <Link href={`/jobs/${job.id}`}>{job.title}</Link>
            <p>{job.customer?.name}</p>
            <p>
              {STATUS_LABELS[job.status]} · {formatPrice(job.price)}
            </p>
          </li>
        ))}
      </ul>
      {chosenCustomer && (
        <DeleteButton
          key={chosenCustomer.id} // starts fresh when another customer is picked
          label="Delete this customer"
          question={`Delete ${chosenCustomer.name}?`}
          path={`/customers/${chosenCustomer.id}`}
          onDeleted={handleCustomerDeleted}
        />
      )}
    </>
  );
}

export default function JobsPage() {
  return (
    <main>
      <h1>My jobs</h1>
      <RequireLogin>
        <JobList />
      </RequireLogin>
    </main>
  );
}
