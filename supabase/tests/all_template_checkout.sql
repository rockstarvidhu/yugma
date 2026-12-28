begin;

do $$
declare
  owner_id uuid := gen_random_uuid();
  other_id uuid := gen_random_uuid();
  template_key text;
  slot text;
  has_rsvp boolean;
  payment_mode text;
  other_mode text;
  slug text;
  gateway_order text;
  gateway_payment text;
  fixture_price integer;
  draft uuid;
  photo_id uuid;
  song uuid;
  order_row record;
  details jsonb;
  photo jsonb;
  guest record;
  receipt record;
  base_data jsonb := '{
    "couple":{"partnerOne":"Fictional A","partnerTwo":"Fictional B"},
    "timeZone":"Asia/Kolkata",
    "events":[{"id":"wedding","title":"Wedding","startsAt":"2028-03-12T10:00:00+05:30",
      "venue":{"name":"Fictional Hall","address":"Kochi","arrivalNote":"South entrance"}}],
    "rsvp":{"enabled":true}
  }';
begin
  base_data:=replace(base_data::text,'2028-03-12',((statement_timestamp() at time zone 'Asia/Kolkata')::date+30)::text)::jsonb;
  insert into auth.users (id, email, email_confirmed_at)
    values (owner_id, 'buyer@example.invalid', now()), (other_id, null, null);

  for template_key, slot, has_rsvp, payment_mode, fixture_price in values
    ('the-long-way', 'gallery-0', true, 'test', 129900),
    ('kalyani', 'childhoodOne', true, 'test', 129900),
    ('noor', 'noor-0', true, 'test', 169900),
    ('scribbled-with-love', 'storyPortrait', true, 'live', 169900),
    ('vow-in-velvet', 'galleryPortrait', true, 'live', 129900),
    ('the-terrace', 'storyPortrait', true, 'test', 129900),
    ('temple-vows', 'gallery-0', true, 'live', 129900),
    ('nayanakavya', 'partnerOnePortrait', true, 'live', 129900),
    ('mazha', 'gallery-0', true, 'live', 169900),
    ('all-of-us', 'gallery-0', true, 'live', 169900),
    ('wedding-gazette', 'gallery-0', true, 'test', 149900),
    ('after-hours', 'gallery-0', true, 'test', 149900),
    ('under-the-same-sky', 'gallery-0', true, 'test', 179900),
    ('wedding-issue', 'gallery-0', true, 'live', 149900),
    ('contact-sheet', 'gallery-0', true, 'live', 149900),
    ('baptism', 'gallery-0', true, 'test', 129900)
  loop
    slug := 'catalogue-fixture-' || template_key;
    other_mode := case payment_mode when 'test' then 'live' else 'test' end;
    gateway_order := 'order_Catalogue' || replace(template_key, '-', '');
    gateway_payment := 'pay_Catalogue' || replace(template_key, '-', '');

    if not exists (select 1 from public.templates where registry_key = template_key
      and status='active' and draft_eligible and price_in_paise=fixture_price and currency='INR')
    then raise exception '%: launch catalogue mismatch', template_key; end if;
    select id into strict draft from public.create_private_draft(owner_id, template_key, '{}');
    song := gen_random_uuid();
    if public.reserve_invitation_music(other_id,draft,song,4096) <> 'missing'
      or public.reserve_invitation_music(owner_id,draft,song,4096) <> 'reserved' then
      raise exception 'Incorrect audio reservation ownership';
    end if;
    if not public.finish_invitation_music(owner_id,draft,song)
      or exists(select from public.get_owner_music(other_id,draft,song)) then
      raise exception 'Incorrect audio upload access';
    end if;
    photo_id := gen_random_uuid();
    if public.reserve_draft_media(owner_id, draft, photo_id, 'image/webp', 40) <> 'reserved'
      or not public.register_draft_media(owner_id, draft, photo_id, 20, 30, 50) then
      raise exception '%: could not register owned photo', template_key;
    end if;
    photo := jsonb_build_object('src', 'https://media.yugma.invalid/' || photo_id, 'alt', 'Fictional photo');
    details := case
      when template_key = 'nayanakavya' then jsonb_build_object('entreNous',
        jsonb_build_object('story', 'Our story', 'photos', jsonb_build_object(slot, photo)))
      when template_key = 'baptism' then jsonb_build_object(
        'babyName', 'Fictional Child', 'baptismChild', 'son',
        'baptismCopy', jsonb_build_object('heroLine', 'of our little son', 'privateField', 'do not publish'),
        'welcomeNote', 'A message from the parents', 'closingNote', 'See you at the baptism',
        'coverImage', photo, 'gallery', jsonb_build_array(photo))
      when template_key = 'the-long-way' then jsonb_build_object('gallery', jsonb_build_array(photo || jsonb_build_object('position',1)))
      when template_key in ('noor','temple-vows','mazha','all-of-us','contact-sheet','wedding-issue','wedding-gazette','after-hours','under-the-same-sky') then jsonb_build_object('gallery', jsonb_build_array(photo))
      else jsonb_build_object('scribbled', jsonb_build_object('announcement', 'We are getting married',
        'photos', jsonb_build_object(slot, photo)))
      end;

    if template_key in ('after-hours','wedding-gazette') then
      details := details || jsonb_build_object('showCountdown',false);
    end if;
    if template_key = 'wedding-issue' then
      begin
        perform public.save_private_draft(owner_id, draft, 1, base_data || details ||
          jsonb_build_object('issueVenue', jsonb_build_object('src','https://media.yugma.invalid/' || gen_random_uuid())));
        raise exception 'Unowned venue photo accepted';
      exception when check_violation then
        if sqlerrm <> 'Invalid private venue reference' then raise; end if;
      end;
      details := details || jsonb_build_object('showVenueImage',true,'issueVenue',photo);
    end if;
    details := details || jsonb_build_object('music',
      jsonb_build_object('enabled',true,'useUpload',true,'uploadId',song));
    perform public.save_private_draft(owner_id, draft, 1, base_data || details);
    if exists(select from public.get_guest_music(slug,payment_mode)) then raise exception 'Unpublished track'; end if;
    if exists (select 1 from public.reserve_razorpay_order(other_id, draft, payment_mode))
      or public.publish_checkout_invitation(owner_id, draft, 2, 'Invitation', slug, payment_mode) <> 'unpaid'
      or exists (select 1 from public.get_checkout_guest_content(slug, payment_mode)) then
      raise exception '%: incorrect owner or entitlement before payment', template_key;
    end if;
    select * into strict order_row from public.reserve_razorpay_order(owner_id, draft, payment_mode);
    if order_row.amount_paise <> fixture_price or order_row.currency <> 'INR'
      or exists (select 1 from public.reserve_razorpay_order(owner_id, draft, other_mode)) then
      raise exception '%: incorrect registered price or payment-mode isolation', template_key;
    end if;
    update public.orders set status = 'test_created', gateway_order_id = gateway_order,
      reservation_token = null, reservation_expires_at = null where id = order_row.id;

    if exists (select 1 from public.claim_payment_receipt(order_row.id)) then
      raise exception '%: queued a receipt before capture', template_key;
    end if;

    if public.record_razorpay_test_payment(gateway_order, gateway_payment, fixture_price, 'INR',
      'captured', owner_id, null) <> 'verified'
      or public.publish_checkout_invitation(owner_id, draft, 2, 'Invitation', slug, other_mode) <> 'unpaid'
      or public.publish_checkout_invitation(owner_id, draft, 2, 'Invitation', slug, payment_mode) <> 'published' then
      raise exception '%: verified payment did not publish in its own mode', template_key;
    end if;

    select * into receipt from public.claim_payment_receipt(order_row.id);
    if payment_mode = 'live' then
      if receipt.recipient is distinct from 'buyer@example.invalid'
        or receipt.amount_paise is distinct from fixture_price
        or receipt.payment_reference is distinct from gateway_payment
        or exists (select 1 from public.claim_payment_receipt(order_row.id)) then
        raise exception '%: missing, incorrect or concurrently claimable receipt', template_key;
      end if;
      update yugma_private.payment_receipts set next_attempt_at = statement_timestamp() - interval '1 minute'
        where order_id = order_row.id;
      perform 1 from public.claim_payment_receipt(order_row.id);
      if not found then raise exception '%: failed receipt could not retry', template_key; end if;
      perform public.complete_payment_receipt(order_row.id, 'provider-fixture-' || template_key);
      if exists (select 1 from public.claim_payment_receipt(order_row.id)) then
        raise exception '%: sent receipt could be claimed again', template_key;
      end if;
    elsif receipt.order_id is not null then
      raise exception '%: Test Mode must not email the buyer', template_key;
    end if;

    select * into strict guest from public.get_checkout_guest_content(slug, payment_mode);
    if guest.content#>'{music,useUpload}' is distinct from 'true'::jsonb
      or guest.content::text like '%'||song::text||'%'
      or not exists(select from public.get_guest_music(slug,payment_mode) where track_id=song)
      or exists(select from public.get_guest_music(slug,other_mode)) then
      raise exception '%: incorrect guest audio', template_key;
    end if;
    if (template_key in ('after-hours','wedding-gazette') and guest.content->'showCountdown' is distinct from 'false'::jsonb)
      or guest.content#>>'{events,0,venue,arrivalNote}' is distinct from 'South entrance'
      or guest.content::text like '%media.yugma.invalid%'
      or (template_key = 'the-long-way' and guest.media#>>'{0,position}' is distinct from '1')
      or guest.media#>>'{0,slot}' is distinct from slot
      or (slot is not null and guest.media#>>'{0,assetId}' is distinct from photo_id::text)
      or (slot is null and guest.media is distinct from '[]'::jsonb)
      or exists (select 1 from public.get_checkout_guest_content(slug, other_mode))
      or public.checkout_rsvp_is_open(slug, payment_mode) is distinct from has_rsvp
      or public.checkout_rsvp_is_open(slug, other_mode) then
      raise exception '%: incorrect guest content, photos or RSVP', template_key;
    end if;
    if public.record_checkout_rsvp(slug, gen_random_uuid(), 'Fixture', 2, 'Owner only', payment_mode) <> 'saved'
       or public.record_checkout_rsvp(slug, gen_random_uuid(), 'Private', 0, null, other_mode) <> 'closed' then
      raise exception '%: incorrect RSVP submission permissions', template_key;
    end if;

    if template_key = 'wedding-issue' and (
        guest.content->>'showVenueImage' is distinct from 'true'
        or guest.media#>>'{1,slot}' is distinct from 'issueVenue'
        or guest.media#>>'{1,assetId}' is distinct from photo_id::text) then
      raise exception 'Missing dedicated venue image';
    end if;
    if template_key = 'baptism' and (
      guest.content->>'babyName' is distinct from 'Fictional Child'
      or guest.content->>'baptismChild' is distinct from 'son'
      or guest.content#>>'{baptismCopy,heroLine}' is distinct from 'of our little son'
      or guest.content#>'{baptismCopy,privateField}' is not null
      or guest.content->>'welcomeNote' is distinct from 'A message from the parents'
      or guest.content->>'closingNote' is distinct from 'See you at the baptism'
      or not exists (select 1 from public.get_checkout_publication(slug, payment_mode)
        where cover_asset_id = photo_id)
    ) then
      raise exception 'Baptism lost saved copy or the cover at publication';
    end if;

    if public.record_razorpay_test_payment(gateway_order, gateway_payment, fixture_price, 'INR',
      'revoked', null, 'refund_catalogue_' || gateway_payment) <> 'revoked' then
      raise exception '%: refund did not revoke entitlement', template_key;
    end if;
    if exists (select 1 from public.get_checkout_guest_content(slug, payment_mode))
      or exists(select from public.get_guest_music(slug,payment_mode))
      or public.checkout_rsvp_is_open(slug, payment_mode) then
      raise exception '%: revoked payment still grants guest access', template_key;
    end if;
    -- Move just this synthetic deadline in the disposable test database.
    if template_key='baptism' then
      if public.purge_due_wedding(draft) is not null then raise exception 'Non-wedding removed'; end if;
    else
      alter table public.invitations disable trigger invitations_wedding_window;
      update public.invitations set wedding_expires_at=statement_timestamp() where id=draft;
      alter table public.invitations enable trigger invitations_wedding_window;
      if public.purge_due_wedding(draft) is distinct from draft then raise exception '%: purge failed',template_key; end if;
      if exists(select from yugma_private.invitation_music where draft_id=draft)
        or exists(select from public.assets where invitation_id=draft)
        or not exists(select from public.invitations where id=draft and data='{}' and share_slug is null)
        or not exists(select from public.orders where id=order_row.id)
        then raise exception '%: cleanup or financial retention failed',template_key; end if;
    end if;
  end loop;

  if has_function_privilege('anon', 'public.get_checkout_guest_content(text,text)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.get_checkout_guest_content(text,text)', 'EXECUTE')
    or not has_function_privilege('service_role', 'public.get_checkout_guest_content(text,text)', 'EXECUTE') then
    raise exception 'Incorrect permissions for the guest projection';
  end if;
end
$$;

do $$
declare
  buyer uuid := gen_random_uuid();
  draft uuid;
  order_id uuid;
  slug constant text := 'expired-guest-fixture';
  invitation constant jsonb := '{"couple":{"partnerOne":"Fictional A","partnerTwo":"Fictional B"},
    "timeZone":"Asia/Kolkata","noor":{"mainEventId":"nikah"},"rsvp":{"enabled":true},"events":[
      {"id":"reception","title":"Reception","startsAt":"2090-01-01T11:00:00Z", "motif":"wedding-rings",
        "venue":{"name":"Fictional Hall","address":"Kochi"}},
      {"id":"nikah","title":"Nikah","startsAt":"2020-01-31T19:30:00Z",
        "venue":{"name":"Fictional Hall","address":"Kochi"}}]}';
begin
  if yugma_private.guest_link_expiry('noor', invitation) is distinct from '2020-04-30T18:30:00Z'::timestamptz
    or yugma_private.guest_link_expiry('the-terrace', '{"timeZone":"Asia/Kolkata","events":[
      {"startsAt":"2028-01-31T10:00:00+05:30","motif":"wedding-rings"}]}')
      is distinct from '2028-04-29T18:30:00Z'::timestamptz then
    raise exception 'Expiry must use the main wedding date, its local time zone and calendar month end';
  end if;
  if has_function_privilege('anon', 'public.claim_payment_receipt(uuid)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.complete_payment_receipt(uuid,text)', 'EXECUTE') then
    raise exception 'Payment receipt processing must be server-only';
  end if;

  insert into auth.users (id) values (buyer);
  update public.templates set status = 'active', draft_eligible = true where registry_key = 'noor';
  select id into strict draft from public.create_private_draft(buyer, 'noor', '{}');
  perform public.save_private_draft(buyer, draft, 1, replace(invitation::text,'2020-01-31',((statement_timestamp() at time zone 'Asia/Kolkata')::date+30)::text)::jsonb);
  select id into strict order_id from public.reserve_razorpay_order(buyer, draft, 'test');
  update public.orders set status = 'test_created', gateway_order_id = 'order_ExpiredGuestFixture',
    reservation_token = null, reservation_expires_at = null where id = order_id;
  if public.record_razorpay_test_payment('order_ExpiredGuestFixture', 'pay_ExpiredGuestFixture', 169900,
      'INR', 'captured', buyer, null) <> 'verified'
    or public.publish_checkout_invitation(buyer, draft, 2, 'Invitation', slug, 'test') <> 'published' then
    raise exception 'Could not create the expired paid invitation';
  end if;
  -- Simulate the clock passing on this synthetic row within the rolled-back CI transaction.
  alter table public.invitations disable trigger invitations_wedding_window;
  update public.invitations set wedding_expires_at=statement_timestamp() where id=draft;
  alter table public.invitations enable trigger invitations_wedding_window;
  if exists (select 1 from public.get_checkout_publication(slug, 'test'))
    or exists (select 1 from public.get_checkout_guest_content(slug, 'test'))
    or public.checkout_rsvp_is_open(slug, 'test')
    or exists (select 1 from public.list_checkout_publications(buyer, 'test', draft)) then
    raise exception 'Expired links must hide guest content, media and RSVP and remove the owner listing';
  end if;
end
$$;

rollback;
