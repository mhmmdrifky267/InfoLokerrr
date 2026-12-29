"use server";

import { redirect } from "next/navigation";
import { getSiteUrl, getSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isValidEmail, isValidPassword, normalizeEmail } from "@/lib/validators/auth-input";

function readString(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value : "";
}

export async function signUp(formData: FormData): Promise<void> {
  const email = normalizeEmail(readString(formData, "email"));
  const password = readString(formData, "password");
  const confirmPassword = readString(formData, "confirmPassword");

  if (!getSupabasePublicConfig()) {
    redirect("/daftar?error=configuration");
  }
  if (!isValidEmail(email) || !isValidPassword(password)) {
    redirect("/daftar?error=invalid-input");
  }
  if (password !== confirmPassword) {
    redirect("/daftar?error=password-mismatch");
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: new URL("/auth/callback", getSiteUrl()).toString(),
    },
  });

  if (error) {
    redirect("/daftar?error=signup-failed");
  }
  if (!data.session) {
    redirect("/daftar?notice=check-email");
  }

  redirect("/dashboard/pelamar");
}

export async function resendSignupConfirmation(formData: FormData): Promise<void> {
  const email = normalizeEmail(readString(formData, "email"));

  if (!getSupabasePublicConfig()) {
    redirect("/daftar?error=configuration");
  }
  if (!isValidEmail(email)) {
    redirect("/daftar?error=invalid-input");
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: {
      emailRedirectTo: new URL("/auth/callback", getSiteUrl()).toString(),
    },
  });

  if (error) {
    redirect("/daftar?error=resend-failed");
  }

  redirect("/daftar?notice=check-email");
}

export async function signIn(formData: FormData): Promise<void> {
  const email = normalizeEmail(readString(formData, "email"));
  const password = readString(formData, "password");
  // hanya path internal, supaya tidak bisa dipakai untuk mengalihkan ke situs lain
  const requested = readString(formData, "next");
  const next = /^\/(?!\/)[\w\-/]*$/.test(requested) ? requested : "";

  if (!getSupabasePublicConfig()) {
    redirect("/masuk?error=configuration");
  }
  if (!isValidEmail(email) || password.length < 1 || password.length > 128) {
    redirect(`/masuk?error=invalid-credentials${next ? `&next=${next}` : ""}`);
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    redirect(`/masuk?error=invalid-credentials${next ? `&next=${next}` : ""}`);
  }

  redirect(next || "/dashboard/pelamar");
}

export async function signOut(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    redirect("/masuk?error=signout-failed");
  }

  redirect("/");
}

export async function requestPasswordReset(formData: FormData): Promise<void> {
  const email = normalizeEmail(readString(formData, "email"));
  if (!getSupabasePublicConfig()) redirect("/lupa-sandi?error=configuration");
  if (!isValidEmail(email)) redirect("/lupa-sandi?error=invalid-email");

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: new URL("/auth/callback?next=/atur-sandi", getSiteUrl()).toString(),
  });
  // jawaban selalu sama, supaya tidak bisa dipakai mengecek email mana yang terdaftar
  if (error) console.error("Reset sandi gagal", { code: error.code });
  redirect("/lupa-sandi?sent=1");
}

export async function updatePassword(formData: FormData): Promise<void> {
  const password = readString(formData, "password");
  if (!isValidPassword(password)) redirect("/atur-sandi?error=weak");
  if (password !== readString(formData, "confirmPassword")) redirect("/atur-sandi?error=mismatch");

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect("/atur-sandi?error=failed");
  redirect("/dashboard/pelamar");
}
