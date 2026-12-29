import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminNav } from "@/components/layout/admin-nav";
import { SiteHeader } from "@/components/layout/site-header";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard audit keamanan" };

type SearchParams = Promise<{ action?: string; target?: string }>;

const ACTION_OPTIONS = [
  "VIEW_CV",
  "DOWNLOAD_CV",
  "UPLOAD_CV",
  "DELETE_CV",
  "APPLY_JOB",
  "UPDATE_APPLICATION_STATUS",
  "UPLOAD_COMPANY_DOCUMENT",
  "DELETE_COMPANY_DOCUMENT",
  "VERIFY_COMPANY",
  "CREATE_JOB",
  "UPDATE_JOB",
  "PUBLISH_JOB",
  "CLOSE_JOB",
  "MODERATE_JOB",
  "FLAG_JOB",
  "RESOLVE_REPORT",
] as const;

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const query = await searchParams;
  const actionFilter = (query.action ?? "").trim();
  const targetFilter = (query.target ?? "").trim();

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

  let logsQuery = supabase
    .from("audit_logs")
    .select("id, actor_user_id, action, target_type, target_id, ip_hash, user_agent, created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  if (actionFilter) {
    logsQuery = logsQuery.eq("action", actionFilter);
  }
  if (targetFilter) {
    logsQuery = logsQuery.eq("target_type", targetFilter);
  }

  const { data: logs, error: logsError } = await logsQuery;
  const migrationMissing =
    logsError?.code === "42P01" || logsError?.code === "PGRST205";

  if (logsError && !migrationMissing) {
    throw new Error("Log audit gagal dimuat.");
  }

  const rows = logs ?? [];
  const cvAccessCount = rows.filter(
    (row) => row.action === "VIEW_CV" || row.action === "DOWNLOAD_CV",
  ).length;
  const moderationCount = rows.filter(
    (row) => row.action === "VERIFY_COMPANY" || row.action === "MODERATE_JOB",
  ).length;
  const reportCount = rows.filter(
    (row) => row.action === "FLAG_JOB" || row.action === "RESOLVE_REPORT",
  ).length;

  return (
    <>
      <SiteHeader variant="applicant" />
      <main className="admin-verification-page">
        <div className="shell company-shell">
          <AdminNav active="audit" />
          <header className="company-heading">
            <div>
              <p className="eyebrow eyebrow--plain">Administrator</p>
              <h1>Dashboard audit</h1>
              <p>Jejak akses CV, moderasi perusahaan/lowongan, dan pelaporan dengan IP ter-hash.</p>
            </div>
            <span className="company-tier">{rows.length} peristiwa</span>
          </header>

          <section className="audit-summary-grid" aria-label="Ringkasan audit">
            <article>
              <span>Total log termuat</span>
              <strong className="num">{rows.length}</strong>
            </article>
            <article>
              <span>Akses & unduh CV</span>
              <strong className="num">{cvAccessCount}</strong>
            </article>
            <article>
              <span>Moderasi & verifikasi</span>
              <strong className="num">{moderationCount}</strong>
            </article>
            <article>
              <span>Laporan keamanan</span>
              <strong className="num">{reportCount}</strong>
            </article>
          </section>

          <form action="/admin/audit" className="audit-filter-bar" method="get">
            <label>
              <span>Filter aksi</span>
              <select defaultValue={actionFilter} name="action">
                <option value="">Semua aksi</option>
                {ACTION_OPTIONS.map((action) => (
                  <option key={action} value={action}>{action}</option>
                ))}
              </select>
            </label>
            <label>
              <span>Jenis target</span>
              <select defaultValue={targetFilter} name="target">
                <option value="">Semua target</option>
                <option value="cv_document">cv_document</option>
                <option value="application">application</option>
                <option value="company_verification_document">company_verification_document</option>
                <option value="job">job</option>
                <option value="job_report">job_report</option>
              </select>
            </label>
            <button className="button button--accent button--small" type="submit">Terapkan</button>
            {(actionFilter || targetFilter) && (
              <Link className="button button--outline button--small" href="/admin/audit">Reset</Link>
            )}
          </form>

          {migrationMissing ? (
            <p className="auth-message auth-message--error" role="alert">
              Tabel atau kebijakan baca log audit belum diterapkan di Supabase.
            </p>
          ) : rows.length === 0 ? (
            <div className="verification-empty">
              <span aria-hidden="true">00</span>
              <h3>Belum ada catatan audit yang cocok</h3>
              <p>Peristiwa keamanan akan tercatat di sini saat pengguna mengakses CV, melamar, atau melakukan moderasi.</p>
            </div>
          ) : (
            <div className="audit-table-wrap">
              <table className="audit-table">
                <thead>
                  <tr>
                    <th>Waktu</th>
                    <th>Aksi</th>
                    <th>Target</th>
                    <th>Aktor</th>
                    <th>Hash IP</th>
                    <th>Agen</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={row.id}>
                      <td className="num">
                        {new Intl.DateTimeFormat("id-ID", {
                          dateStyle: "short",
                          timeStyle: "medium",
                        }).format(new Date(row.created_at))}
                      </td>
                      <td>
                        <span className="audit-action-badge">{row.action}</span>
                      </td>
                      <td>
                        <strong>{row.target_type}</strong>
                        <small className="num">{row.target_id.slice(0, 18)}</small>
                      </td>
                      <td className="num">{row.actor_user_id.slice(0, 8)}…</td>
                      <td className="num">{row.ip_hash.slice(0, 12)}…</td>
                      <td className="audit-ua">{row.user_agent || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </>
  );
}
