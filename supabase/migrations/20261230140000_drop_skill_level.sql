drop view api.skills;

alter table public.skills
  drop column level,
  drop column accent;

create view api.skills with (security_invoker = true) as
  select position, name, detail, since, project
  from public.skills;

grant select on api.skills to anon, authenticated;
