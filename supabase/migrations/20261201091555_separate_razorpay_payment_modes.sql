-- Preserve all existing checkout receipts in Test Mode. Both modes use the
-- same reservation constraints, attempt ledger and capture state machine.
alter table public.orders add column payment_mode text not null default 'test'
  check (payment_mode in ('test', 'live'));

create function yugma_private.protect_payment_mode()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.payment_mode is distinct from new.payment_mode then
    raise exception 'Payment mode is immutable' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke all on function yugma_private.protect_payment_mode() from public, anon, authenticated;
create trigger protect_payment_mode before update on public.orders
for each row execute function yugma_private.protect_payment_mode();

create function public.reserve_razorpay_order(p_owner_id uuid, p_invitation_id uuid, p_mode text)
returns table (id uuid, amount_paise integer, currency text, reservation_token uuid, recovering boolean)
language plpgsql set search_path = '' as $$
declare
  claim uuid := gen_random_uuid();
  expires_at timestamptz := statement_timestamp() + interval '45 seconds';
begin
  if p_mode is null or p_mode not in ('test', 'live') then return; end if;

  -- Use the same invitation lock as capture, reconciliation and publication.
  perform 1 from public.invitations i
    where i.id = p_invitation_id and i.owner_id = p_owner_id and i.status = 'draft' for update;
  if not found or exists (
    select 1 from public.orders o where o.invitation_id = p_invitation_id
      and starts_with(o.status, 'test_') and o.payment_mode <> p_mode
  ) then return; end if;

  return query
    insert into public.orders as o (
      invitation_id, owner_id, template_id, amount_paise, currency, status,
      payment_mode, reservation_token, reservation_expires_at
    )
    select i.id, i.owner_id, i.template_id, t.price_in_paise, t.currency, 'test_reserving',
      p_mode, claim, expires_at
    from public.invitations i join public.templates t on t.id = i.template_id
    where i.id = p_invitation_id and i.owner_id = p_owner_id and i.status = 'draft'
      and t.draft_eligible and t.status = 'active' and t.price_in_paise >= 100 and t.currency = 'INR'
    on conflict (invitation_id)
      where status in ('test_reserving', 'test_created', 'test_failed', 'test_processing', 'test_verified')
      do nothing
    returning o.id, o.amount_paise, o.currency, o.reservation_token, false;
  if found then return; end if;

  return query
    update public.orders as o set reservation_token = claim, reservation_expires_at = expires_at
    from public.invitations i join public.templates t on t.id = i.template_id
    where o.invitation_id = p_invitation_id and o.owner_id = p_owner_id and o.payment_mode = p_mode
      and o.status = 'test_reserving' and o.reservation_expires_at <= statement_timestamp()
      and i.id = o.invitation_id and i.status = 'draft' and t.draft_eligible and t.status = 'active'
    returning o.id, o.amount_paise, o.currency, o.reservation_token, true;
end;
$$;

create function public.publish_checkout_invitation(
  p_owner uuid, p_id uuid, p_version integer, p_title text, p_slug text, p_mode text
) returns text language plpgsql set search_path = '' as $$
begin
  perform 1 from public.invitations i where i.id = p_id and i.owner_id = p_owner for update;
  if not found then return 'missing'; end if;
  if not exists (select 1 from public.orders o where o.invitation_id = p_id
    and o.owner_id = p_owner and o.payment_mode = p_mode
    and o.status = 'test_verified' and o.test_entitlement = 'active') then return 'unpaid'; end if;

  return public.publish_test_invitation(p_owner, p_id, p_version, p_title, p_slug);
end;
$$;

create function public.get_checkout_publication(p_slug text, p_mode text)
returns table (registry_key text, title text, data jsonb, schema_version integer,
  cover_draft_id uuid, cover_asset_id uuid, cover_size integer, cover jsonb)
language sql stable set search_path = '' as $$
  select p.* from public.get_test_publication(p_slug) p
  where exists (
    select 1 from public.orders o join public.invitations i on i.id = o.invitation_id
    where i.share_slug = p_slug and o.owner_id = i.owner_id and o.template_id = i.template_id
      and o.payment_mode = p_mode and o.status = 'test_verified' and o.test_entitlement = 'active'
  );
$$;

create function public.list_checkout_publications(p_owner uuid, p_mode text, p_id uuid default null)
returns table (id uuid, share_slug text, test_publication_title text)
language sql stable set search_path = '' as $$
  select i.id, i.share_slug, i.test_publication_title from public.invitations i
  where i.owner_id = p_owner and i.status = 'published' and i.test_publication_title is not null
    and (p_id is null or i.id = p_id)
    and exists (select 1 from public.orders o where o.invitation_id = i.id
      and o.owner_id = i.owner_id and o.template_id = i.template_id
      and o.payment_mode = p_mode and o.status = 'test_verified')
  order by i.published_at desc limit 20;
$$;

revoke all on function public.reserve_razorpay_order(uuid, uuid, text),
  public.publish_checkout_invitation(uuid, uuid, integer, text, text, text),
  public.get_checkout_publication(text, text), public.list_checkout_publications(uuid, text, uuid)
  from public, anon, authenticated;
grant execute on function public.reserve_razorpay_order(uuid, uuid, text),
  public.publish_checkout_invitation(uuid, uuid, integer, text, text, text),
  public.get_checkout_publication(text, text), public.list_checkout_publications(uuid, text, uuid)
  to service_role;
