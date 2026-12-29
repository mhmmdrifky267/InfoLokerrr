"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="shell" style={{ paddingBlock: 96 }}>
      <h1>Halaman gagal dimuat</h1>
      <p>Periksa koneksi Anda, lalu coba lagi.</p>
      <button className="button button--accent" type="button" onClick={reset}>Coba lagi</button>
    </main>
  );
}
