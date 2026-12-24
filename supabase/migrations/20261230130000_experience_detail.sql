alter table public.experience
  add column company text check (company <> ''),
  add column start_year smallint check (start_year between 1980 and 2100),
  add column end_year smallint check (end_year between 1980 and 2100),
  add column scale jsonb not null default '{"es": "", "en": ""}' check (public.is_localized(scale)),
  add column outcome jsonb not null default '{"es": "", "en": ""}' check (public.is_localized(outcome)),
  add constraint years_in_order check (
    end_year is null or (start_year is not null and end_year >= start_year)
  );

create or replace view api.experience with (security_invoker = true) as
  select position, role, period, summary, company, start_year, end_year, scale, outcome
  from public.experience;
