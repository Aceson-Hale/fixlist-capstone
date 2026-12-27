"use client";

import { useState } from "react";
import { apiFetch } from "@/lib/api";

type Props = {
  label: string;
  question: string;
  path: string; // what to delete, like /jobs/123
  onDeleted: () => void;
};

// A delete button that always asks first
export default function DeleteButton({ label, question, path, onDeleted }: Props) {
  const [isAsking, setIsAsking] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");

  async function handleDelete() {
    setIsDeleting(true);
    setError("");
    try {
      await apiFetch(path, { method: "DELETE" });
      onDeleted();
    } catch (err) {
      setError((err as Error).message);
      setIsDeleting(false);
    }
  }

  function handleKeep() {
    setIsAsking(false);
    setError("");
  }

  if (!isAsking) {
    return (
      <button type="button" className="danger" onClick={() => setIsAsking(true)}>
        {label}
      </button>
    );
  }
  return (
    <div>
      <p>{question} This can&apos;t be undone.</p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="buttons">
        <button type="button" className="danger" onClick={handleDelete} disabled={isDeleting}>
          {isDeleting ? "Deleting…" : "Yes, delete"}
        </button>
        <button type="button" onClick={handleKeep} disabled={isDeleting}>
          Keep
        </button>
      </div>
    </div>
  );
}
