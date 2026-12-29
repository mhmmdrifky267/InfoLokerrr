import type { Metadata } from "next";
import Link from "next/link";
import { updatePassword } from "@/app/auth/actions";
import { SiteHeader } from "@/components/layout/site-header";
import { SubmitButton } from "@/components/ui/submit-button";

export const metadata: Metadata = { title: "Atur kata sandi baru" };

const errors: Record<string, string> = { weak: "Kata sandi minimal 12 karakter.", mismatch: "Konfirmasi tidak sama.", failed: "Gagal menyimpan. Minta tautan reset yang baru." };

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string; sent?: string }> }) {
  const params = await searchParams;

  return (
    <>
      <SiteHeader />
      <main className="auth-page">
        <section className="auth-card">
          <h1>Atur kata sandi baru</h1>
          {params.error && <p className="auth-message auth-message--error" role="alert">{errors[params.error] ?? "Permintaan gagal."}</p>}
          <form action={updatePassword} className="auth-form">
            <label>
              <span>Kata sandi baru (minimal 12 karakter)</span>
              <input name="password" required type="password" autoComplete="new-password" minLength={12} maxLength={128} />
            </label>
            <label>
              <span>Ulangi kata sandi</span>
              <input name="confirmPassword" required type="password" autoComplete="new-password" minLength={12} maxLength={128} />
            </label>
            <SubmitButton>Simpan kata sandi</SubmitButton>
          </form>
          <p className="auth-card__switch"><Link href="/masuk">Kembali ke halaman masuk</Link></p>
        </section>
      </main>
    </>
  );
}
