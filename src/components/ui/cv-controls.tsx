"use client";

import { CV_MAX_BYTES } from "@/types/applicant";

export function CvFileInput({ disabled }: { disabled: boolean }) {
  return (
    <input
      accept="application/pdf,.pdf"
      disabled={disabled}
      id="cv-file"
      name="cv"
      required
      type="file"
      onChange={(event) => {
        const input = event.currentTarget;
        const tooLarge = (input.files?.[0]?.size ?? 0) > CV_MAX_BYTES;
        input.setCustomValidity(tooLarge ? "Ukuran file melebihi 5 MB." : "");
        input.reportValidity();
      }}
    />
  );
}

export function DeleteCvButton({ filename }: { filename: string }) {
  return (
    <button
      aria-label={`Hapus ${filename}`}
      className="cv-document__delete"
      type="submit"
      onClick={(event) => {
        if (!window.confirm(`Hapus ${filename}? Tindakan ini tidak bisa dibatalkan.`)) event.preventDefault();
      }}
    >
      Hapus
    </button>
  );
}
