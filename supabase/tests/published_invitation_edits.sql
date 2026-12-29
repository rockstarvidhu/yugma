-- Run on the seeded staging catalogue only. All fixture writes roll back.
do $test$
declare
  buyer uuid:=gen_random_uuid(); other_id uuid:=gen_random_uuid();
  d uuid; t record; original jsonb; edited jsonb; ver integer; link text;
  asset uuid; track uuid; n integer:=0; purchase jsonb; day date:=(now() at time zone 'Asia/Kolkata')::date+10;
begin
  if has_function_privilege('authenticated','public.edit_published_wedding(uuid,uuid,integer,jsonb,text)','execute')
    or has_function_privilege('anon','public.edit_published_wedding(uuid,uuid,integer,jsonb,text)','execute')
    then raise exception 'unexpected access'; end if;
  insert into auth.users(id) values(buyer),(other_id);
  for t in select id,registry_key from public.templates where status='active' and draft_eligible and registry_key not in ('baptism','afterglow') loop
    n:=n+1;
    asset:=gen_random_uuid(); track:=gen_random_uuid();
    original:=replace('{"couple":{"partnerOne":"Test","partnerTwo":"Pair"},"timeZone":"Asia/Kolkata","events":[{"id":"wedding","title":"Wedding","startsAt":"DATEHERET12:00:00+05:30","venue":{"name":"A","address":"B"}}],"rsvp":{"enabled":true}}','DATEHERE',day::text)::jsonb;
    select id into strict d from public.create_started_draft(buyer,t.registry_key,original,null);
    link:='edit-'||replace(d::text,'-','');
    insert into public.orders(invitation_id,owner_id,template_id,amount_paise,gateway_order_id,gateway_payment_id,status,test_entitlement,verified_at,payment_mode)
      values(d,buyer,t.id,100,'order_'||substr(link,6),'pay_'||substr(link,6),'test_verified','active',now(),'test');
    select to_jsonb(o) into purchase from public.orders o where invitation_id=d;
    update public.invitations set status='published',test_publication_title='Test & Pair',share_slug=link,published_at=now() where id=d returning version into ver;
    if public.record_checkout_rsvp(link,gen_random_uuid(),'Sample',1,null,'test') <> 'saved' then raise exception 'RSVP %',t.registry_key; end if;
    if public.reserve_draft_media(buyer,d,asset,'image/png',60)<>'reserved' or not public.register_draft_media(buyer,d,asset,20,20,60) then raise exception 'photo'; end if;
    if public.reserve_invitation_music(buyer,d,track,2000)<>'reserved' or not public.finish_invitation_music(buyer,d,track) then raise exception 'music'; end if;
    edited:=jsonb_set(jsonb_set(original,'{couple,partnerOne}','"Revised"'),'{events,0,venue,name}','"Venue"')||jsonb_build_object('music',jsonb_build_object('enabled',true,'useUpload',true,'uploadId',track));
    if t.registry_key='all-of-us' then edited:=edited||jsonb_build_object('coverImage',jsonb_build_object('alt','Test','src','https://media.yugma.invalid/'||asset::text)); end if;
    if public.edit_published_wedding(other_id,d,ver,edited,'test') or public.edit_published_wedding(buyer,d,ver,edited,'live') then raise exception 'isolation'; end if;
    set local role service_role;
    if not public.edit_published_wedding(buyer,d,ver,edited,'test') then raise exception 'save %',t.registry_key; end if;
    reset role;
    if public.edit_published_wedding(buyer,d,ver,original,'test') then raise exception 'stale'; end if;
    if not exists(select from public.get_checkout_publication(link,'test') where title='Revised & Pair' and (t.registry_key<>'all-of-us' or cover_asset_id=asset))
      or not exists(select from public.get_guest_music(link,'test')) or not exists(select from public.invitation_test_rsvps where invitation_id=d)
      or not exists(select from public.orders o where invitation_id=d and to_jsonb(o)=purchase) then raise exception 'history %',t.registry_key; end if;
    update public.orders set test_entitlement='suspended' where invitation_id=d;
    if public.edit_published_wedding(buyer,d,ver+1,original,'test') then raise exception 'suspended'; end if;
  end loop;
  if n<>15 then raise exception 'Unexpected templates %',n;end if;
  raise exception using errcode='Y0001',message='rollback test data';
exception when sqlstate 'Y0001' then null;
end $test$;
select '15 template checks passed' result;
