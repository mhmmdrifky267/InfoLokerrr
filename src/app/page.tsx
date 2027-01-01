import Link from "next/link";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { employmentLabels } from "@/lib/data/dummy-jobs";
import { formatSalary } from "@/lib/data/format-salary";
import { listCatalogJobs } from "@/lib/data/jobs-catalog";
import { HomeJobSearch } from "@/components/jobs/home-job-search";

const industries = [
  "Teknologi",
  "Manufaktur & Otomotif",
  "Pemerintahan",
  "Kesehatan",
  "Retail & UMKM",
  "Konstruksi",
  "Keuangan",
  "Pendidikan",
  "Pariwisata",
  "Pertanian",
  "Energi",
  "Pelayanan Publik",
];

export default async function HomePage() {
  const openJobs = (await listCatalogJobs()).filter((job) => job.status !== "CLOSED");
  const featuredJobs = openJobs.slice(0, 3);

  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero">
          <div className="shell hero__grid">
            <div className="hero__copy">
              <p className="eyebrow"><span />Lowongan lintas 514 kabupaten/kota</p>
              <h1>Temukan kerja.<br /><em>Kenali asalnya.</em></h1>
              <p className="hero__lead">
                Cari lowongan dari pemerintah, BUMN, perusahaan, dan UMKM
                dengan status verifikasi yang dapat diperiksa.
              </p>

              <HomeJobSearch jobs={openJobs} />

              <div className="popular-searches" aria-label="Pencarian populer">
                <span>Pencarian populer:</span>
                <Link href="/loker?q=Admin">Admin</Link>
                <Link href="/loker?q=Teknisi">Teknisi</Link>
                <Link href="/loker?q=Magang">Magang</Link>
              </div>
            </div>

            <aside className="trust-panel" aria-label="Ringkasan keamanan loker">
              <div className="trust-panel__top">
                <span className="trust-panel__label">Pelamar Terlindungi</span>
                <span className="trust-panel__status"><i /> Aktif</span>
              </div>
              <div className="trust-panel__main">
                <div className="shield" aria-hidden="true">
                  <svg viewBox="0 0 64 74">
                    <path d="M32 3 57 12v17c0 18-10 32-25 40C17 61 7 47 7 29V12L32 3Z" />
                    <path d="m21 36 7 7 15-17" />
                  </svg>
                </div>
                <div>
                  <strong>{openJobs.length}</strong>
                  <span>lowongan terbuka</span>
                </div>
              </div>
              <div className="trust-panel__row">
                <span><b>514</b> kab/kota</span>
                <span><b>0</b> biaya lamaran</span>
              </div>
              <div className="trust-panel__warning">
                InfoLoker.id tidak pernah memungut biaya dalam proses rekrutmen.
              </div>
            </aside>
          </div>
        </section>

        <section className="trust-strip" id="keamanan" aria-label="Jaminan platform">
          <div className="shell trust-strip__grid">
            <div><span className="trust-icon" aria-hidden="true">✓</span><p><strong>Verifikasi Berlapis</strong><small>Status pemberi kerja jelas</small></p></div>
            <div><span className="trust-icon" aria-hidden="true">G</span><p><strong>Sumber Resmi</strong><small>Disnaker, BUMN, dan mitra</small></p></div>
            <div>
              <span className="trust-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
              </span>
              <p><strong>Brankas CV Aman</strong><small>Data PII diproteksi</small></p>
            </div>
            <div><span className="trust-icon" aria-hidden="true">!</span><p><strong>Bebas Biaya</strong><small>Tidak ada pungutan lamaran</small></p></div>
          </div>
        </section>

        <section className="jobs-section" id="lowongan">
          <div className="shell">
            <div className="section-heading">
              <div>
                <p className="eyebrow eyebrow--plain">Dipilih untuk Anda</p>
                <h2>Lowongan terbaru</h2>
              </div>
              <Link className="section-link" href="/loker">Lihat semua lowongan <span>→</span></Link>
            </div>

            <div className="job-grid">
              {featuredJobs.map((job) => (
                <article className="job-card" key={job.id}>
                  <div className="job-card__head">
                    <span className="company-mark">{job.companyInitials}</span>
                    {job.isDummy ? (
                      <span className="demo-job-badge">DATA CONTOH - BUKAN LOWONGAN NYATA</span>
                    ) : (
                      <span className="verified-badge">
                        <b aria-hidden="true">✓</b> {job.verificationLabel}
                      </span>
                    )}
                  </div>
                  <h3>{job.title}</h3>
                  <p className="job-card__company">{job.companyName}</p>
                  <p className="job-card__location">
                    <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></svg>
                    {job.locationLabel}
                  </p>
                  <div className="job-card__meta">
                    <span>{employmentLabels[job.employmentType]}</span>
                    <strong>{formatSalary(job)}</strong>
                  </div>
                  <Link className="job-card__link" href={`/loker/${job.slug}`} aria-label={`Lihat detail ${job.title}`}>Lihat detail <span>→</span></Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="industries-section" id="bidang">
          <div className="shell industries-grid">
            <div className="industries-intro">
              <p className="eyebrow eyebrow--plain">Jelajahi kesempatan</p>
              <h2>Bidang kerja<br />di seluruh Indonesia</h2>
              <p>Dari industri nasional hingga usaha lokal, temukan peran yang sesuai dengan kualifikasi Anda.</p>
              <Link className="button button--outline" href="/loker">Lihat semua bidang <span>→</span></Link>
            </div>
            <div className="industry-list">
              {industries.map((name, index) => (
                <Link className="industry-item" href={`/loker?industri=${encodeURIComponent(name)}`} key={name}>
                  <span className="industry-item__number">{String(index + 1).padStart(2, "0")}</span>
                  <strong>{name}</strong>
                  <small>{openJobs.filter((job) => job.industryLabel === name).length} lowongan</small>
                  <span className="industry-item__arrow">→</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="employer-section" id="perusahaan">
          <div className="shell employer-card">
            <div>
              <p className="eyebrow eyebrow--light"><span />Untuk pemberi kerja</p>
              <h2>Cari kandidat tepercaya.<br />Tumbuhkan usaha dengan tepat.</h2>
            </div>
            <div className="employer-card__action">
              <p>Pasang lowongan dengan proses verifikasi dokumen dan moderasi yang transparan.</p>
              <Link className="button button--paper" href="/perusahaan/daftar">Daftarkan Perusahaan <span>→</span></Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
