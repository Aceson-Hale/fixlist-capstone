"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api";
import { STATUS_LABELS, type Customer, type Job } from "@/lib/types";

const NEW_CUSTOMER = "new";

// Used to add a job, and to edit one when "job" is given
export default function JobForm({ job, customers }: { job?: Job; customers: Customer[] }) {
  const router = useRouter();
  const [customerList, setCustomerList] = useState(customers);
  const [customerId, setCustomerId] = useState(
    job?.customer?.id ?? (customers.length === 0 ? NEW_CUSTOMER : ""),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const price = form.get("price");
    setIsSaving(true);
    setError("");
    try {
      let chosenId = customerId;
      if (customerId === NEW_CUSTOMER) {
        const customer = await apiFetch<Customer>("/customers", {
          method: "POST",
          body: { name: form.get("customerName"), phone: form.get("customerPhone") },
        });
        // Choose the new customer now, so trying again doesn't add them twice
        setCustomerList((list) => [...list, customer]);
        setCustomerId(customer.id);
        chosenId = customer.id;
      }
      const saved = await apiFetch<Job>(job ? `/jobs/${job.id}` : "/jobs", {
        method: job ? "PUT" : "POST",
        body: {
          title: form.get("title"),
          address: form.get("address"),
          customerId: chosenId,
          status: form.get("status"),
          price: price ? Number(price) : null,
        },
      });
      router.push(`/jobs/${saved.id}`);
    } catch (err) {
      setError((err as Error).message);
      setIsSaving(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <label>
        What needs doing?
        <input name="title" defaultValue={job?.title} maxLength={120} required />
      </label>
      <label>
        Address
        <input name="address" defaultValue={job?.address} maxLength={200} required />
      </label>
      <label>
        Customer
        <select
          value={customerId}
          onChange={(event) => setCustomerId(event.target.value)}
          required
        >
          <option value="">Choose a customer</option>
          {customerList.map((customer) => (
            <option key={customer.id} value={customer.id}>
              {customer.name} ({customer.phone})
            </option>
          ))}
          <option value={NEW_CUSTOMER}>+ Add a new customer</option>
        </select>
      </label>
      {customerId === NEW_CUSTOMER && (
        <>
          <label>
            New customer&apos;s name
            <input name="customerName" maxLength={100} required />
          </label>
          <label>
            New customer&apos;s phone (at least 10 digits)
            <input name="customerPhone" type="tel" maxLength={30} required />
          </label>
        </>
      )}
      <label>
        Status
        <select name="status" defaultValue={job?.status ?? "quoted"}>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label>
        Price in dollars (optional)
        <input
          name="price"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          defaultValue={job?.price ?? ""}
        />
      </label>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" disabled={isSaving}>
        {isSaving ? "Saving…" : "Save job"}
      </button>
    </form>
  );
}
