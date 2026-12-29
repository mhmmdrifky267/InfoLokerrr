import { sanitizePlainText } from "./html-sanitizer.ts";

export const JOB_REPORT_REASONS = [
  "SCAM_FEE",
  "FAKE_COMPANY",
  "MISLEADING_SALARY",
  "DISCRIMINATORY",
  "DATA_HARVESTING",
  "OTHER",
] as const;

export type JobReportReason = (typeof JOB_REPORT_REASONS)[number];

export const JOB_REPORT_REASON_LABELS: Record<JobReportReason, string> = {
  SCAM_FEE: "Meminta biaya rekrutmen / akomodasi",
  FAKE_COMPANY: "Identitas perusahaan palsu / mencurigakan",
  MISLEADING_SALARY: "Informasi gaji atau syarat menyesatkan",
  DISCRIMINATORY: "Persyaratan diskriminatif",
  DATA_HARVESTING: "Meminta KTP/KK/data perbankan di awal",
  OTHER: "Pelanggaran keamanan lainnya",
};

export const JOB_REPORT_STATUS_LABELS: Record<string, string> = {
  OPEN: "Menunggu tinjauan",
  INVESTIGATING: "Sedang ditelusuri",
  RESOLVED_VALID: "Terbukti / ditindak",
  DISMISSED: "Tidak terbukti",
};

export type JobReportValidation =
  | { ok: true; reason: JobReportReason; details: string }
  | { ok: false; error: "invalid-reason" | "invalid-details" };

export function validateJobReportInput(input: {
  reason: string;
  details: string;
}): JobReportValidation {
  if (!JOB_REPORT_REASONS.includes(input.reason as JobReportReason)) {
    return { ok: false, error: "invalid-reason" };
  }

  const cleanDetails = sanitizePlainText(input.details, 1000);
  if (cleanDetails.length < 10 || cleanDetails.length > 1000) {
    return { ok: false, error: "invalid-details" };
  }

  return {
    ok: true,
    reason: input.reason as JobReportReason,
    details: cleanDetails,
  };
}
