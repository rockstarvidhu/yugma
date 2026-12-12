create function yugma_private.guest_link_expiry(p_key text, p_data jsonb)
returns timestamptz language plpgsql stable set search_path = '' as $$
declare
  event_start text;
  zone_name text := coalesce(nullif(p_data ->> 'timeZone', ''), 'Asia/Kolkata');
  main_event_id text := case p_key
    when 'mazha' then p_data #>> '{mazha,mainEventId}'
    when 'noor' then p_data #>> '{noor,mainEventId}'
    when 'temple-vows' then p_data #>> '{temple,mainEventId}'
  end;
begin
  if jsonb_typeof(p_data -> 'events') is distinct from 'array' then return null; end if;

  select event ->> 'startsAt' into event_start
  from jsonb_array_elements(p_data -> 'events') with ordinality as e(event, position)
  where p_key <> 'temple-vows' or event ->> 'templePageId' is null
  order by case
    when event ->> 'id' = main_event_id then 0
    when p_key not in ('temple-vows', 'vow-in-velvet') and (event ->> 'motif' = 'wedding-rings'
      or (p_key = 'the-terrace' and event ->> 'motif' = 'ceremony-arch')) then 1
    when p_key not in ('temple-vows', 'vow-in-velvet', 'noor', 'mazha')
      and (event ->> 'motif' = 'ceremony-arch' or event ->> 'title' ~* '^(the )?wedding( ceremony)?$') then 2
    when p_key not in ('temple-vows', 'noor', 'mazha')
      and coalesce(event ->> 'motif', '') <> 'reception'
      and (p_key = 'vow-in-velvet' or coalesce(event ->> 'title', '') !~* '\mreception\M') then 3
    else 4
  end, case when p_key = 'mazha' then (event ->> 'startsAt')::timestamptz end, position
  limit 1;

  if event_start is null or event_start !~ '(Z|[+-][0-9]{2}:[0-9]{2})$' then return null; end if;

  -- Keep the link open throughout the last local calendar day, including month-end weddings.
  return ((event_start::timestamptz at time zone zone_name)::date
    + interval '3 months 1 day') at time zone zone_name;
exception when invalid_parameter_value or invalid_datetime_format or datetime_field_overflow then
  return null;
end;
$$;

revoke all on function yugma_private.guest_link_expiry(text, jsonb) from public, anon, authenticated;
grant execute on function yugma_private.guest_link_expiry(text, jsonb) to service_role;

create or replace function public.get_checkout_publication(p_slug text, p_mode text)
returns table (registry_key text, title text, data jsonb, schema_version integer,
  cover_draft_id uuid, cover_asset_id uuid, cover_size integer, cover jsonb)
language sql stable set search_path = '' as $$
  select p.* from public.get_test_publication(p_slug) p
  where exists (
    select 1 from public.invitations i join public.orders o on o.invitation_id = i.id
    where i.share_slug = p_slug and o.owner_id = i.owner_id and o.template_id = i.template_id
      and o.payment_mode = p_mode and o.status = 'test_verified' and o.test_entitlement = 'active'
      and yugma_private.guest_link_expiry(p.registry_key, i.data) > statement_timestamp()
  );
$$;

create table yugma_private.payment_receipts (
  order_id uuid primary key references public.orders(id),
  recipient text,
  next_attempt_at timestamptz not null default statement_timestamp(),
  first_attempt_at timestamptz,
  sent_at timestamptz,
  provider_id text,
  check ((sent_at is null) = (provider_id is null))
);

create index payment_receipts_due_idx on yugma_private.payment_receipts (next_attempt_at)
  where sent_at is null;
revoke all on table yugma_private.payment_receipts from public, anon, authenticated;

create function yugma_private.enqueue_payment_receipt()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into yugma_private.payment_receipts (order_id, recipient)
  values (new.id, (select u.email from auth.users u
    where u.id = new.owner_id and u.email_confirmed_at is not null))
  on conflict (order_id) do nothing;
  return null;
end;
$$;

revoke all on function yugma_private.enqueue_payment_receipt() from public, anon, authenticated;

create trigger enqueue_payment_receipt
after insert or update of status, test_entitlement on public.orders
for each row when (new.payment_mode = 'live' and new.status = 'test_verified'
  and new.test_entitlement = 'active' and new.verified_at is not null
  and new.gateway_payment_id is not null)
execute function yugma_private.enqueue_payment_receipt();

create function public.claim_payment_receipt(p_order_id uuid default null)
returns table (order_id uuid, recipient text, template_key text, amount_paise integer,
  currency text, order_reference text, payment_reference text, verified_at timestamptz)
language sql security definer set search_path = '' as $$
  with due as (
    select r.order_id, coalesce(r.recipient, u.email) as email
    from yugma_private.payment_receipts r
    join public.orders o on o.id = r.order_id
    left join auth.users u on u.id = o.owner_id and u.email_confirmed_at is not null
    where r.sent_at is null and r.next_attempt_at <= statement_timestamp()
      and (p_order_id is null or r.order_id = p_order_id)
      and coalesce(r.recipient, u.email) is not null
      and (r.first_attempt_at is null or r.first_attempt_at > statement_timestamp() - interval '23 hours')
    order by r.next_attempt_at, r.order_id
    limit 1
    for update of r skip locked
  ), claimed as (
    update yugma_private.payment_receipts r
    set recipient = due.email, next_attempt_at = statement_timestamp() + interval '5 minutes',
      first_attempt_at = coalesce(r.first_attempt_at, statement_timestamp())
    from due where r.order_id = due.order_id
    returning r.order_id, r.recipient
  )
  select o.id, c.recipient, t.registry_key, o.amount_paise, o.currency,
    o.gateway_order_id, o.gateway_payment_id, o.verified_at
  from claimed c join public.orders o on o.id = c.order_id
  join public.templates t on t.id = o.template_id;
$$;

create function public.complete_payment_receipt(p_order_id uuid, p_provider_id text)
returns void language sql security definer set search_path = '' as $$
  update yugma_private.payment_receipts
  set sent_at = statement_timestamp(), provider_id = p_provider_id
  where order_id = p_order_id and sent_at is null and p_provider_id <> '';
$$;

revoke all on function public.claim_payment_receipt(uuid), public.complete_payment_receipt(uuid, text)
  from public, anon, authenticated;
grant execute on function public.claim_payment_receipt(uuid), public.complete_payment_receipt(uuid, text)
  to service_role;
