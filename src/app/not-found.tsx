import Link from "next/link";

export default function NotFound() {
  return (
    <main className="shell" style={{ paddingBlock: 96 }}>
      <h1>Halaman tidak ditemukan</h1>
      <p>Lowongan mungkin sudah ditutup atau alamatnya salah.</p>
      <Link className="button button--accent" href="/loker">Cari lowongan lain</Link>
    </main>
  );
}
