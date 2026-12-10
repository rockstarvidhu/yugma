-- Add the catalogue design that previously existed only as a demo.
insert into public.templates (slug, registry_key, status, draft_eligible)
values ('vow-in-velvet', 'vow-in-velvet', 'demo', true)
on conflict (registry_key) do nothing;

create or replace function yugma_private.check_scribbled_photo_references()
returns trigger language plpgsql set search_path = '' as $$
declare
  uses_named_photos boolean;
  item record;
  prefix constant text := 'https://media.yugma.invalid/';
begin
  select t.registry_key in ('scribbled-with-love', 'the-terrace', 'vow-in-velvet') into uses_named_photos
    from public.templates t where t.id = new.template_id;
  if uses_named_photos and new.data #>> '{coverImage,src}' is not null
    and new.data #>> '{coverImage,src}' not like prefix || '%' then
    raise exception 'Invalid private cover reference' using errcode = '23514';
  end if;
  if uses_named_photos and jsonb_typeof(new.data -> 'gallery') = 'array'
    and jsonb_array_length(new.data -> 'gallery') > 0 then
    raise exception 'Use named Scribbled photo slots' using errcode = '23514';
  end if;
  for item in
    select key as slot, value ->> 'src' as src
    from jsonb_each(case when jsonb_typeof(new.data #> '{scribbled,photos}') = 'object'
      then new.data #> '{scribbled,photos}' else '{}'::jsonb end)
  loop
    if not uses_named_photos and item.src not like prefix || '%' then continue; end if;
    if not coalesce(uses_named_photos, false) or item.src is null
      or item.slot not in ('storyPortrait', 'storyDetail', 'galleryPortrait', 'gallerySunset', 'galleryHands')
      or item.src !~ '^https://media[.]yugma[.]invalid/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
      raise exception 'Invalid private scrapbook photo reference' using errcode = '23514';
    end if;
    if not exists (
      select 1 from public.assets a
      where a.id = substring(item.src from length(prefix) + 1)::uuid
        and a.invitation_id = new.id and a.owner_id = new.owner_id
        and a.media_type = 'image/webp'
        and a.object_key = 'draft-media/' || new.id::text || '/' || a.id::text
    ) then
      raise exception 'Invalid private scrapbook photo reference' using errcode = '23514';
    end if;
  end loop;
  return new;
end
$$;

-- Honour verified purchases across the catalogue, including historic receipts.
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
        or (t.registry_key in ('noor','scribbled-with-love','vow-in-velvet','the-terrace',
          'temple-vows','nayanakavya','mazha')
          and (invitation.status = 'published' or (t.status = 'active' and t.draft_eligible))))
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

-- Process verified provider evidence against the recorded order and its price.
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
    where o.invitation_id = target_invitation and o.gateway_order_id = p_order_id
      and (p_owner_id is null or o.owner_id = p_owner_id)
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

-- Service-only guest data. Use the mode-bound entitlement to resolve every
-- photo, and return storage locators only to the application server.
create function public.get_checkout_guest_content(p_slug text, p_mode text)
returns table (content jsonb, media jsonb)
language sql stable set search_path = '' as $$
  select p.data || jsonb_strip_nulls(jsonb_build_object(
    'events', i.data->'events',
    'scribbled', case when p.registry_key in ('scribbled-with-love', 'vow-in-velvet')
      then (i.data->'scribbled') - 'photos' end,
    'terrace', case when p.registry_key = 'the-terrace' then i.data->'terrace' end,
    'entreNous', case when p.registry_key = 'nayanakavya' then (i.data->'entreNous') - 'photos' end,
    'mazha', case when p.registry_key = 'mazha' then i.data->'mazha' end,
    'noor', case when p.registry_key = 'noor' then i.data->'noor' end,
    'temple', case when p.registry_key = 'temple-vows' then i.data->'temple' end
  )), (
    select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'slot', image.slot, 'draftId', i.id, 'assetId', a.asset_id, 'bytes', a.size_bytes,
      'alt', yugma_private.public_text(image.photo->'alt'),
      'caption', yugma_private.public_text(image.photo->'caption'),
      'focalPosition', case when jsonb_typeof(image.photo->'focalPosition') = 'object'
        then jsonb_build_object('x', image.photo#>'{focalPosition,x}', 'y', image.photo#>'{focalPosition,y}') end
    )) order by image.ordinal, image.slot), '[]'::jsonb)
    from (
      select case when p.registry_key = 'noor' then 'noor-' else 'gallery-' end
        || (gallery.ordinal - 1) as slot, gallery.photo, gallery.ordinal
      from jsonb_array_elements(case when p.registry_key in ('noor','temple-vows','mazha')
          and jsonb_typeof(i.data->'gallery') = 'array' then i.data->'gallery' else '[]'::jsonb end)
        with ordinality as gallery(photo, ordinal)
      union all
      select named.slot, named.photo, 0
      from jsonb_each(case
        when p.registry_key in ('scribbled-with-love','the-terrace','vow-in-velvet')
          and jsonb_typeof(i.data#>'{scribbled,photos}') = 'object' then i.data#>'{scribbled,photos}'
        when p.registry_key = 'nayanakavya' and jsonb_typeof(i.data#>'{entreNous,photos}') = 'object'
          then i.data#>'{entreNous,photos}'
        else '{}'::jsonb end) named(slot, photo)
      where (p.registry_key = 'nayanakavya' and named.slot in ('partnerOneEyes','partnerTwoEyes',
          'partnerOnePortrait','partnerTwoPortrait','gallerySea','galleryTogether','galleryFlowers'))
        or (p.registry_key in ('scribbled-with-love','the-terrace','vow-in-velvet')
          and named.slot in ('storyPortrait','storyDetail','galleryPortrait','gallerySunset','galleryHands'))
    ) image
    cross join lateral yugma_private.staged_public_cover(i.id, i.owner_id, image.photo->>'src') a
  )
  from public.get_checkout_publication(p_slug, p_mode) p
  join public.invitations i on i.share_slug = p_slug
  where p.registry_key in ('noor','scribbled-with-love','vow-in-velvet','the-terrace',
    'temple-vows','nayanakavya','mazha');
$$;

create or replace function public.checkout_rsvp_is_open(p_slug text, p_mode text)
returns boolean language sql stable set search_path = '' as $$
  select exists (
    select 1 from public.get_checkout_publication(p_slug, p_mode) p
    join public.invitations i on i.share_slug = p_slug
    where p.registry_key in ('noor','scribbled-with-love','mazha','nayanakavya')
      and i.data#>'{rsvp,enabled}' = 'true'::jsonb
  );
$$;

revoke all on function public.get_checkout_guest_content(text,text) from public, anon, authenticated;
grant execute on function public.get_checkout_guest_content(text,text) to service_role;
