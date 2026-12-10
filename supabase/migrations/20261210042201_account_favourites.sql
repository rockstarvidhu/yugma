create table public.template_favourites (
  owner_id uuid not null references auth.users(id) on delete cascade,
  template_key text not null references public.templates(registry_key) on delete cascade,
  primary key (owner_id, template_key)
);

create index template_favourites_template_key_idx on public.template_favourites(template_key);
alter table public.template_favourites enable row level security;

revoke all on public.template_favourites from public, anon, authenticated;
grant select, insert, delete on public.template_favourites to authenticated;

create policy template_favourites_owner_access on public.template_favourites
  for all to authenticated
  using (
    owner_id = (select auth.uid())
    and (select auth.jwt()->>'is_anonymous') is distinct from 'true'
  )
  with check (
    owner_id = (select auth.uid())
    and (select auth.jwt()->>'is_anonymous') is distinct from 'true'
  );
