import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  mapPublishedJobRowToCatalogJob,
  resolveCityCode,
  resolveProvinceCode,
  type RegionLookup,
} from "./jobs-catalog-mapper.ts";

const regionIndex = JSON.parse(
  readFileSync(new URL("./regions/provinces-regencies.json", import.meta.url), "utf8"),
) as RegionLookup;

test("resolveProvinceCode and resolveCityCode map Indonesian region names to Kemendagri codes", () => {
  const provinceCode = resolveProvinceCode("Jawa Barat", regionIndex.provinces);
  assert.equal(provinceCode, "32");

  const cityCode = resolveCityCode("Kota Bandung", provinceCode, regionIndex.regencies);
  assert.equal(cityCode, "32.73");
});

test("mapPublishedJobRowToCatalogJob maps verified employer job cleanly", () => {
  const mapped = mapPublishedJobRowToCatalogJob(
    {
      id: "11111111-1111-4111-8111-111111111111",
      company_id: "22222222-2222-4222-8222-222222222222",
      company_name: "PT Nusantara Digital",
      company_entity_type: "PT",
      company_verification_tier: "VERIFIED_PT",
      title: "Software Engineer Backend",
      slug: "software-engineer-backend",
      industry_code: "TECHNOLOGY",
      city_name: "Bandung",
      province_name: "Jawa Barat",
      work_mode: "HYBRID",
      employment_type: "FULL_TIME",
      salary_min: 7000000,
      salary_max: 10000000,
      salary_visibility: "RANGE",
      description_sanitized: "Mengembangkan API backend yang aman.",
      status: "PUBLISHED",
      source_type: "DIRECT",
      source_name: "PT Nusantara Digital",
      external_url: null,
      expires_at: null,
      published_at: "2026-12-20T10:00:00.000Z",
      created_at: "2026-12-19T10:00:00.000Z",
    },
    regionIndex,
  );

  assert.equal(mapped.isDummy, false);
  assert.equal(mapped.employerJobId, "11111111-1111-4111-8111-111111111111");
  assert.equal(mapped.companyInitials, "PN");
  assert.equal(mapped.verificationLabel, "PT Terverifikasi");
  assert.equal(mapped.industryLabel, "Teknologi");
  assert.equal(mapped.provinceCode, "32");
  assert.equal(mapped.cityCode, "32.04");
  assert.equal(resolveCityCode("Kota Bandung", "32", regionIndex.regencies), "32.73");
});
