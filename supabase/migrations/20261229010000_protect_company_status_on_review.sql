-- Review dokumen tidak boleh mengaktifkan perusahaan SUSPENDED atau mencabut verifikasi lama.
create or replace function public.review_company_verification(
  document_id uuid,
  decision text,
  note text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_document public.company_verification_documents%rowtype;
  target_company public.companies%rowtype;
  next_tier text;
begin
  if not public.is_app_admin() then
    raise exception using
      errcode = '42501',
      message = 'ADMIN_REQUIRED';
  end if;

  if decision not in ('APPROVED', 'REJECTED') then
    raise exception using
      errcode = '22023',
      message = 'INVALID_DECISION';
  end if;

  if note is not null and char_length(note) > 1000 then
    raise exception using
      errcode = '22023',
      message = 'REVIEW_NOTE_TOO_LONG';
  end if;

  select *
    into target_document
    from public.company_verification_documents
    where id = document_id
      and review_status = 'PENDING'
    for update;

  if target_document.id is null then
    raise exception using
      errcode = 'P0002',
      message = 'DOCUMENT_NOT_FOUND';
  end if;

  select *
    into target_company
    from public.companies
    where id = target_document.company_id
    for update;

  if target_company.verification_tier = 'SUSPENDED' then
    raise exception using errcode = '22023', message = 'COMPANY_SUSPENDED';
  end if;

  if decision = 'APPROVED' then
    if target_company.entity_type = 'GOV' then
      next_tier := 'VERIFIED_GOV';
    elsif target_company.entity_type = 'UMKM' then
      next_tier := 'VERIFIED_UMKM';
    else
      next_tier := 'VERIFIED_PT';
    end if;

    update public.companies
      set verification_tier = next_tier,
          verified_at = now()
      where id = target_company.id;
  end if;

  update public.company_verification_documents
    set review_status = decision,
        review_note = note,
        reviewed_at = now()
    where id = target_document.id;
end;
$$;
