"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { apiFetch } from "@/lib/api";
import type { Job } from "@/lib/types";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB, the same limit as the server

// Shows a job's photo, with a form to add or replace it
export default function JobPhoto({ job }: { job: Job }) {
  const [imageUrl, setImageUrl] = useState(job.imageUrl);
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");

  // There are two ways to pick a photo, so using one empties the other
  function handlePick(event: ChangeEvent<HTMLInputElement>) {
    const picked = event.target;
    for (const input of picked.form!.querySelectorAll("input")) {
      if (input !== picked) input.value = "";
    }
    setFile(picked.files?.[0] ?? null);
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setError("");
    if (!file) {
      setError("Please pick a photo first.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("That photo is too big. The limit is 5 MB.");
      return;
    }

    setIsUploading(true);
    try {
      const body = new FormData();
      body.append("image", file); // the name the server expects
      const updated = await apiFetch<Job>(`/jobs/${job.id}/image`, { method: "POST", body });
      setImageUrl(updated.imageUrl);
      form.reset();
      setFile(null);
    } catch (err) {
      setError((err as Error).message);
    }
    setIsUploading(false);
  }

  return (
    <section>
      <h2>Photo</h2>
      {imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- Cloudinary already hosts it
        <img className="photo" src={imageUrl} alt={`Photo for ${job.title}`} />
      ) : (
        <p>No photo yet.</p>
      )}
      <form className="form" onSubmit={handleSubmit}>
        <p>{imageUrl ? "Replace the photo" : "Add a photo"} (PNG, JPG or WEBP, up to 5 MB)</p>
        {/* "capture" opens the camera. Computers ignore it, so it's hidden there. */}
        <label className="phone-only">
          Take a photo
          <input type="file" accept="image/jpeg" capture="environment" onChange={handlePick} />
        </label>
        <label>
          Choose a photo you already have
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={handlePick} />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button type="submit" disabled={isUploading}>
          {isUploading ? "Uploading..." : "Upload photo"}
        </button>
      </form>
    </section>
  );
}
