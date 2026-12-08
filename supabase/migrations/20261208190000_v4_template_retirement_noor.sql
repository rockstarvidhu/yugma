-- Stop new retired drafts and sales. Keep catalog IDs, invitations, assets,
-- orders, historical grants and publication receipts for existing customers.
update public.templates set draft_eligible = false, status = 'demo'
where registry_key in ('afterglow', 'heirloom');

-- Record Noor's approved regular INR price without activating drafts or sales.
-- An already configured template and historical orders retain their values.
update public.templates set price_in_paise = 299900, currency = 'INR'
where registry_key = 'noor' and status = 'demo' and not draft_eligible
  and price_in_paise is null;

create or replace function public.publish_test_invitation(
  p_owner uuid, p_id uuid, p_version integer, p_title text, p_slug text
) returns text language plpgsql set search_path = '' as $$
declare
  invitation public.invitations%rowtype;
  cover_src text;
begin
  if p_title is null or char_length(btrim(p_title)) not between 1 and 170
    or p_slug is null or char_length(p_slug) not between 3 and 80
    or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or p_version is null then
    return 'invalid';
  end if;

  select * into invitation from public.invitations where id = p_id and owner_id = p_owner for update;
  if not found then return 'missing'; end if;
  if invitation.schema_version <> 1 or (
    invitation.status <> 'draft' and
    (invitation.status <> 'published' or invitation.test_publication_title is null)
  ) then return 'missing'; end if;
  if not exists (select 1 from public.orders o join public.templates t on t.id = o.template_id
    where (o.invitation_id, o.owner_id, o.template_id) = (invitation.id, invitation.owner_id, invitation.template_id)
      and (t.registry_key in ('afterglow','heirloom')
        or (t.registry_key = 'noor' and t.status = 'active' and t.draft_eligible))
      and o.status = 'test_verified'
      and o.test_entitlement = 'active') then return 'unpaid'; end if;
  if invitation.status = 'published' then return 'published'; end if;
  if invitation.version <> p_version then return 'stale'; end if;

  cover_src := invitation.data #>> '{coverImage,src}';
  if cover_src is not null and not exists (
    select 1 from yugma_private.staged_public_cover(invitation.id, invitation.owner_id, cover_src)
  ) then return 'invalid_media'; end if;

  update public.invitations set status = 'published', test_publication_title = btrim(p_title),
    share_slug = p_slug, published_at = statement_timestamp() where id = invitation.id;
  return 'published';
exception when unique_violation then
  return 'slug_taken';
end;
$$;


-- Use the existing payment-mode-bound guest lookup before projecting Noor data.
-- Photo locators stay server-only. The guest page receives same-origin slot URLs.
create function public.get_noor_public_content(p_slug text, p_mode text)
returns table (content jsonb, media jsonb) language sql stable set search_path = '' as $$
  select p.data || jsonb_strip_nulls(jsonb_build_object(
    'noor', (
      select jsonb_object_agg(k,
        case when k in ('showVerse','showBlessing')
          then case when jsonb_typeof(v) = 'boolean' then v end
          else yugma_private.public_text(v) end)
      from jsonb_each(case when jsonb_typeof(i.data->'noor') = 'object' then i.data->'noor' else '{}'::jsonb end) details(k,v)
      where k in ('partnerOneArabic','partnerTwoArabic','mainEventId','bismillah','formal','verse',
        'translation','citation','blessing','blessingEnglish','gratitude','showVerse','showBlessing')
    ),
    'events', (
      select coalesce(jsonb_agg(projected.item || jsonb_strip_nulls(jsonb_build_object(
        'arabicTitle', yugma_private.public_text(raw.item->'arabicTitle'),
        'endsAt', yugma_private.public_text(raw.item->'endsAt'),
        'motif', yugma_private.public_text(raw.item->'motif'),
        'venue', (projected.item->'venue') || jsonb_strip_nulls(jsonb_build_object(
          'arrivalNote', yugma_private.public_text(raw.item#>'{venue,arrivalNote}'),
          'placeId', yugma_private.public_text(raw.item#>'{venue,placeId}'),
          'coordinates', case when jsonb_typeof(raw.item#>'{venue,coordinates,latitude}')='number'
              and jsonb_typeof(raw.item#>'{venue,coordinates,longitude}')='number'
            then jsonb_build_object('latitude',raw.item#>'{venue,coordinates,latitude}',
              'longitude',raw.item#>'{venue,coordinates,longitude}') end
        ))
      )) order by raw.ordinal), '[]'::jsonb)
      from jsonb_array_elements(p.data->'events') with ordinality projected(item, ordinal)
      join jsonb_array_elements(i.data->'events') with ordinality raw(item, ordinal)
        on raw.ordinal = projected.ordinal
    ),
    'rsvp', case when i.data#>'{rsvp,enabled}' = 'true'::jsonb then '{"enabled":true}'::jsonb end
  )), (
    select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'draftId', i.id, 'assetId', a.asset_id, 'bytes', a.size_bytes,
      'alt', yugma_private.public_text(image.item->'alt'),
      'caption', yugma_private.public_text(image.item->'caption'),
      'focalPosition', case when jsonb_typeof(image.item#>'{focalPosition,x}')='number'
          and jsonb_typeof(image.item#>'{focalPosition,y}')='number'
        then jsonb_build_object('x',image.item#>'{focalPosition,x}','y',image.item#>'{focalPosition,y}') end
    )) order by image.ordinal), '[]'::jsonb)
    from jsonb_array_elements(case when jsonb_typeof(i.data->'gallery')='array'
      then i.data->'gallery' else '[]'::jsonb end) with ordinality image(item, ordinal)
    cross join lateral yugma_private.staged_public_cover(i.id,i.owner_id,image.item->>'src') a
  )
  from public.get_checkout_publication(p_slug,p_mode) p
  join public.invitations i on i.share_slug = p_slug
  where p.registry_key = 'noor';
$$;

create function public.checkout_rsvp_is_open(p_slug text, p_mode text)
returns boolean language sql stable set search_path = '' as $$
  select (p_mode = 'test' and public.test_rsvp_is_open(p_slug))
    or exists (select 1 from public.get_noor_public_content(p_slug, p_mode) p
      where p.content#>'{rsvp,enabled}' = 'true'::jsonb);
$$;

create function public.record_checkout_rsvp(
  p_slug text, p_request uuid, p_name text, p_guests integer, p_message text, p_mode text
) returns text language plpgsql set search_path = '' as $$
declare
  entry public.invitations%rowtype;
  response public.invitation_test_rsvps%rowtype;
begin
  if p_request is null or p_name is null or char_length(btrim(p_name)) not between 1 and 100
    or p_guests is null or p_guests not between 0 and 4 or char_length(p_message) > 300
  then return 'closed'; end if;

  -- Lock first to serialize per-invitation idempotency and rate checks.
  select i.* into entry from public.invitations i
    where i.share_slug = p_slug and i.status = 'published' and i.test_publication_title is not null
    for update;
  if not found or not public.checkout_rsvp_is_open(p_slug,p_mode) then return 'closed'; end if;

  select r.* into response from public.invitation_test_rsvps r
    where r.invitation_id = entry.id and r.request_id = p_request;
  if found then
    if response.guest_name = btrim(p_name) and response.guest_count = p_guests
      and response.message is not distinct from p_message then return 'duplicate'; end if;
    return 'conflict';
  end if;

  if (select count(*) from public.invitation_test_rsvps r where r.invitation_id = entry.id) >= 300
    or (select count(*) from public.invitation_test_rsvps r where r.invitation_id = entry.id
      and r.created_at > clock_timestamp() - interval '1 minute') >= 30
  then return 'limited'; end if;

  insert into public.invitation_test_rsvps(invitation_id, owner_id, request_id, guest_name, guest_count, message)
    values (entry.id, entry.owner_id, p_request, btrim(p_name), p_guests, p_message);
  return 'saved';
end
$$;


revoke all on function public.get_noor_public_content(text,text),
  public.checkout_rsvp_is_open(text,text), public.record_checkout_rsvp(text,uuid,text,integer,text,text)
  from public, anon, authenticated;
grant execute on function public.get_noor_public_content(text,text),
  public.checkout_rsvp_is_open(text,text), public.record_checkout_rsvp(text,uuid,text,integer,text,text)
  to service_role;

-- Preserve settlement of existing receipts and recognise newly registered Noor orders.
create or replace function public.record_razorpay_test_payment(
  p_order_id text, p_payment_id text, p_amount integer, p_currency text,
  p_status text, p_owner_id uuid, p_event_id text, p_request_sha256 text default null,
  p_checked_at timestamptz default null
) returns text language plpgsql set search_path = '' as $$
declare
  test_order public.orders%rowtype;
  target_invitation uuid;
  attempt yugma_private.razorpay_test_attempts%rowtype;
  unresolved_id text;
  observed_at timestamptz := coalesce(p_checked_at, statement_timestamp());
  result_state text := 'ignored';
begin
  if (p_owner_id is null) = (p_event_id is null)
    or p_status is null or p_status not in (
      'authorized', 'captured', 'failed', 'ignored', 'suspended', 'revoked', 'pending_review'
    )
    or p_payment_id is null or char_length(p_payment_id) not between 1 and 80
    or p_amount is null or p_currency is null
    or (p_event_id is not null and p_event_id !~ '^[A-Za-z0-9_-]{1,128}$')
    or (p_request_sha256 is not null and (p_event_id is null or p_request_sha256 !~ '^[0-9a-f]{64}$'))
  then
    raise exception 'Invalid verified payment source or evidence' using errcode = '22023';
  end if;

  select o.invitation_id into target_invitation from public.orders o
  where o.gateway_order_id = p_order_id
    and (p_owner_id is null or o.owner_id = p_owner_id)
    and o.status in ('test_created', 'test_failed', 'test_processing', 'test_verified');

  -- Lock invitations before orders. Publication and versioned saves use the same invitation lock.
  perform 1 from public.invitations i
  where i.id = target_invitation and i.status in ('draft', 'published', 'revoked')
  for update;
  if found then
    select o.* into test_order from public.orders o
    join public.invitations i on (i.id, i.owner_id, i.template_id) = (o.invitation_id, o.owner_id, o.template_id)
    join public.templates t on t.id = o.template_id
    where o.invitation_id = target_invitation and o.gateway_order_id = p_order_id
      and (p_owner_id is null or o.owner_id = p_owner_id)
      and t.registry_key in ('noor', 'afterglow', 'heirloom')
      and o.status in ('test_created', 'test_failed', 'test_processing', 'test_verified')
      and (i.status = 'draft' or o.status = 'test_verified')
    for update of o;
  end if;

  if test_order.id is null and p_event_id is not null and p_order_id is not null and p_status <> 'ignored' then
    return 'retry';
  end if;

  -- Event identity and the order transition commit in the same transaction.
  -- Only classified legacy rows and explicitly deferred verification are resumable.
  if p_event_id is not null then
    insert into public.payment_events (gateway_event_id, order_id, verified_source, request_sha256, gateway_payment_id)
    values (p_event_id, test_order.id, 'webhook', p_request_sha256, p_payment_id)
    on conflict do nothing;
    if not found then
      update public.payment_events set order_id = test_order.id, request_sha256 = p_request_sha256,
        gateway_payment_id = p_payment_id
      where gateway_event_id = p_event_id and test_order.id is not null and (
        (outcome = 'legacy_unbound' and order_id is null and request_sha256 is null)
        or (outcome = 'awaiting_verification' and order_id = test_order.id
          and request_sha256 = p_request_sha256
          and (gateway_payment_id is null or gateway_payment_id = p_payment_id))
      );
      if not found then return 'duplicate'; end if;
    end if;
  end if;

  if p_status <> 'ignored' and test_order.id is not null
    and test_order.amount_paise = p_amount and test_order.currency = p_currency
    and not exists (select 1 from public.orders
      where gateway_payment_id = p_payment_id and id <> test_order.id)
  then
    insert into yugma_private.razorpay_test_attempts (gateway_payment_id, order_id)
      values (p_payment_id, test_order.id) on conflict do nothing;
    select * into attempt from yugma_private.razorpay_test_attempts
      where gateway_payment_id = p_payment_id and order_id = test_order.id;
    if found then
      if p_status in ('pending_review', 'suspended', 'revoked') then
        update yugma_private.razorpay_test_attempts set financial_hold = case
          when financial_hold = 'revoked' or p_status = 'revoked' then 'revoked' else 'suspended'
        end, financial_hold_at = coalesce(financial_hold_at, statement_timestamp())
        where gateway_payment_id = p_payment_id returning * into attempt;

        if test_order.status = 'test_verified' and test_order.gateway_payment_id = p_payment_id then
          update public.orders set test_entitlement = case
            when test_entitlement = 'revoked' then 'revoked' else attempt.financial_hold end
          where id = test_order.id;
        end if;
        result_state := case when p_status = 'pending_review' then 'awaiting_verification'
          else attempt.financial_hold end;
      elsif p_status = 'captured' then
        update yugma_private.razorpay_test_attempts set provider_state = 'captured',
          capture_verified_at = coalesce(capture_verified_at, statement_timestamp())
        where gateway_payment_id = p_payment_id;
        if test_order.status = 'test_verified' and test_order.gateway_payment_id <> p_payment_id then
          -- Never replace the historical funding receipt. Conflicting captures
          -- need operator review. An already ineligible attempt is tracked
          -- but cannot change the legitimate funding payment.
          if attempt.financial_hold is null then
            update public.orders set
              test_capture_conflict_at = coalesce(test_capture_conflict_at, statement_timestamp()),
              test_entitlement = case when test_entitlement = 'revoked' then 'revoked' else 'suspended' end
            where id = test_order.id returning test_entitlement into result_state;
          else
            result_state := attempt.financial_hold;
          end if;
        elsif attempt.financial_hold is not null then
          -- A stale capture is still auditable, but this attempt cannot fund a purchase.
          result_state := attempt.financial_hold;
        elsif test_order.status = 'test_verified' then
          if test_order.test_entitlement = 'unconfirmed' and not test_order.test_legacy_entitlement_hold
            and test_order.test_capture_conflict_at is null
          then
            update public.orders set test_entitlement = 'active' where id = test_order.id;
            result_state := 'verified';
          else
            result_state := case test_order.test_entitlement when 'active' then 'verified'
              when 'revoked' then 'revoked' else 'suspended' end;
          end if;
        else
          update public.orders set status = 'test_verified', gateway_payment_id = p_payment_id,
            verified_at = statement_timestamp(),
            test_verification_source = case when p_event_id is null then 'owner_check' else 'webhook' end,
            test_entitlement = case when test_legacy_entitlement_hold then test_entitlement else 'active' end
          where id = test_order.id
          returning case test_entitlement when 'active' then 'verified' else test_entitlement end into result_state;
        end if;
      else
        update yugma_private.razorpay_test_attempts set provider_state = p_status, checked_at = observed_at
        where gateway_payment_id = p_payment_id and capture_verified_at is null
          and (checked_at is null or checked_at < observed_at
            or (checked_at = observed_at and (p_status = 'authorized' or provider_state <> 'authorized'
              or p_checked_at is null)));

        if test_order.status = 'test_verified' then
          if test_order.gateway_payment_id = p_payment_id then
            result_state := case test_order.test_entitlement when 'active' then 'verified'
              when 'revoked' then 'revoked' else 'suspended' end;
          end if;
        else
          select a.gateway_payment_id into unresolved_id from yugma_private.razorpay_test_attempts a
          where a.order_id = test_order.id and a.provider_state = 'authorized'
            and a.financial_hold is distinct from 'revoked'
          order by a.checked_at desc, a.gateway_payment_id collate "C" limit 1;
          if found then
            update public.orders set status = 'test_processing', gateway_payment_id = unresolved_id,
              processing_at = statement_timestamp()
            where id = test_order.id and (status <> 'test_processing' or gateway_payment_id <> unresolved_id);
            result_state := 'processing';
          elsif exists (select 1 from yugma_private.razorpay_test_attempts where gateway_payment_id = p_payment_id
            and provider_state = 'failed') then
            update public.orders set status = 'test_failed', gateway_payment_id = p_payment_id,
              last_failed_at = statement_timestamp()
            where id = test_order.id and (status <> 'test_failed' or gateway_payment_id <> p_payment_id);
            result_state := 'failed';
          else
            result_state := case test_order.status when 'test_failed' then 'failed'
              when 'test_processing' then 'processing' else 'ignored' end;
          end if;
        end if;
      end if;
    end if;
  end if;

  if p_event_id is not null then
    update public.payment_events set
      processed_at = case when result_state <> 'awaiting_verification' then clock_timestamp() end,
      outcome = result_state
    where gateway_event_id = p_event_id;
  end if;
  return result_state;
end;
$$;
