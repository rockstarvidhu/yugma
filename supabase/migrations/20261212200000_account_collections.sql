-- Customer choices only. Orders and draft contents stay in their existing tables.
create table public.invitation_wishlist (
  owner_id uuid not null references auth.users(id) on delete cascade,
  template_key text not null check (
    length(template_key) <= 80 and template_key ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    and template_key not in ('afterglow', 'heirloom')
  ),
  created_at timestamptz not null default now(),
  primary key (owner_id, template_key)
);

create table public.invitation_cart (
  owner_id uuid not null references auth.users(id) on delete cascade,
  invitation_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (owner_id, invitation_id),
  foreign key (invitation_id, owner_id) references public.invitations(id, owner_id) on delete cascade
);

alter table public.invitation_wishlist enable row level security;
alter table public.invitation_cart enable row level security;
revoke all on public.invitation_wishlist, public.invitation_cart from public, anon, authenticated;
grant select on public.invitation_wishlist, public.invitation_cart to authenticated;
grant select, insert, delete on public.invitation_wishlist, public.invitation_cart to service_role;

create policy "Owners read their wishlist" on public.invitation_wishlist for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "Owners read their cart" on public.invitation_cart for select to authenticated
  using (owner_id = (select auth.uid()));
