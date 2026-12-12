-- Keep the existing draft-based cart and persist the owner’s remove action.
create table public.invitation_cart_dismissals (
  owner_id uuid not null references auth.users(id) on delete cascade,
  invitation_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (owner_id, invitation_id),
  foreign key (invitation_id, owner_id) references public.invitations(id, owner_id) on delete cascade
);

alter table public.invitation_cart_dismissals enable row level security;
revoke all on public.invitation_cart_dismissals from public, anon, authenticated;
grant select on public.invitation_cart_dismissals to authenticated;
grant select, insert, delete on public.invitation_cart_dismissals to service_role;

create policy "Owners read their cart" on public.invitation_cart_dismissals for select to authenticated
  using (owner_id = (select auth.uid()) and
    (select auth.jwt()->>'is_anonymous') is distinct from 'true');

-- Metadata for the signed-in cart control. Renders a count only and reads
-- the caller's drafts, current-mode orders and existing removal choices.
create function public.account_cart_count(p_mode text, p_open boolean, p_templates text[])
returns bigint language sql stable security definer set search_path = '' as $$
  select count(*)
  from public.invitations i
  join public.templates t on t.id = i.template_id
  left join public.orders o on (o.invitation_id, o.owner_id, o.template_id, o.payment_mode)
    = (i.id, i.owner_id, i.template_id, p_mode)
    and o.status in ('test_created','test_failed','test_processing','test_verified')
  where i.owner_id = (select auth.uid())
    and (select auth.jwt()->>'is_anonymous') is distinct from 'true'
    and p_mode in ('test','live')
    and i.status = 'draft' and t.registry_key = any(p_templates)
    and not exists (select 1 from public.invitation_cart_dismissals c
      where (c.invitation_id,c.owner_id) = (i.id,i.owner_id))
    and (
      (o.id is null and p_open and t.status='active' and t.draft_eligible
        and t.currency='INR' and t.price_in_paise >= 100)
      or (o.status in ('test_created','test_failed','test_processing')
        and o.test_entitlement is distinct from 'revoked'
        and o.test_entitlement is distinct from 'suspended')
    );
$$;
revoke all on function public.account_cart_count(text,boolean,text[]) from public, anon, authenticated;
grant execute on function public.account_cart_count(text,boolean,text[]) to authenticated;
