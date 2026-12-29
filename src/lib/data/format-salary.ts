import type { CatalogJob } from "@/lib/data/jobs-catalog";

export function formatSalary(job: CatalogJob) {
  const format = (amount: number) => `Rp ${(amount / 1000000).toLocaleString("id-ID", {
    maximumFractionDigits: 1,
  })} jt`;

  if (job.salaryMin && job.salaryMax) {
    if (job.salaryMin < 1000000) {
      return `Rp ${job.salaryMin.toLocaleString("id-ID")} - Rp ${job.salaryMax.toLocaleString("id-ID")}`;
    }
    return `${format(job.salaryMin)} - ${format(job.salaryMax)}`;
  }
  if (job.salaryMin) return `Mulai ${format(job.salaryMin)}`;
  if (job.salaryMax) return `Hingga ${format(job.salaryMax)}`;
  return "Gaji dapat dinegosiasikan";
}
