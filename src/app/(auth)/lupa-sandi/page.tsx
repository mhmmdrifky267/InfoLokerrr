import type { Metadata } from "next";
import Link from "next/link";
import { requestPasswordReset } from "@/app/auth/actions";
import { SiteHeader } from "@/components/layout/site-header";
import { SubmitButton } from "@/components/ui/submit-button";

export const metadata: Metadata = { title: "Lupa kata sandi" };

const errors: Record<string, string> = { configuration: "Layanan belum dikonfigurasi.", "invalid-email": "Format email tidak valid." };

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string; sent?: string }> }) {
  const params = await searchParams;

  return (
    <>
      <SiteHeader />
      <main className="auth-page">
        <section className="auth-card">
          <h1>Lupa kata sandi</h1>
          {params.error && <p className="auth-message auth-message--error" role="alert">{errors[params.error] ?? "Permintaan gagal."}</p>}
          {params.sent && <p className="auth-message auth-message--success" role="status">Jika email terdaftar, tautan reset sudah dikirim. Buka di browser ini.</p>}
          <form action={requestPasswordReset} className="auth-form">
            <label>
              <span>Email</span>
              <input name="email" required type="email" autoComplete="email" maxLength={254} />
            </label>
            <SubmitButton>Kirim tautan reset</SubmitButton>
          </form>
          <p className="auth-card__switch"><Link href="/masuk">Kembali ke halaman masuk</Link></p>
        </section>
      </main>
    </>
  );
}
