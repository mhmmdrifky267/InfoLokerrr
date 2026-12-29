import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/layout/admin-nav";
import { SiteHeader } from "@/components/layout/site-header";
import {
  JOB_REPORT_REASON_LABELS,
  JOB_REPORT_STATUS_LABELS,
  type JobReportReason,
} from "@/lib/security/report-validator";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolveJobReport } from "./actions";

export const metadata: Metadata = { title: "Laporan lowongan" };

type SearchParams = Promise<{ error?: string; resolved?: string }>;

const errors: Record<string, string> = {
  "invalid-report": "Laporan tidak valid.",
  "invalid-status": "Status tindak lanjut laporan tidak dikenal.",
  "missing-note": "Tambahkan catatan penyelesaian saat menutup atau menindak laporan.",
  "not-found": "Laporan tidak ditemukan.",
  "resolve-failed": "Tindak lanjut laporan gagal diproses.",
  "audit-failed": "Keputusan laporan tersimpan, tetapi pencatatan audit gagal.",
};

export default async function AdminJobReportsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const query = await searchParams;
  const supabase = await createSupabaseServerClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const adminUserId = claimsData?.claims?.sub;

  if (claimsError || typeof adminUserId !== "string") {
    redirect("/masuk");
  }

  const { data: admin, error: adminError } = await supabase
    .from("app_admins")
    .select("user_id")
    .eq("user_id", adminUserId)
    .maybeSingle();

  if (adminError) {
    throw new Error("Status administrator gagal dimuat.");
  }
  if (!admin) {
    redirect("/");
  }

  const { data: reports, error: reportsError } = await supabase
    .from("job_reports")
    .select("id, job_id, employer_job_id, job_slug, job_title, company_name, reason, details, status, resolution_note, created_at, resolved_at")
    .order("created_at", { ascending: false });

  if (reportsError?.code === "42P01" || reportsError?.code === "PGRST205") {
    return (
      <>
        <SiteHeader variant="applicant" />
        <main className="admin-verification-page">
          <div className="shell company-shell">
            <AdminNav active="laporan" />
            <p className="auth-message auth-message--error" role="alert">
              Migrasi laporan lowongan belum diterapkan di Supabase.
            </p>
          </div>
        </main>
      </>
    );
  }
  if (reportsError) {
    throw new Error("Daftar laporan lowongan gagal dimuat.");
  }

  const reportRows = reports ?? [];
  const activeReports = reportRows.filter(
    (item) => item.status === "OPEN" || item.status === "INVESTIGATING",
  );
  const closedReports = reportRows.filter(
    (item) => item.status === "RESOLVED_VALID" || item.status === "DISMISSED",
  );

  return (
    <>
      <SiteHeader variant="applicant" />
      <main className="admin-verification-page">
        <div className="shell company-shell">
          <AdminNav active="laporan" />
          <header className="company-heading">
            <div>
              <p className="eyebrow eyebrow--plain">Administrator</p>
              <h1>Laporan lowongan</h1>
              <p>Tinjau laporan penipuan, pungutan biaya, atau penyalahgunaan data pelamar.</p>
            </div>
            <span className="company-tier">{activeReports.length} aktif</span>
          </header>

          {query.error && (
            <p className="auth-message auth-message--error" role="alert">
              {errors[query.error] ?? "Tindak lanjut laporan gagal."}
            </p>
          )}
          {query.resolved === "1" && (
            <p className="auth-message auth-message--success" role="status">
              Status laporan lowongan berhasil diperbarui.
            </p>
          )}

          <section className="moderation-list">
            <header>
              <h2>Antrean laporan aktif</h2>
              <span>{activeReports.length} laporan</span>
            </header>
            {activeReports.length === 0 ? (
              <div className="verification-empty">
                <span aria-hidden="true">OK</span>
                <h3>Tidak ada laporan terbuka</h3>
                <p>Semua laporan lowongan sudah ditindaklanjuti.</p>
              </div>
            ) : (
              activeReports.map((report) => (
                <article className="moderation-document" key={report.id}>
                  <div className="moderation-document__meta">
                    <span>
                      {JOB_REPORT_REASON_LABELS[report.reason as JobReportReason] ?? report.reason}
                      {" · "}
                      {JOB_REPORT_STATUS_LABELS[report.status] ?? report.status}
                    </span>
                    <h3>{report.job_title}</h3>
                    <p>
                      {report.company_name} ·{" "}
                      <Link href={`/loker/${report.job_slug}`}>Lihat lowongan →</Link>
                    </p>
                    <p className="moderation-job-description">{report.details}</p>
                    <small>
                      Dilaporkan{" "}
                      {new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" }).format(new Date(report.created_at))}
                    </small>
                  </div>
                  <form action={resolveJobReport} className="moderation-review">
                    <input name="reportId" type="hidden" value={report.id} />
                    <label>
                      <span>Catatan penanganan <small>(wajib saat menutup)</small></span>
                      <textarea
                        defaultValue={report.resolution_note ?? ""}
                        maxLength={1000}
                        name="note"
                        placeholder="Ringkasan pemeriksaan dan alasan keputusan"
                        rows={3}
                      />
                    </label>
                    {report.employer_job_id && (
                      <label className="report-flag-check">
                        <input name="flagJob" type="checkbox" value="1" />
                        <span>Tandai lowongan ini sebagai FLAGGED</span>
                      </label>
                    )}
                    <div>
                      <button name="nextStatus" value="INVESTIGATING" className="button button--outline" type="submit">
                        Telusuri
                      </button>
                      <button name="nextStatus" value="RESOLVED_VALID" className="button button--accent" type="submit">
                        Tindak Valid
                      </button>
                      <button name="nextStatus" value="DISMISSED" className="button button--outline" type="submit">
                        Tolak Laporan
                      </button>
                    </div>
                  </form>
                </article>
              ))
            )}
          </section>

          {closedReports.length > 0 && (
            <section className="moderation-history">
              <h2>Riwayat laporan selesai</h2>
              {closedReports.slice(0, 12).map((report) => (
                <article key={report.id}>
                  <span>{JOB_REPORT_REASON_LABELS[report.reason as JobReportReason] ?? report.reason}</span>
                  <strong>{report.job_title} — {report.company_name}</strong>
                  <b className={`verification-status verification-status--${report.status === "RESOLVED_VALID" ? "rejected" : "approved"}`}>
                    {JOB_REPORT_STATUS_LABELS[report.status] ?? report.status}
                  </b>
                  {report.resolution_note && <p>{report.resolution_note}</p>}
                </article>
              ))}
            </section>
          )}
        </div>
      </main>
    </>
  );
}
