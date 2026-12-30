-- Office-controlled Cardek admissions and academic governance.
-- Applied to Supabase project bhdncezaiprfphqrcopd on 2026-12-30.

alter table public.profiles
  add column if not exists passport_photo_path text,
  add column if not exists date_of_birth date,
  add column if not exists emergency_contact_name text,
  add column if not exists emergency_contact_phone text;

create or replace function public.guard_profile_identity_fields()
returns trigger language plpgsql security definer
set search_path = public, private, pg_temp as $$
begin
  if auth.uid() = old.id and not public.is_college_admin()
     and coalesce(current_setting('app.cardek_profile_setup', true), '') <> 'on'
     and (new.role is distinct from old.role
       or new.branch_id is distinct from old.branch_id
       or new.account_status is distinct from old.account_status
       or new.school_email is distinct from old.school_email
       or new.admission_number is distinct from old.admission_number
       or new.staff_number is distinct from old.staff_number) then
    raise exception 'Your role, campus, admission number and account approval are controlled by the college office.';
  end if;
  return new;
end; $$;

drop policy if exists "profiles admin update" on public.profiles;
create policy "profiles admin update" on public.profiles for update to authenticated
using (public.is_college_admin()) with check (public.is_college_admin());

create or replace function public.complete_cardek_profile(p_role text, p_branch_id uuid)
returns jsonb language plpgsql security invoker set search_path = public, pg_temp as $$
declare v_profile public.profiles%rowtype;
begin
  if auth.uid() is null then raise exception 'Sign in with your approved college Google account.'; end if;
  select * into v_profile from public.profiles where id=auth.uid();
  if not found then raise exception 'Your college account has not been registered. Contact the college office.'; end if;
  if v_profile.account_status <> 'active' or v_profile.branch_id is null then
    raise exception 'Your account is awaiting college-office approval. Contact admissions.';
  end if;
  return jsonb_build_object('role',v_profile.role,'branch_id',v_profile.branch_id,'account_status',v_profile.account_status,'already_configured',true);
end; $$;
revoke all on function public.complete_cardek_profile(text,uuid) from public, anon;
grant execute on function public.complete_cardek_profile(text,uuid) to authenticated;

create or replace function public.handle_cardek_signup()
returns trigger language plpgsql security definer set search_path = '' as $$
declare v_name text;
begin
  v_name:=coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'),''),nullif(trim(new.raw_user_meta_data->>'name'),''),split_part(coalesce(new.email,'student'),'@',1));
  insert into public.profiles(id,full_name,school_email,contact_email,role,branch_id,account_status)
  values(new.id,v_name,lower(new.email),lower(new.email),'student'::public.college_role,null,'pending')
  on conflict(id) do nothing;
  return new;
end; $$;

drop policy if exists "active teachers create courses" on public.courses;
drop policy if exists "active teachers assign own courses to own branch" on public.teacher_course_assignments;
drop policy if exists "office manage course catalogue" on public.courses;
create policy "office manage course catalogue" on public.courses for all to authenticated
using(public.is_college_admin()) with check(public.is_college_admin());

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('student-passports','student-passports',false,5242880,array['image/jpeg','image/png'])
on conflict(id) do update set public=false,file_size_limit=5242880,allowed_mime_types=array['image/jpeg','image/png'];
drop policy if exists "Students upload own passport photo" on storage.objects;
create policy "Students upload own passport photo" on storage.objects for insert to authenticated
with check(bucket_id='student-passports' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Students read own passport photo" on storage.objects;
create policy "Students read own passport photo" on storage.objects for select to authenticated
using(bucket_id='student-passports' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_college_admin()));
drop policy if exists "Students replace own passport photo" on storage.objects;
create policy "Students replace own passport photo" on storage.objects for update to authenticated
using(bucket_id='student-passports' and (storage.foldername(name))[1]=auth.uid()::text)
with check(bucket_id='student-passports' and (storage.foldername(name))[1]=auth.uid()::text);
