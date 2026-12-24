alter table public.skills
  add column since smallint check (since between 1980 and 2100),
  add column project text check (project <> ''),
  -- No longer written; dropped by a later migration, once no build reads it.
  alter column level set default 0;

create or replace view api.skills with (security_invoker = true) as
  select position, name, level, accent, detail, since, project
  from public.skills;
