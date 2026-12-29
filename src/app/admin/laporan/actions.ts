"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { recordSupabaseAudit } from "@/lib/security/supabase-audit-sink";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const PAGE = "/admin/laporan";
const ALLOWED_STATUSES = new Set(["INVESTIGATING", "RESOLVED_VALID", "DISMISSED"]);

function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

async function requireAdmin() {
  const supabase = await createSupabaseServerClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const adminUserId = claimsData?.claims?.sub;

  if (claimsError || typeof adminUserId !== "string") {
    redirect("/masuk");
  }

  const { data: admin, error } = await supabase
    .from("app_admins")
    .select("user_id")
    .eq("user_id", adminUserId)
    .maybeSingle();

  if (error) {
    throw new Error("Status administrator gagal dimuat.");
  }
  if (!admin) {
    redirect("/");
  }

  return { supabase, adminUserId };
}

export async function resolveJobReport(formData: FormData): Promise<void> {
  const { supabase, adminUserId } = await requireAdmin();
  const reportId = text(formData, "reportId");
  const nextStatus = text(formData, "nextStatus");
  const note = text(formData, "note").slice(0, 1000);
  const flagJob = formData.get("flagJob") === "1";

  if (!/^[0-9a-f-]{36}$/i.test(reportId)) {
    redirect(`${PAGE}?error=invalid-report`);
  }
  if (!ALLOWED_STATUSES.has(nextStatus)) {
    redirect(`${PAGE}?error=invalid-status`);
  }
  if ((nextStatus === "RESOLVED_VALID" || nextStatus === "DISMISSED") && !note) {
    redirect(`${PAGE}?error=missing-note`);
  }

  const { error } = await supabase.rpc("resolve_job_report", {
    report_id: reportId,
    next_status: nextStatus,
    note: note || null,
    flag_job: flagJob && nextStatus === "RESOLVED_VALID",
  });

  if (error) {
    if (error.code === "P0002") {
      redirect(`${PAGE}?error=not-found`);
    }
    if (error.code === "22023") {
      redirect(`${PAGE}?error=missing-note`);
    }
    redirect(`${PAGE}?error=resolve-failed`);
  }

  const requestHeaders = await headers();
  try {
    await recordSupabaseAudit(supabase, {
      actorUserId: adminUserId,
      action: "RESOLVE_REPORT",
      targetType: "job_report",
      targetId: reportId,
      ip: requestHeaders.get("x-real-ip") ?? "unknown",
      userAgent: requestHeaders.get("user-agent") ?? "",
    });
  } catch {
    redirect(`${PAGE}?error=audit-failed`);
  }

  redirect(`${PAGE}?resolved=1`);
}
