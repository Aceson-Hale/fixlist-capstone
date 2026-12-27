"use client";

import { useState, type FormEvent } from "react";
import { apiFetch } from "@/lib/api";
import type { Job } from "@/lib/types";

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB, the same limit as the server

// Shows a job's photo, with a form to add or replace it
export default function JobPhoto({ job }: { job: Job }) {
  const [imageUrl, setImageUrl] = useState(job.imageUrl);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = new FormData(form); // holds the file, in a field named "image"
    setError("");
    if ((body.get("image") as File).size > MAX_FILE_SIZE) {
      setError("That photo is too big. The limit is 5 MB.");
      return;
    }

    setIsUploading(true);
    try {
      const updated = await apiFetch<Job>(`/jobs/${job.id}/image`, { method: "POST", body });
      setImageUrl(updated.imageUrl);
      form.reset();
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
        <label>
          {imageUrl ? "Choose a new photo" : "Choose a photo"} (PNG, JPG or WEBP, up to 5 MB)
          <input name="image" type="file" accept="image/png,image/jpeg,image/webp" required />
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
