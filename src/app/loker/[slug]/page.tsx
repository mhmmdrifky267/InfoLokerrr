import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { SaveJobButton } from "@/components/jobs/save-job-button";
import {
  employmentLabels,
  workModeLabels,
} from "@/lib/data/dummy-jobs";
import { findCatalogJobBySlug, type CatalogJob } from "@/lib/data/jobs-catalog";
import { compareMonthlySalaryToMinimumWage } from "@/lib/data/minimum-wages";
import { sanitizePlainText } from "@/lib/security/html-sanitizer";
import { JOB_REPORT_REASON_LABELS, JOB_REPORT_REASONS } from "@/lib/security/report-validator";
import { reportSuspiciousJob } from "./actions";

type PageProps = {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ reported?: string; report_error?: string }>;
};

const reportErrors: Record<string, string> = {
  "invalid-reason": "Pilih alasan pelaporan yang valid.",
  "invalid-details": "Tuliskan detail laporan antara 10 hingga 1.000 karakter.",
  "duplicate": "Anda sudah memiliki laporan aktif yang sedang ditinjau untuk lowongan ini.",
  "migration-required": "Fitur pelaporan lowongan belum aktif karena migrasi database belum diterapkan.",
  "submit-failed": "Laporan gagal dikirim. Pastikan Anda sudah masuk lalu coba lagi.",
  "audit-failed": "Laporan tersimpan, tetapi pencatatan audit gagal.",
};

function formatSalary(job: CatalogJob) {
  if (!job.salaryMin || !job.salaryMax) {
    return "Gaji dapat dinegosiasikan";
  }

  if (job.salaryMin < 1000000) {
    return `Rp ${job.salaryMin.toLocaleString("id-ID")} - Rp ${job.salaryMax.toLocaleString("id-ID")} / hari`;
  }

  const format = (amount: number) =>
    `Rp ${(amount / 1000000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} juta`;

  return `${format(job.salaryMin)} - ${format(job.salaryMax)} / bulan`;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const job = await findCatalogJobBySlug(slug);

  if (!job) {
    return { title: "Lowongan tidak ditemukan" };
  }

  return {
    title: `${job.title} di ${job.companyName}`,
    description: `${job.title} di ${job.locationLabel}. Informasi gaji, tipe kerja, sumber, dan status verifikasi pemberi kerja.`,
  };
}

export default async function JobDetailPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const query = await searchParams;
  const job = await findCatalogJobBySlug(slug);

  if (!job) {
    notFound();
  }

  const isOfficialSource = job.sourceType === "EXTERNAL_API";
  const isClosed = job.status === "CLOSED";
  const salaryComparison = compareMonthlySalaryToMinimumWage({
    employmentType: job.employmentType,
    salaryMin: job.salaryMin,
    salaryMax: job.salaryMax,
    cityCode: job.cityCode,
    provinceCode: job.provinceCode,
  });

  return (
    <>
      <SiteHeader />
      <main className="job-detail-page">
        <div className="shell job-detail-breadcrumb">
          <Link href="/loker">Cari Lowongan</Link>
          <span>/</span>
          <span>{job.title}</span>
        </div>

        <section className="job-detail-hero">
          <div className="shell job-detail-hero__grid">
            <div className="job-detail-hero__main">
              <div className="detail-company-mark">{job.companyInitials}</div>
              <div>
                {job.isDummy && (
                  <span className="demo-job-badge">DATA CONTOH - BUKAN LOWONGAN NYATA</span>
                )}
                <p className="detail-industry">{job.industryLabel}</p>
                <h1>{job.title}</h1>
                <p className="detail-company-name">{job.companyName}</p>
                <p className="detail-location">
                  <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></svg>
                  {job.locationLabel}
                </p>
              </div>
            </div>
            <div className="job-detail-hero__action">
              {isClosed ? (
                <button className="button button--disabled" type="button" disabled>Rekrutmen Berakhir</button>
              ) : (
                <Link className="button button--accent" href={`/loker/${job.slug}/lamar`}>Lamar Sekarang</Link>
              )}
              <SaveJobButton slug={job.slug} title={job.title} />
            </div>
          </div>
        </section>

        <div className="shell job-detail-layout">
          <article className="job-detail-content">
            {isClosed && (
              <section className="detail-section detail-recruitment-ended" role="status">
                <strong>Rekrutmen telah berakhir</strong>
                <p>
                  Lowongan ini tidak lagi menerima lamaran
                  {job.expiresAt
                    ? ` sejak ${new Intl.DateTimeFormat("id-ID", { dateStyle: "long" }).format(new Date(job.expiresAt))}.`
                    : "."}
                </p>
              </section>
            )}
            <section className="detail-section detail-summary">
              <dl>
                <div>
                  <dt>Tipe kerja</dt>
                  <dd>{employmentLabels[job.employmentType]}</dd>
                </div>
                <div>
                  <dt>Mode kerja</dt>
                  <dd>{workModeLabels[job.workMode]}</dd>
                </div>
                <div>
                  <dt>Gaji</dt>
                  <dd className="detail-salary">{formatSalary(job)}</dd>
                </div>
                <div>
                  <dt>Diperbarui</dt>
                  <dd>{job.postedLabel}</dd>
                </div>
              </dl>
            </section>

            <section className="detail-section detail-wage-benchmark" aria-labelledby="wage-benchmark-title">
              <h2 id="wage-benchmark-title">Pembanding upah minimum daerah</h2>
              {salaryComparison.status === "NOT_COMPARABLE" ? (
                <p>
                  Pembanding tidak ditampilkan untuk tipe kerja ini karena periode gajinya
                  tidak dapat disamakan secara andal dengan upah bulanan.
                </p>
              ) : salaryComparison.status === "NO_SALARY" ? (
                <p>Informasi gaji bulanan tidak tersedia untuk dibandingkan.</p>
              ) : salaryComparison.status === "NO_REFERENCE" ? (
                <p>Referensi UMK/UMP 2026 terverifikasi belum tersedia untuk wilayah ini.</p>
              ) : (
                <>
                  <p className={`wage-benchmark__result wage-benchmark__result--${salaryComparison.status.toLowerCase()}`}>
                    {salaryComparison.status === "BELOW"
                      ? "Rentang gaji yang dicantumkan berada di bawah"
                      : salaryComparison.status === "AT_OR_ABOVE"
                        ? "Rentang gaji yang dicantumkan setidaknya setara dengan"
                        : "Rentang gaji yang dicantumkan mencakup nilai di bawah dan di atas"}{" "}
                    referensi {salaryComparison.reference.type} {salaryComparison.reference.year} sebesar{" "}
                    <strong>
                      Rp {salaryComparison.reference.monthlyAmount.toLocaleString("id-ID")} / bulan
                    </strong>
                    .
                  </p>
                  <p className="wage-benchmark__source">
                    Dasar: {salaryComparison.reference.decree}.{" "}
                    <a href={salaryComparison.reference.sourceUrl} rel="noopener noreferrer" target="_blank">
                      Lihat sumber resmi
                    </a>
                  </p>
                  <p className="wage-benchmark__disclaimer">
                    Ini hanya pembanding berdasarkan gaji yang dicantumkan, bukan penilaian
                    kepatuhan hukum atau jaminan besaran upah yang diterima.
                  </p>
                </>
              )}
            </section>

            <section className="detail-section">
              <h2>Tentang lowongan</h2>
              <p>{sanitizePlainText(job.descriptionSanitized, 10000)}</p>
              <p>
                Peran ini membutuhkan tanggung jawab yang jelas, koordinasi dengan tim internal,
                serta kepatuhan terhadap standar operasional yang ditetapkan pemberi kerja.
              </p>
            </section>

            <section className="detail-section">
              <h2>Kualifikasi</h2>
              <ul className="detail-list">
                <li>Pendidikan dan pengalaman sesuai kebutuhan peran.</li>
                <li>Mampu berkomunikasi dan bekerja secara terstruktur.</li>
                <li>Bersedia mengikuti proses seleksi dan verifikasi pemberi kerja.</li>
                <li>Melampirkan dokumen yang relevan tanpa mengirim foto KTP atau KK pada tahap awal.</li>
              </ul>
            </section>

            <section className="detail-section">
              <h2>Tunjangan dan fasilitas</h2>
              <div className="benefit-list">
                <span>BPJS Kesehatan</span>
                <span>BPJS Ketenagakerjaan</span>
                <span>Tunjangan transportasi</span>
                <span>THR sesuai kebijakan</span>
              </div>
            </section>
          </article>

          <aside className="job-detail-sidebar">
            {job.isDummy ? (
              <section className="detail-verification detail-verification--demo" role="note">
                <div className="detail-verification__head">
                  <span>Status data</span>
                  <b>CONTOH</b>
                </div>
                <div className="detail-verification__body">
                  <span className="verification-seal" aria-hidden="true">!</span>
                  <div>
                    <strong>Bukan lowongan nyata</strong>
                    <p>Data simulasi untuk demonstrasi. Status verifikasi perusahaan tidak berlaku.</p>
                  </div>
                </div>
              </section>
            ) : (
              <section className="detail-verification">
                <div className="detail-verification__head">
                  <span>Verifikasi pemberi kerja</span>
                  <b>Aktif</b>
                </div>
                <div className="detail-verification__body">
                  <span className="verification-seal" aria-hidden="true">✓</span>
                  <div>
                    <strong>{job.verificationLabel}</strong>
                    <p>Identitas perusahaan telah diberi status verifikasi pada platform.</p>
                  </div>
                </div>
              </section>
            )}

            <section className="detail-source">
              <p>Asal informasi</p>
              <strong>{job.sourceName}</strong>
              <span>
                {job.isDummy
                  ? "Data simulasi internal - bukan rekrutmen"
                  : isOfficialSource
                    ? "Sumber agregasi resmi"
                    : "Diposting langsung oleh perusahaan"}
              </span>
              {job.externalUrl ? (
                <a href={job.externalUrl} rel="noopener noreferrer" target="_blank">
                  Buka sumber resmi <span>↗</span>
                </a>
              ) : (
                <span className="detail-source__note">Sumber dan tautan resmi akan ditampilkan saat tersedia.</span>
              )}
            </section>

            <section className="detail-safety" id="laporkan">
              <span aria-hidden="true">!</span>
              <p>
                <strong>InfoLoker.id tidak memungut biaya</strong>
                dalam proses rekrutmen. Laporkan jika ada permintaan pembayaran atau penyalahgunaan data.
              </p>
              {query.reported === "1" && (
                <p className="auth-message auth-message--success" role="status">
                  Laporan Anda diterima dan masuk antrean tinjauan moderator.
                </p>
              )}
              {query.report_error && (
                <p className="auth-message auth-message--error" role="alert">
                  {reportErrors[query.report_error] ?? "Laporan gagal dikirim."}
                </p>
              )}
              <details className="report-job-box" open={Boolean(query.report_error)}>
                <summary>Laporkan lowongan mencurigakan</summary>
                <form action={reportSuspiciousJob} className="report-job-form">
                  <input name="jobSlug" type="hidden" value={job.slug} />
                  <label>
                    <span>Alasan laporan</span>
                    <select name="reason" required defaultValue="SCAM_FEE">
                      {JOB_REPORT_REASONS.map((reason) => (
                        <option key={reason} value={reason}>
                          {JOB_REPORT_REASON_LABELS[reason]}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>Kronologi atau bukti singkat</span>
                    <textarea
                      maxLength={1000}
                      minLength={10}
                      name="details"
                      placeholder="Jelaskan indikasi penipuan, permintaan transfer, atau informasi yang janggal."
                      required
                      rows={4}
                    />
                  </label>
                  <button className="button button--outline button--small" type="submit">
                    Kirim Laporan
                  </button>
                  <small>Pelaporan memerlukan akun terdaftar agar dapat ditindaklanjuti dan diaudit.</small>
                </form>
              </details>
            </section>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
