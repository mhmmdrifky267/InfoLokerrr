-- Lowongan yang ditutup saat masih menunggu review (belum pernah disetujui admin)
-- tidak boleh tampil ke publik. published_at hanya terisi setelah disetujui.

create or replace function public.get_published_jobs()
returns table (
  id uuid,
  company_id uuid,
  company_name text,
  company_entity_type text,
  company_verification_tier text,
  title text,
  slug text,
  industry_code text,
  city_name text,
  province_name text,
  work_mode text,
  employment_type text,
  salary_min integer,
  salary_max integer,
  salary_visibility text,
  description_sanitized text,
  status text,
  source_type text,
  source_name text,
  external_url text,
  expires_at timestamptz,
  published_at timestamptz,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    jobs.id,
    jobs.company_id,
    companies.name as company_name,
    companies.entity_type as company_entity_type,
    companies.verification_tier as company_verification_tier,
    jobs.title,
    jobs.slug,
    jobs.industry_code,
    jobs.city_name,
    jobs.province_name,
    jobs.work_mode,
    jobs.employment_type,
    jobs.salary_min,
    jobs.salary_max,
    jobs.salary_visibility,
    jobs.description_sanitized,
    jobs.status,
    jobs.source_type,
    jobs.source_name,
    jobs.external_url,
    jobs.expires_at,
    jobs.published_at,
    jobs.created_at
  from public.jobs
  join public.companies on companies.id = jobs.company_id
  where (jobs.status = 'PUBLISHED' or (jobs.status = 'CLOSED' and jobs.published_at is not null))
    and companies.verification_tier in ('VERIFIED_UMKM', 'VERIFIED_PT', 'VERIFIED_GOV')
  order by coalesce(jobs.published_at, jobs.created_at) desc;
$$;

create or replace function public.get_published_job_by_slug(target_slug text)
returns table (
  id uuid,
  company_id uuid,
  company_name text,
  company_entity_type text,
  company_verification_tier text,
  title text,
  slug text,
  industry_code text,
  city_name text,
  province_name text,
  work_mode text,
  employment_type text,
  salary_min integer,
  salary_max integer,
  salary_visibility text,
  description_sanitized text,
  status text,
  source_type text,
  source_name text,
  external_url text,
  expires_at timestamptz,
  published_at timestamptz,
  created_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    jobs.id,
    jobs.company_id,
    companies.name as company_name,
    companies.entity_type as company_entity_type,
    companies.verification_tier as company_verification_tier,
    jobs.title,
    jobs.slug,
    jobs.industry_code,
    jobs.city_name,
    jobs.province_name,
    jobs.work_mode,
    jobs.employment_type,
    jobs.salary_min,
    jobs.salary_max,
    jobs.salary_visibility,
    jobs.description_sanitized,
    jobs.status,
    jobs.source_type,
    jobs.source_name,
    jobs.external_url,
    jobs.expires_at,
    jobs.published_at,
    jobs.created_at
  from public.jobs
  join public.companies on companies.id = jobs.company_id
  where jobs.slug = target_slug
    and (jobs.status = 'PUBLISHED' or (jobs.status = 'CLOSED' and jobs.published_at is not null))
    and companies.verification_tier in ('VERIFIED_UMKM', 'VERIFIED_PT', 'VERIFIED_GOV')
  limit 1;
$$;
