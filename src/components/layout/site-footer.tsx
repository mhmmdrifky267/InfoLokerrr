import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="shell site-footer__inner">
        <div>
          <Link className="brand brand--footer" href="/" aria-label="InfoLoker.id, beranda">
            <span className="brand__mark" aria-hidden="true">IL</span>
            <span className="brand__text">
              <strong>InfoLoker</strong><b>.id</b>
            </span>
          </Link>
          <p>
            Portal lowongan kerja nasional lintas 514 kabupaten/kota yang mengutamakan
            transparansi gaji, keaslian sumber, dan keamanan data pelamar.
          </p>
        </div>
        <nav className="footer-nav" aria-label="Navigasi footer">
          <Link href="/loker">Cari Lowongan</Link>
          <Link href="/#keamanan">Standar Keamanan</Link>
          <Link href="/#bidang">Bidang Kerja</Link>
          <Link href="/perusahaan/daftar">Daftar Perusahaan</Link>
          <Link href="/masuk">Masuk Akun</Link>
          <Link href="/daftar">Buat Akun Pelamar</Link>
        </nav>
      </div>
      <div className="shell site-footer__base">
        <span>&copy; {new Date().getFullYear()} InfoLoker.id</span>
        <span>Bangkit bersama kerja yang layak</span>
      </div>
    </footer>
  );
}
