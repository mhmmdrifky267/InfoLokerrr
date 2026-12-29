import { normalizeSearchText } from "./search-suggestions.ts";
import type { DummyJob } from "./dummy-jobs.ts";
import type { PublishedJobListingRow } from "../supabase/database.types.ts";
import type {
  EmploymentType,
  JobSourceType,
  JobStatus,
  SalaryVisibility,
  WorkMode,
} from "../../types/job.ts";

export type CatalogJob = DummyJob & {
  readonly isDummy: boolean;
  readonly employerJobId?: string;
};

export type RegionLookup = {
  provinces: readonly { readonly id: string; readonly name: string }[];
  regencies: readonly { readonly id: string; readonly provinceId: string; readonly name: string }[];
};

const INDUSTRY_LABELS: Record<string, string> = {
  TECHNOLOGY: "Teknologi",
  GOVERNMENT: "Pemerintahan",
  RETAIL: "Retail & UMKM",
  HEALTH: "Kesehatan",
  LOGISTICS: "Logistik & Transportasi",
  CONSTRUCTION: "Konstruksi",
  CREATIVE: "Kreatif & Media",
  MANUFACTURING: "Manufaktur & Otomotif",
  FINANCE: "Keuangan",
  EDUCATION: "Pendidikan",
  AGRICULTURE: "Pertanian",
  TOURISM: "Pariwisata",
  MINING: "Pertambangan",
  ENERGY: "Energi",
  PUBLIC_SERVICE: "Pelayanan Publik",
};

function stripRegionPrefix(name: string): string {
  return normalizeSearchText(name)
    .replace(/^(kabupaten|kab\.?|kota|provinsi|prov\.?)\s+/i, "")
    .trim();
}

export function resolveProvinceCode(
  provinceName: string,
  provinces: RegionLookup["provinces"],
): string {
  const normalized = normalizeSearchText(provinceName);
  const stripped = stripRegionPrefix(provinceName);
  const match = provinces.find((province) => {
    const target = normalizeSearchText(province.name);
    return target === normalized || target === stripped || target.includes(stripped);
  });
  return match?.id ?? "";
}

export function resolveCityCode(
  cityName: string,
  provinceCode: string,
  regencies: RegionLookup["regencies"],
): string {
  const normalized = normalizeSearchText(cityName);
  const stripped = stripRegionPrefix(cityName);
  const pool = provinceCode
    ? regencies.filter((regency) => regency.provinceId === provinceCode)
    : regencies;

  const exact = pool.find((regency) => normalizeSearchText(regency.name) === normalized);
  if (exact) return exact.id;

  const byStripped = pool.find((regency) => stripRegionPrefix(regency.name) === stripped);
  if (byStripped) return byStripped.id;

  const partial = pool.find((regency) =>
    stripped.length >= 3 && stripRegionPrefix(regency.name).includes(stripped),
  );
  return partial?.id ?? "";
}

function initials(companyName: string): string {
  const parts = companyName.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  const second = parts[1];
  if (!first) return "IL";
  if (!second) return first.slice(0, 2).toUpperCase();
  return `${first[0] ?? ""}${second[0] ?? ""}`.toUpperCase() || "IL";
}

function verificationLabel(tier: string, entityType: string): string {
  if (tier === "VERIFIED_GOV") return "Instansi Pemerintah";
  if (tier === "VERIFIED_UMKM") return "UMKM Terverifikasi";
  if (tier === "VERIFIED_PT") {
    if (entityType === "BUMN") return "BUMN Terverifikasi";
    if (entityType === "CV") return "CV Terverifikasi";
    return "PT Terverifikasi";
  }
  return "Pemberi Kerja Terverifikasi";
}

function postedLabel(status: string, publishedAt: string | null, createdAt: string): string {
  if (status === "CLOSED") return "Rekrutmen berakhir";
  const dateSource = publishedAt ?? createdAt;
  const parsed = new Date(dateSource);
  if (Number.isNaN(parsed.getTime())) return "Terbaru";
  return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(parsed);
}

export function mapPublishedJobRowToCatalogJob(
  row: PublishedJobListingRow,
  regions: RegionLookup,
): CatalogJob {
  const provinceCode = resolveProvinceCode(row.province_name, regions.provinces);
  const cityCode = resolveCityCode(row.city_name, provinceCode, regions.regencies);
  const normalizedCode = row.industry_code.trim().toUpperCase();
  const industryLabel = INDUSTRY_LABELS[normalizedCode] ?? row.industry_code;

  return {
    id: row.id,
    employerJobId: row.id,
    companyId: row.company_id,
    companyName: row.company_name,
    companyInitials: initials(row.company_name),
    sourceType: (row.source_type === "EXTERNAL_API" ? "EXTERNAL_API" : "DIRECT") as JobSourceType,
    sourceName: row.source_name,
    externalUrl: row.external_url ?? undefined,
    title: row.title,
    slug: row.slug,
    industryCode: row.industry_code,
    industryLabel,
    cityCode,
    provinceCode,
    locationLabel: `${row.city_name}, ${row.province_name}`,
    workMode: row.work_mode as WorkMode,
    employmentType: row.employment_type as EmploymentType,
    salaryMin: row.salary_min ?? undefined,
    salaryMax: row.salary_max ?? undefined,
    salaryVisibility: row.salary_visibility as SalaryVisibility,
    descriptionSanitized: row.description_sanitized,
    status: row.status as JobStatus,
    expiresAt: row.expires_at ?? undefined,
    verificationLabel: verificationLabel(row.company_verification_tier, row.company_entity_type),
    postedLabel: postedLabel(row.status, row.published_at, row.created_at),
    isDummy: false,
  };
}
