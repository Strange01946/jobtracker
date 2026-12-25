-- Apply in the Supabase SQL Editor to enforce the same field limits on writes.
-- Existing rows are retained. Oversized rows must be corrected before saving.
create or replace function public.application_fields_within_limits(d jsonb)
returns boolean
language sql
immutable
set search_path = pg_catalog
as $$
  select case
    when d is null or jsonb_typeof(d) <> 'object' then false
    when coalesce(jsonb_typeof(d -> 'company'), 'null') not in ('string', 'null')
      or coalesce(jsonb_typeof(d -> 'role'), 'null') not in ('string', 'null')
      or coalesce(jsonb_typeof(d -> 'description'), 'null') not in ('string', 'null') then false
    when coalesce(char_length(d ->> 'company'), 0) > 80
      or coalesce(char_length(d ->> 'role'), 0) > 100
      or coalesce(char_length(d ->> 'description'), 0) > 2000 then false
    when d -> 'tags' is null or d -> 'tags' = 'null'::jsonb then true
    when jsonb_typeof(d -> 'tags') <> 'array' then false
    else jsonb_array_length(d -> 'tags') <= 8 and not exists (
      select 1 from jsonb_array_elements(d -> 'tags') as t(value)
      where jsonb_typeof(t.value) <> 'string' or char_length(t.value #>> '{}') > 24
    )
  end
$$;

revoke all on function public.application_fields_within_limits(jsonb) from public;
grant execute on function public.application_fields_within_limits(jsonb) to authenticated, service_role;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.applications'::regclass
      and conname = 'applications_field_limits'
  ) then
    alter table public.applications add constraint applications_field_limits
      check (public.application_fields_within_limits(details)) not valid;
  end if;
end
$$;
