// Lowongan contoh hanya untuk pengembangan; di produksi mati kecuali sengaja dinyalakan.
export const SHOW_DEMO_JOBS =
  process.env.NODE_ENV !== "production" || process.env.NEXT_PUBLIC_SHOW_DEMO_JOBS === "1";
