"use client";

import { useSyncExternalStore } from "react";

const STORAGE_KEY = "infoloker:saved-jobs";
const CHANGE_EVENT = "infoloker:saved-jobs-change";

function readSavedSlugs(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

function subscribe(callback: () => void): () => void {
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(CHANGE_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(CHANGE_EVENT, handler);
  };
}

export function SaveJobButton({ slug, title }: { slug: string; title: string }) {
  const saved = useSyncExternalStore(
    subscribe,
    () => readSavedSlugs().includes(slug),
    () => false,
  );

  function toggle() {
    const current = readSavedSlugs();
    const next = current.includes(slug)
      ? current.filter((item) => item !== slug)
      : [...current, slug];
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(CHANGE_EVENT));
    } catch {
      // Ignore storage quota errors in private mode.
    }
  }

  return (
    <button
      aria-label={saved ? `Hapus ${title} dari tersimpan` : `Simpan ${title}`}
      aria-pressed={saved}
      className={`save-job-button${saved ? " is-saved" : ""}`}
      onClick={toggle}
      type="button"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path
          d="M6 3h12v18l-6-4-6 4V3Z"
          fill={saved ? "currentColor" : "none"}
        />
      </svg>
      {saved ? "Tersimpan" : "Simpan"}
    </button>
  );
}
