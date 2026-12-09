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
  fixture_price integer := 219900;
  draft uuid;
  photo_id uuid;
  order_row record;
  details jsonb;
  photo jsonb;
  guest record;
  base_data constant jsonb := '{
    "couple":{"partnerOne":"Fictional A","partnerTwo":"Fictional B"},
    "timeZone":"Asia/Kolkata",
    "events":[{"id":"wedding","title":"Wedding","startsAt":"2028-03-12T10:00:00+05:30",
      "venue":{"name":"Fictional Hall","address":"Kochi","arrivalNote":"South entrance"}}],
    "rsvp":{"enabled":true}
  }';
begin
  insert into auth.users (id) values (owner_id), (other_id);

  for template_key, slot, has_rsvp, payment_mode in values
    ('noor', 'noor-0', true, 'test'),
    ('scribbled-with-love', 'storyPortrait', true, 'live'),
    ('vow-in-velvet', 'galleryPortrait', false, 'live'),
    ('the-terrace', 'storyPortrait', false, 'test'),
    ('temple-vows', 'gallery-0', false, 'live'),
    ('nayanakavya', 'partnerOnePortrait', true, 'live'),
    ('mazha', 'gallery-0', true, 'live')
  loop
    fixture_price := fixture_price + 100;
    slug := 'catalogue-fixture-' || template_key;
    other_mode := case payment_mode when 'test' then 'live' else 'test' end;
    gateway_order := 'order_Catalogue' || fixture_price;
    gateway_payment := 'pay_Catalogue' || fixture_price;

    update public.templates set status = 'active', draft_eligible = true,
      price_in_paise = fixture_price where registry_key = template_key;
    select id into strict draft from public.create_private_draft(owner_id, template_key, '{}');
    photo_id := gen_random_uuid();
    if public.reserve_draft_media(owner_id, draft, photo_id, 'image/webp', 40) <> 'reserved'
      or not public.register_draft_media(owner_id, draft, photo_id, 20, 30, 50) then
      raise exception '%: could not register owned photo', template_key;
    end if;
    photo := jsonb_build_object('src', 'https://media.yugma.invalid/' || photo_id, 'alt', 'Fictional photo');
    details := case
      when template_key = 'nayanakavya' then jsonb_build_object('entreNous',
        jsonb_build_object('story', 'Our story', 'photos', jsonb_build_object(slot, photo)))
      when template_key in ('noor','temple-vows','mazha') then jsonb_build_object('gallery', jsonb_build_array(photo))
      else jsonb_build_object('scribbled', jsonb_build_object('announcement', 'We are getting married',
        'photos', jsonb_build_object(slot, photo)))
      end;

    perform public.save_private_draft(owner_id, draft, 1, base_data || details);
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

    if public.record_razorpay_test_payment(gateway_order, gateway_payment, fixture_price, 'INR',
      'captured', owner_id, null) <> 'verified'
      or public.publish_checkout_invitation(owner_id, draft, 2, 'Invitation', slug, other_mode) <> 'unpaid'
      or public.publish_checkout_invitation(owner_id, draft, 2, 'Invitation', slug, payment_mode) <> 'published' then
      raise exception '%: verified payment did not publish in its own mode', template_key;
    end if;

    select * into strict guest from public.get_checkout_guest_content(slug, payment_mode);
    if guest.content#>>'{events,0,venue,arrivalNote}' is distinct from 'South entrance'
      or guest.content::text like '%media.yugma.invalid%'
      or guest.media#>>'{0,slot}' is distinct from slot
      or guest.media#>>'{0,assetId}' is distinct from photo_id::text
      or exists (select 1 from public.get_checkout_guest_content(slug, other_mode))
      or public.checkout_rsvp_is_open(slug, payment_mode) is distinct from has_rsvp
      or public.checkout_rsvp_is_open(slug, other_mode) then
      raise exception '%: incorrect guest content, photos or RSVP', template_key;
    end if;

    if public.record_razorpay_test_payment(gateway_order, gateway_payment, fixture_price, 'INR',
      'revoked', null, 'refund_catalogue_' || fixture_price) <> 'revoked' then
      raise exception '%: refund did not revoke entitlement', template_key;
    end if;
    if exists (select 1 from public.get_checkout_guest_content(slug, payment_mode))
      or public.checkout_rsvp_is_open(slug, payment_mode) then
      raise exception '%: revoked payment still grants guest access', template_key;
    end if;
  end loop;

  if has_function_privilege('anon', 'public.get_checkout_guest_content(text,text)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.get_checkout_guest_content(text,text)', 'EXECUTE')
    or not has_function_privilege('service_role', 'public.get_checkout_guest_content(text,text)', 'EXECUTE') then
    raise exception 'Incorrect permissions for the guest projection';
  end if;
end
$$;

rollback;
