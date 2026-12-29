"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { findCatalogJobBySlug } from "@/lib/data/jobs-catalog";
import { validateJobReportInput } from "@/lib/security/report-validator";
import { recordSupabaseAudit } from "@/lib/security/supabase-audit-sink";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

export async function reportSuspiciousJob(formData: FormData): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const reporterUserId = claimsData?.claims?.sub;

  const jobSlug = text(formData, "jobSlug");
  if (claimsError || typeof reporterUserId !== "string") {
    redirect("/masuk");
  }

  const job = await findCatalogJobBySlug(jobSlug);
  if (!job) {
    redirect("/loker");
  }

  const validation = validateJobReportInput({
    reason: text(formData, "reason"),
    details: text(formData, "details"),
  });

  if (!validation.ok) {
    redirect(`/loker/${job.slug}?report_error=${validation.error}`);
  }

  const reportId = randomUUID();
  const { error: insertError } = await supabase.from("job_reports").insert({
    id: reportId,
    reporter_user_id: reporterUserId,
    job_id: job.id,
    employer_job_id: job.employerJobId ?? null,
    job_slug: job.slug,
    job_title: job.title,
    company_name: job.companyName,
    reason: validation.reason,
    details: validation.details,
    status: "OPEN",
  });

  if (insertError) {
    if (insertError.code === "23505") {
      redirect(`/loker/${job.slug}?report_error=duplicate`);
    }
    if (insertError.code === "42P01" || insertError.code === "PGRST205") {
      redirect(`/loker/${job.slug}?report_error=migration-required`);
    }
    redirect(`/loker/${job.slug}?report_error=submit-failed`);
  }

  const requestHeaders = await headers();
  try {
    await recordSupabaseAudit(supabase, {
      actorUserId: reporterUserId,
      action: "FLAG_JOB",
      targetType: "job_report",
      targetId: reportId,
      ip: requestHeaders.get("x-real-ip") ?? "unknown",
      userAgent: requestHeaders.get("user-agent") ?? "",
    });
  } catch {
    redirect(`/loker/${job.slug}?report_error=audit-failed`);
  }

  redirect(`/loker/${job.slug}?reported=1`);
}
