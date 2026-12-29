import { SHOW_DEMO_JOBS } from "@/lib/data/demo-flag";
import { dummyJobs } from "@/lib/data/dummy-jobs";
import {
  indonesiaProvinces,
  indonesiaRegencies,
} from "@/lib/data/indonesia-regions";
import {
  mapPublishedJobRowToCatalogJob,
  type CatalogJob,
} from "@/lib/data/jobs-catalog-mapper";
import { getSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type { CatalogJob };

const regionLookup = {
  provinces: indonesiaProvinces,
  regencies: indonesiaRegencies,
};

export function dummyCatalogJobs(): CatalogJob[] {
  if (!SHOW_DEMO_JOBS) return [];
  return dummyJobs.map((job) => ({ ...job, isDummy: true }));
}

export async function listCatalogJobs(): Promise<CatalogJob[]> {
  const fallback = dummyCatalogJobs();
  if (!getSupabasePublicConfig()) {
    return fallback;
  }

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.rpc("get_published_jobs");
    if (error || !Array.isArray(data) || data.length === 0) {
      return fallback;
    }

    const realJobs = data.map((row) => mapPublishedJobRowToCatalogJob(row, regionLookup));
    const seenSlugs = new Set(realJobs.map((job) => job.slug));
    return [...realJobs, ...fallback.filter((job) => !seenSlugs.has(job.slug))];
  } catch {
    return fallback;
  }
}

export async function findCatalogJobBySlug(slug: string): Promise<CatalogJob | null> {
  if (getSupabasePublicConfig()) {
    try {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase.rpc("get_published_job_by_slug", {
        target_slug: slug,
      });
      if (!error && Array.isArray(data) && data.length > 0 && data[0]) {
        return mapPublishedJobRowToCatalogJob(data[0], regionLookup);
      }
    } catch {
      // Fall back to dummy catalog when RPC is unavailable.
    }
  }

  const dummy = dummyCatalogJobs().find((item) => item.slug === slug);
  return dummy ?? null;
}
