begin;

do $$
declare
  buyer uuid := gen_random_uuid();
  other_buyer uuid := gen_random_uuid();
  draft uuid;
  other_draft uuid;
  photo_id uuid := gen_random_uuid();
  slug constant text := 'vaathil-fixture';
  fixture_price constant integer := 100;
  order_row record;
  guest record;
  payload jsonb := '{
    "hosts":["Fictional Host"], "timeZone":"Asia/Kolkata", "rsvp":{"enabled":true},
    "vaathil":{"title":"Opening Our Home","photoFit":"cover","privateField":"excluded"},
    "events":[{"id":"housewarming","venue":{"address":"Fictional address","internalField":"excluded"}}]
  }';
begin
  if not exists (select 1 from public.templates where registry_key = 'vaathil'
    and status = 'demo' and draft_eligible and price_in_paise is null) then
    raise exception 'Vaathil must begin as an unpriced demo with private drafts';
  end if;
  insert into auth.users (id) values (buyer), (other_buyer);
  select d.id into strict draft from public.create_private_draft(buyer, 'vaathil', '{}') d;
  select d.id into strict other_draft from public.create_private_draft(other_buyer, 'vaathil', '{}') d;
  if exists (select 1 from public.reserve_razorpay_order(buyer, draft, 'test'))
    or public.publish_checkout_invitation(buyer, draft, 1, 'Invitation', slug, 'test') <> 'unpaid' then
    raise exception 'Unpriced or unpaid Vaathil draft acquired checkout entitlement';
  end if;

  if public.reserve_draft_media(buyer, draft, photo_id, 'image/jpeg', 50) <> 'reserved'
    or not public.register_draft_media(buyer, draft, photo_id, 20, 30, 40) then
    raise exception 'Owned Vaathil cover reservation failed';
  end if;
  payload := jsonb_set(payload, '{events,0,startsAt}',
    to_jsonb(to_char(current_date + 30, 'YYYY-MM-DD') || 'T12:00:00+05:30'));
  payload := payload || jsonb_build_object('coverImage', jsonb_build_object(
    'src', 'https://media.yugma.invalid/' || photo_id, 'alt', 'Fictional photo',
    'focalPosition', jsonb_build_object('x', 0.25, 'y', 0.75)));
  if not exists (select 1 from public.save_private_draft(buyer, draft, 1, payload) d where d.data = payload and d.version = 2) then
    raise exception 'Vaathil draft did not persist';
  end if;
  begin
    perform public.save_private_draft(other_buyer, other_draft, 1, payload);
    raise exception 'Vaathil accepted another owner’s media';
  exception when check_violation then
    if sqlerrm <> 'Invalid private cover reference' then raise; end if;
  end;
  begin
    perform public.save_private_draft(buyer, draft, 2,
      jsonb_set(payload, '{coverImage,src}', '"https://example.test/photo.webp"'));
    raise exception 'Vaathil accepted an external private cover';
  exception when check_violation then
    if sqlerrm <> 'Invalid private cover reference' then raise; end if;
  end;

  -- Enable only a disposable, rolled-back test product to exercise the paid path.
  update public.templates set status = 'active', price_in_paise = fixture_price
    where registry_key = 'vaathil';
  select * into strict order_row from public.reserve_razorpay_order(buyer, draft, 'test');
  if order_row.amount_paise <> fixture_price then raise exception 'Wrong server price'; end if;
  update public.orders set status = 'test_created', gateway_order_id = 'order_VaathilFixture',
    reservation_token = null, reservation_expires_at = null where id = order_row.id;
  if public.record_razorpay_test_payment('order_VaathilFixture','pay_VaathilFixture',fixture_price,'INR',
      'captured',buyer,null) <> 'verified'
    or public.publish_checkout_invitation(other_buyer,draft,2,'Invitation',slug,'test') <> 'missing'
    or public.publish_checkout_invitation(buyer,draft,2,'Invitation',slug,'live') <> 'unpaid'
    or public.publish_checkout_invitation(buyer,draft,2,'Invitation',slug,'test') <> 'published' then
    raise exception 'Vaathil did not preserve owner and payment-mode gates';
  end if;

  select * into strict guest from public.get_checkout_guest_content(slug,'test');
  if guest.content#>>'{vaathil,title}' is distinct from 'Opening Our Home'
    or guest.content#>>'{vaathil,photoFit}' is distinct from 'cover'
    or guest.content#>>'{hosts,0}' is distinct from 'Fictional Host'
    or guest.content ? 'couple' or guest.content ? 'coverImage'
    or guest.content::text like '%excluded%'
    or guest.media <> '[]'::jsonb
    or not exists (select 1 from public.get_checkout_publication(slug,'test')
      where cover_asset_id = photo_id and cover#>>'{focalPosition,x}' = '0.25')
    or exists (select 1 from public.get_checkout_guest_content(slug,'live')) then
    raise exception 'Vaathil incorrectly projected public content or cover';
  end if;
  if public.checkout_rsvp_is_open(slug,'live')
    or public.record_checkout_rsvp(slug,gen_random_uuid(),'Fixture Guest',1,null,'test') <> 'saved' then
    raise exception 'Vaathil RSVP did not respect the active guest publication';
  end if;
  perform public.save_private_draft(other_buyer, other_draft, 1,
    jsonb_set(payload - 'coverImage','{rsvp,enabled}','false'));
  select * into strict order_row from public.reserve_razorpay_order(other_buyer, other_draft, 'test');
  update public.orders set status = 'test_created', gateway_order_id = 'order_VaathilWithoutRsvp',
    reservation_token = null, reservation_expires_at = null where id = order_row.id;
  if public.record_razorpay_test_payment('order_VaathilWithoutRsvp','pay_VaathilWithoutRsvp',fixture_price,'INR',
      'captured',other_buyer,null) <> 'verified'
    or public.publish_checkout_invitation(other_buyer,other_draft,2,'Invitation','vaathil-no-rsvp','test') <> 'published'
    or public.checkout_rsvp_is_open('vaathil-no-rsvp','test')
    or public.record_checkout_rsvp('vaathil-no-rsvp',gen_random_uuid(),'Other Fixture Guest',1,null,'test') <> 'closed' then
    raise exception 'Vaathil accepted a response when RSVP was disabled';
  end if;

  perform set_config('request.jwt.claim.sub',other_buyer::text,true);
  set local role authenticated;
  if exists (select 1 from public.invitations where id = draft)
    or exists (select 1 from public.assets where id = photo_id)
    or exists (select 1 from public.invitation_test_rsvps where invitation_id = draft) then
    raise exception 'Vaathil exposed a private record to another account';
  end if;
end
$$;

rollback;
