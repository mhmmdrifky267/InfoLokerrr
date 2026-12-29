-- Lowongan tayang 30 hari sejak disetujui.
create or replace function public.set_job_expiry()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'PUBLISHED' and old.status is distinct from 'PUBLISHED' then
    new.expires_at := now() + interval '30 days';
  end if;
  return new;
end;
$$;

drop trigger if exists set_job_expiry on public.jobs;
create trigger set_job_expiry
  before update on public.jobs
  for each row execute function public.set_job_expiry();

-- yang sudah tayang diberi 30 hari dari sekarang (guard hanya memeriksa konten dan status)
alter table public.jobs disable trigger user;
update public.jobs set expires_at = now() + interval '30 days'
  where status = 'PUBLISHED' and expires_at is null;
alter table public.jobs enable trigger user;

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
    and (jobs.status = 'CLOSED' or jobs.expires_at is null or jobs.expires_at > now())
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
    and (jobs.status = 'CLOSED' or jobs.expires_at is null or jobs.expires_at > now())
  limit 1;
$$;
