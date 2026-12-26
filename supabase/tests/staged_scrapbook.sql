begin;
insert into auth.users(id) values ('ee000000-0000-4000-8000-000000000001'), ('ee000000-0000-4000-8000-000000000002');
update public.templates set status='demo', draft_eligible=true where registry_key='scribbled-with-love';

-- Seed an isolated test receipt to exercise guest and RSVP reads downstream.
-- The checkout and publish RPCs must still reject an unreleased design.
do $$
declare
  owner constant uuid := 'ee000000-0000-4000-8000-000000000001';
  target uuid;
  live_target uuid;
  asset constant uuid := 'ee000000-0000-4000-8000-000000000003';
  idempotency constant uuid := 'ee000000-0000-4000-8000-000000000004';
  contents jsonb := '{
    "couple":{"partnerOne":"Demo","partnerTwo":"Hosts"},
    "timeZone":"Asia/Kolkata",
    "rsvp":{"enabled":true},
    "music":{"enabled":false},
    "events":[{"id":"night","title":"Dinner","startsAt":"2028-01-01T22:00:00+05:30","endsAt":"2028-01-02T01:00:00+05:30","motif":"welcome-dinner","venue":{"name":"Garden","address":"Fictional lane","arrivalNote":"Side entrance","coordinates":{"latitude":1,"longitude":2}}}],
    "scribbled":{"heroMode":"photo","storyHeading":"Fictional history","photos":{"storyPortrait":{"src":"https://media.yugma.invalid/ee000000-0000-4000-8000-000000000003","alt":"Fictional photograph","caption":"First portrait","focalPosition":{"x":0.4,"y":0.6}}}}
  }'::jsonb;
  guest jsonb;
  photos jsonb;
begin
  contents:=replace(replace(contents::text,'2028-01-01',((statement_timestamp() at time zone 'Asia/Kolkata')::date+30)::text),'2028-01-02',((statement_timestamp() at time zone 'Asia/Kolkata')::date+31)::text)::jsonb;
  select d.id into strict target from public.create_private_draft(owner,'scribbled-with-love','{}') d;
  if public.reserve_draft_media(owner,target,asset,'image/png',40) <> 'reserved'
    or not public.register_draft_media(owner,target,asset,20,20,60) then raise exception 'Failed fixture asset setup'; end if;
  perform public.save_private_draft(owner,target,1,contents);
  if public.publish_test_invitation(owner,target,2,'Fictional wedding','scrapbook-fixture') not in ('missing','unpaid')
    or public.record_test_rsvp('scrapbook-fixture',idempotency,'Guest',1,null) <> 'closed'
    or exists(select 1 from public.get_test_scrapbook('scrapbook-fixture'))
  then raise exception 'Unpaid draft bypassed publication gates'; end if;
  insert into public.orders(invitation_id,owner_id,template_id,amount_paise,gateway_order_id,gateway_payment_id,status,test_entitlement,verified_at)
    select i.id, i.owner_id, i.template_id, 100, 'order_ScrapbookFixture','pay_ScrapbookFixture','test_verified','active',clock_timestamp()
    from public.invitations i where i.id=target;
  if public.publish_test_invitation(owner,target,2,'Fictional wedding','scrapbook-fixture') = 'published'
    then raise exception 'Scribbled publish eligibility changed'; end if;
  update public.invitations set status='published',test_publication_title='Fictional wedding',share_slug='scrapbook-fixture',published_at=clock_timestamp()
    where id=target;
  if (select p.data #> '{music,enabled}' from public.get_test_publication('scrapbook-fixture') p)
      is distinct from 'false'::jsonb
    or yugma_private.project_guest_invitation(contents || '{"music":{"enabled":"false","src":"secret"}}'::jsonb) ? 'music'
    or yugma_private.project_guest_invitation(contents || '{"music":{"enabled":true,"src":"secret"}}'::jsonb)
       #> '{music,src}' is not null
  then raise exception 'Guest music projection must include only a boolean preference'; end if;
  -- A live-mode receipt uses the same legacy status values but must not
  -- enable the staged guest or RSVP paths.
  select d.id into strict live_target from public.create_private_draft(owner,'scribbled-with-love','{}') d;
  perform public.save_private_draft(owner,live_target,1,contents #- '{scribbled,photos}');
  insert into public.orders(invitation_id,owner_id,template_id,amount_paise,gateway_order_id,gateway_payment_id,status,test_entitlement,verified_at,payment_mode)
    select i.id, i.owner_id, i.template_id, 100, 'order_ScrapbookLiveFixture','pay_ScrapbookLiveFixture','test_verified','active',clock_timestamp(),'live'
    from public.invitations i where i.id=live_target;
  update public.invitations set status='published',test_publication_title='Live receipt fixture',share_slug='scrapbook-live-fixture',published_at=clock_timestamp()
    where id=live_target;
  if not exists(select 1 from public.get_checkout_publication('scrapbook-live-fixture','live'))
    or exists(select 1 from public.get_test_scrapbook('scrapbook-live-fixture'))
    or public.test_rsvp_is_open('scrapbook-live-fixture')
    or public.record_test_rsvp('scrapbook-live-fixture',gen_random_uuid(),'Guest',1,null) <> 'closed'
  then raise exception 'Staged guest data must require a Test Mode receipt'; end if;
  select s.content,s.media into strict guest,photos from public.get_test_scrapbook('scrapbook-fixture') s;
  if guest::text like '%yugma.invalid%' or guest::text like '%"photos"%'
    or guest #>> '{scribbled,storyHeading}' <> 'Fictional history'
    or guest #>> '{events,0,endsAt}' <> (((statement_timestamp() at time zone 'Asia/Kolkata')::date+31)::text||'T01:00:00+05:30')
    or guest #>> '{events,0,venue,arrivalNote}' <> 'Side entrance'
    or photos #>> '{0,slot}' <> 'storyPortrait'
  then raise exception 'Publication projection lost safe data or exposed a private media reference'; end if;
  if public.record_test_rsvp('scrapbook-fixture',idempotency,'Guest',2,'Hello') <> 'saved'
    then raise exception 'First eligible RSVP was rejected'; end if;
  if public.record_test_rsvp('scrapbook-fixture',idempotency,'Guest',2,'Hello') <> 'duplicate'
    then raise exception 'Identical retry should return duplicate'; end if;
  if public.record_test_rsvp('scrapbook-fixture',idempotency,'Someone else',1,null) <> 'conflict'
    or (select count(*) from public.invitation_test_rsvps where invitation_id=target) <> 1
  then raise exception 'RSVP idempotency conflict or row count failed'; end if;
  for n in 1..29 loop
    if public.record_test_rsvp('scrapbook-fixture',gen_random_uuid(),'Guest',0,null) <> 'saved'
    then raise exception 'First thirty test responses should be accepted'; end if;
  end loop;
  if public.record_test_rsvp('scrapbook-fixture',gen_random_uuid(),'Guest',0,null) <> 'limited'
    then raise exception 'Per-invitation rate limit failed'; end if;
  update public.orders set test_entitlement='suspended' where invitation_id=target;
  if exists(select 1 from public.get_test_scrapbook('scrapbook-fixture'))
    or public.record_test_rsvp('scrapbook-fixture',gen_random_uuid(),'Guest',4,null) <> 'closed'
  then raise exception 'Suspended payment left guest data or RSVP active'; end if;
end
$$;

set local role anon;
do $$ begin
  if has_table_privilege('public.invitation_test_rsvps','SELECT')
    or has_function_privilege('public.record_test_rsvp(text,uuid,text,integer,text)','EXECUTE')
    or has_function_privilege('public.get_test_scrapbook(text)','EXECUTE')
  then raise exception 'Anonymous direct guest access'; end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claims','{"sub":"ee000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$ begin
  if exists(select 1 from public.invitation_test_rsvps)
    or has_table_privilege('public.invitation_test_rsvps','INSERT')
    or has_table_privilege('public.invitation_test_rsvps','UPDATE')
  then raise exception 'Unauthorized response access'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"ee000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$ begin
  if (select count(*) from public.invitation_test_rsvps) <> 30 then raise exception 'Owner response review failed'; end if;
end $$;
rollback;
