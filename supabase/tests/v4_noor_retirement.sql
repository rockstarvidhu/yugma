begin;

do $$
declare
  owner_id constant uuid := 'de100000-0000-4000-8000-000000000001';
  other_id constant uuid := 'de100000-0000-4000-8000-000000000002';
  gallery_id constant uuid := 'de100000-0000-4000-8000-000000000003';
  response_id constant uuid := 'de100000-0000-4000-8000-000000000004';
  draft uuid;
  legacy uuid;
  order_row record;
  data jsonb := '{
    "couple":{"partnerOne":"Fictional A","partnerTwo":"Fictional B"},
    "timeZone":"Asia/Kolkata",
    "events":[{"id":"nikah","title":"Nikah","arabicTitle":"النكاح","startsAt":"2028-03-12T10:00:00+05:30","motif":"wedding-rings",
      "venue":{"name":"Fictional hall","address":"Kochi","arrivalNote":"Side entrance"}}],
    "noor":{"partnerOneArabic":"زيد","partnerTwoArabic":"ليلى","showVerse":false,"privateMarker":"never project"},
    "rsvp":{"enabled":true}
  }';
  guest jsonb;
  media jsonb;
begin
  insert into auth.users(id) values (owner_id),(other_id);
  if exists(select 1 from public.templates where registry_key in ('afterglow','heirloom','noor') and draft_eligible)
    or exists(select 1 from public.create_private_draft(owner_id,'afterglow','{}'))
    or exists(select 1 from public.create_private_draft(owner_id,'heirloom','{}'))
    or exists(select 1 from public.create_private_draft(owner_id,'noor','{}'))
  then raise exception 'A retired or unreleased template allowed new drafts'; end if;

  insert into public.invitations(owner_id,template_id,data)
    select owner_id,t.id,data - 'noor' from public.templates t where t.registry_key='afterglow'
    returning id into legacy;
  if exists(select 1 from public.reserve_razorpay_order(owner_id,legacy,'test'))
  then raise exception 'Retired template allowed a new order'; end if;
  insert into public.orders(invitation_id, owner_id, template_id, amount_paise, gateway_order_id, gateway_payment_id, status, test_entitlement, verified_at)
    select i.id,i.owner_id,i.template_id,89900,'order_V4Legacy','pay_V4Legacy','test_verified','active',clock_timestamp()
    from public.invitations i where i.id=legacy;
  if public.publish_checkout_invitation(owner_id,legacy,1,'Owned legacy invite','v4-retired-existing','test') <> 'published'
  then raise exception 'Retirement blocked existing paid publication'; end if;
  if not exists(select 1 from public.get_checkout_publication('v4-retired-existing','test'))
  then raise exception 'Retirement hid an existing paid publication'; end if;

  if not exists (select 1 from public.templates
    where registry_key='noor' and status='demo' and not draft_eligible
      and price_in_paise=299900 and currency='INR')
  then raise exception 'Noor price is missing or commercial access was activated during migration'; end if;

  -- Simulate the operator's activation in this disposable transaction only.
  update public.templates set status='active',draft_eligible=true where registry_key='noor';
  select id into strict draft from public.create_private_draft(owner_id,'noor','{}');
  if public.reserve_draft_media(owner_id,draft,gallery_id,'image/webp',40) <> 'reserved'
    or not public.register_draft_media(owner_id,draft,gallery_id,20,30,50)
  then raise exception 'Noor gallery fixture storage registration failed'; end if;
  perform public.save_private_draft(owner_id,draft,1,data || jsonb_build_object('gallery',jsonb_build_array(jsonb_build_object(
    'src','https://media.yugma.invalid/' || gallery_id::text,'alt','Fictional gallery image','focalPosition','{"x":0.5,"y":0.4}'::jsonb))));
  if public.publish_checkout_invitation(owner_id,draft,2,'Noor fixture wedding','v4-noor-fixture','test') <> 'unpaid'
    or public.publish_checkout_invitation(other_id,draft,2,'Noor fixture wedding','v4-noor-fixture','test') <> 'missing'
    or exists(select 1 from public.reserve_razorpay_order(other_id,draft,'test'))
  then raise exception 'Noor entitlement or owner gate failed'; end if;
  select * into strict order_row from public.reserve_razorpay_order(owner_id,draft,'test');
  if order_row.amount_paise <> 299900 or order_row.currency <> 'INR'
  then raise exception 'Noor reservation did not use registered price'; end if;
  update public.orders set status='test_created', gateway_order_id='order_NoorV4',
    reservation_token=null,reservation_expires_at=null where id=order_row.id;
  if public.record_razorpay_test_payment('order_NoorV4','pay_NoorV4',299900,'INR','captured',owner_id,null) <> 'verified'
    or public.publish_checkout_invitation(owner_id,draft,2,'Noor fixture wedding','v4-noor-fixture','live') <> 'unpaid'
    or public.publish_checkout_invitation(owner_id,draft,2,'Noor fixture wedding','v4-noor-fixture','test') <> 'published'
  then raise exception 'Expected mode-bound verified Noor publication'; end if;

  select p.content,p.media into strict guest,media from public.get_noor_public_content('v4-noor-fixture','test') p;
  if guest#>>'{noor,partnerOneArabic}' <> 'زيد' or guest#>>'{events,0,arabicTitle}' <> 'النكاح'
    or guest::text like '%privateMarker%' or guest::text like '%yugma.invalid%'
    or media#>>'{0,alt}' <> 'Fictional gallery image' or jsonb_array_length(media) <> 1
    or exists(select 1 from public.get_noor_public_content('v4-noor-fixture','live'))
  then raise exception 'Noor guest projection lost fields or exposed unexpected data'; end if;
  if public.record_checkout_rsvp('v4-noor-fixture',response_id,'Guest Fictional',2,'See you there','live') <> 'closed'
    or public.record_checkout_rsvp('v4-noor-fixture',response_id,'Guest Fictional',2,'See you there','test') <> 'saved'
    or public.record_checkout_rsvp('v4-noor-fixture',response_id,'Guest Fictional',2,'See you there','test') <> 'duplicate'
    or public.record_checkout_rsvp('v4-noor-fixture',response_id,'Changed',3,null,'test') <> 'conflict'
  then raise exception 'Noor RSVP persistence, mode or idempotency failed'; end if;
  update public.orders set test_entitlement='suspended' where id=order_row.id;
  if exists(select 1 from public.get_noor_public_content('v4-noor-fixture','test'))
    or public.checkout_rsvp_is_open('v4-noor-fixture','test')
  then raise exception 'Noor content or RSVP survived a suspension'; end if;
end
$$;

set local role anon;
do $$ begin
  if has_function_privilege('public.get_noor_public_content(text,text)','EXECUTE')
    or has_function_privilege('public.record_checkout_rsvp(text,uuid,text,integer,text,text)','EXECUTE')
    or has_table_privilege('public.invitation_test_rsvps','SELECT')
  then raise exception 'Anonymous database access to scoped responses or gallery'; end if;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"de100000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$ begin
  if exists(select 1 from public.invitation_test_rsvps)
  then raise exception 'Cross-owner RSVP exposure'; end if;
end $$;
rollback;
