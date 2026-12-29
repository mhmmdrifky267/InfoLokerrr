import Link from "next/link";

type AdminSection = "verifikasi" | "lowongan" | "laporan" | "audit";

const links: { href: string; label: string; section: AdminSection }[] = [
  { href: "/admin/verifikasi", label: "Verifikasi Perusahaan", section: "verifikasi" },
  { href: "/admin/lowongan", label: "Moderasi Lowongan", section: "lowongan" },
  { href: "/admin/laporan", label: "Laporan Lowongan", section: "laporan" },
  { href: "/admin/audit", label: "Log Audit", section: "audit" },
];

export function AdminNav({ active }: { active: AdminSection }) {
  return (
    <nav aria-label="Navigasi administrator" className="employer-dashboard-nav">
      {links.map((link) => (
        <Link
          aria-current={link.section === active ? "page" : undefined}
          className={link.section === active ? "is-active" : undefined}
          href={link.href}
          key={link.section}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
