-- 1. Verified employer CV access RLS (metadata & private storage)
drop policy if exists "Verified employers can read CV metadata for their applications" on public.cv_documents;
create policy "Verified employers can read CV metadata for their applications"
  on public.cv_documents
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.applications
      join public.companies on companies.id = applications.company_id
      where applications.cv_document_id = cv_documents.id
        and companies.owner_user_id = (select auth.uid())
        and companies.verification_tier in ('VERIFIED_UMKM', 'VERIFIED_PT', 'VERIFIED_GOV')
    )
  );

drop policy if exists "Verified employers can download clean CV objects for their applications" on storage.objects;
create policy "Verified employers can download clean CV objects for their applications"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'cv-vault'
    and exists (
      select 1
      from public.cv_documents
      join public.applications on applications.cv_document_id = cv_documents.id
      join public.companies on companies.id = applications.company_id
      where cv_documents.storage_key = storage.objects.name
        and cv_documents.virus_scan_status = 'CLEAN'
        and companies.owner_user_id = (select auth.uid())
        and companies.verification_tier in ('VERIFIED_UMKM', 'VERIFIED_PT', 'VERIFIED_GOV')
    )
  );

-- 2. Safe public listing RPCs for published/closed verified employer jobs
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
  where jobs.status in ('PUBLISHED', 'CLOSED')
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
    and jobs.status in ('PUBLISHED', 'CLOSED')
    and companies.verification_tier in ('VERIFIED_UMKM', 'VERIFIED_PT', 'VERIFIED_GOV')
  limit 1;
$$;

grant execute on function public.get_published_jobs() to anon, authenticated;
grant execute on function public.get_published_job_by_slug(text) to anon, authenticated;

-- 3. Job reports table and moderation workflow
create table if not exists public.job_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_user_id uuid not null references auth.users (id) on delete cascade,
  job_id text not null,
  employer_job_id uuid references public.jobs (id) on delete set null,
  job_slug text not null,
  job_title text not null,
  company_name text not null,
  reason text not null
    check (reason in ('SCAM_FEE', 'FAKE_COMPANY', 'MISLEADING_SALARY', 'DISCRIMINATORY', 'DATA_HARVESTING', 'OTHER')),
  details text not null,
  status text not null default 'OPEN'
    check (status in ('OPEN', 'INVESTIGATING', 'RESOLVED_VALID', 'DISMISSED')),
  resolution_note text,
  resolved_by uuid references auth.users (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint job_reports_job_id_length check (char_length(job_id) between 1 and 64),
  constraint job_reports_job_slug_length check (char_length(job_slug) between 1 and 180),
  constraint job_reports_job_title_length check (char_length(job_title) between 2 and 160),
  constraint job_reports_company_name_length check (char_length(company_name) between 2 and 160),
  constraint job_reports_details_length check (char_length(details) between 10 and 1000),
  constraint job_reports_resolution_note_length check (
    resolution_note is null or char_length(resolution_note) <= 1000
  )
);

create unique index if not exists job_reports_open_unique
  on public.job_reports (reporter_user_id, job_id)
  where status in ('OPEN', 'INVESTIGATING');

create index if not exists job_reports_status_created_idx
  on public.job_reports (status, created_at desc);

alter table public.job_reports enable row level security;

drop policy if exists "Reporters can read their own job reports" on public.job_reports;
create policy "Reporters can read their own job reports"
  on public.job_reports
  for select
  to authenticated
  using ((select auth.uid()) = reporter_user_id);

drop policy if exists "Reporters can create job reports" on public.job_reports;
create policy "Reporters can create job reports"
  on public.job_reports
  for insert
  to authenticated
  with check (
    (select auth.uid()) = reporter_user_id
    and status = 'OPEN'
    and resolution_note is null
    and resolved_by is null
    and resolved_at is null
  );

drop policy if exists "Admins can read all job reports" on public.job_reports;
create policy "Admins can read all job reports"
  on public.job_reports
  for select
  to authenticated
  using (public.is_app_admin());

grant select, insert on public.job_reports to authenticated;

create or replace function public.set_job_report_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_job_report_updated_at on public.job_reports;
create trigger set_job_report_updated_at
  before update on public.job_reports
  for each row
  execute function public.set_job_report_updated_at();

create or replace function public.resolve_job_report(
  report_id uuid,
  next_status text,
  note text default null,
  flag_job boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_report public.job_reports%rowtype;
  clean_note text;
begin
  if not public.is_app_admin() then
    raise exception using
      errcode = '42501',
      message = 'ADMIN_REQUIRED';
  end if;

  if next_status not in ('INVESTIGATING', 'RESOLVED_VALID', 'DISMISSED') then
    raise exception using
      errcode = '22023',
      message = 'INVALID_REPORT_STATUS';
  end if;

  clean_note := nullif(btrim(note), '');
  if next_status in ('RESOLVED_VALID', 'DISMISSED') and clean_note is null then
    raise exception using
      errcode = '22023',
      message = 'RESOLUTION_NOTE_REQUIRED';
  end if;
  if clean_note is not null and char_length(clean_note) > 1000 then
    raise exception using
      errcode = '22023',
      message = 'RESOLUTION_NOTE_TOO_LONG';
  end if;

  select *
    into target_report
    from public.job_reports
    where id = report_id
    for update;

  if target_report.id is null then
    raise exception using
      errcode = 'P0002',
      message = 'REPORT_NOT_FOUND';
  end if;

  update public.job_reports
    set status = next_status,
        resolution_note = clean_note,
        resolved_by = case when next_status in ('RESOLVED_VALID', 'DISMISSED') then (select auth.uid()) else null end,
        resolved_at = case when next_status in ('RESOLVED_VALID', 'DISMISSED') then now() else null end,
        updated_at = now()
    where id = target_report.id;

  if flag_job and next_status = 'RESOLVED_VALID' and target_report.employer_job_id is not null then
    update public.jobs
      set status = 'FLAGGED',
          moderation_note = coalesce(clean_note, moderation_note),
          moderated_by = (select auth.uid()),
          moderated_at = now(),
          updated_at = now()
      where id = target_report.employer_job_id
        and status = 'PUBLISHED';
  end if;
end;
$$;

revoke all on function public.resolve_job_report(uuid, text, text, boolean) from public, anon;
grant execute on function public.resolve_job_report(uuid, text, text, boolean) to authenticated;

-- 4. Audit logs admin read access & expanded action constraint
drop policy if exists "Admins can read audit logs" on public.audit_logs;
create policy "Admins can read audit logs"
  on public.audit_logs
  for select
  to authenticated
  using (public.is_app_admin());

grant select on public.audit_logs to authenticated;

create index if not exists audit_logs_created_at_idx
  on public.audit_logs (created_at desc);

create index if not exists audit_logs_action_created_idx
  on public.audit_logs (action, created_at desc);

alter table public.audit_logs
  drop constraint if exists audit_logs_action_check;

alter table public.audit_logs
  add constraint audit_logs_action_check
  check (action in (
    'VIEW_CV',
    'DOWNLOAD_CV',
    'UPLOAD_CV',
    'DELETE_CV',
    'APPLY_JOB',
    'UPDATE_APPLICATION_STATUS',
    'UPLOAD_COMPANY_DOCUMENT',
    'DELETE_COMPANY_DOCUMENT',
    'VERIFY_COMPANY',
    'CREATE_JOB',
    'PUBLISH_JOB',
    'CLOSE_JOB',
    'FLAG_JOB',
    'RESOLVE_REPORT',
    'MODERATE_JOB',
    'UPDATE_JOB'
  ));
