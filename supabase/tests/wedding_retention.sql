-- Disposable CI only. No Storage or HTTP calls. Move only synthetic deadlines inside this transaction.
begin;
do $$
declare
 buyer uuid:=gen_random_uuid(); other_buyer uuid:=gen_random_uuid(); target uuid; other_id uuid;
 asset uuid:=gen_random_uuid(); other_asset uuid:=gen_random_uuid(); invoice uuid; claim record;
 today date:=(statement_timestamp() at time zone 'Asia/Kolkata')::date;
 day date; link text:='retention-'||buyer; payload jsonb; bad date; notice uuid;
begin
 if has_function_privilege('authenticated','public.purge_due_wedding(uuid)','execute')
 or has_function_privilege('authenticated','public.claim_launch_reconciliation()','execute')
 or has_function_privilege('anon','public.launch_job_backlog()','execute')
 or has_function_privilege('anon','public.claim_wedding_notice(uuid)','execute')
 then raise exception 'Job access exposed'; end if;
 insert into auth.users(id,email,email_confirmed_at) values(buyer,'synthetic@example.invalid',now()),(other_buyer,null,null);
 payload:=jsonb_build_object('timeZone','Asia/Kolkata','couple','{"partnerOne":"A","partnerTwo":"B"}'::jsonb,
 'rsvp','{"enabled":true}'::jsonb,'events',jsonb_build_array(jsonb_build_object('id','wedding','title','Wedding',
 'venue','{"name":"Fixture","address":"Kochi"}'::jsonb,'startsAt',today||'T00:00:00+05:30')));
 select id into strict target from public.create_started_draft(buyer,'noor',payload,today);
 select id into strict other_id from public.create_started_draft(other_buyer,'noor',payload,today-10);
 if not exists(select from public.invitations where id=target and started_on=today and wedding_on=today
    and locks_at=(today+4)::timestamp at time zone 'Asia/Kolkata'
    and wedding_expires_at=(today+interval '3 months') at time zone 'Asia/Kolkata') then raise exception 'IST bounds'; end if;
 foreach bad in array array[today-1, (today+interval '1 year')::date+1] loop
   begin
     perform public.create_private_draft(buyer,'noor',jsonb_set(payload,'{events,0,startsAt}',to_jsonb(bad||'T11:00:00Z')));
     raise exception 'Invalid date accepted';
   exception when check_violation then if sqlerrm <> 'Invalid wedding window' then raise; end if; end;
 end loop;
 day:=((today-10)+interval '1 year')::date;
 perform public.save_private_draft(other_buyer,other_id,1,jsonb_set(payload,'{events,0,startsAt}',to_jsonb(day||'T10:00:00Z')));
 begin
   perform public.save_private_draft(other_buyer,other_id,2,jsonb_set(payload,'{events,0,startsAt}',to_jsonb((day+1)||'T10:00:00Z')));
   raise exception 'Start reset on update';
 exception when check_violation then if sqlerrm<>'Invalid wedding window' then raise; end if; end;
 if public.reserve_draft_media(buyer,target,asset,'image/webp',40)<>'reserved' or
 not public.register_draft_media(buyer,target,asset,12,15,40) or
 public.reserve_draft_media(other_buyer,other_id,other_asset,'image/webp',40)<>'reserved' or
 not public.register_draft_media(other_buyer,other_id,other_asset,12,15,40) then raise exception 'Media setup'; end if;
 select id into strict invoice from public.reserve_razorpay_order(buyer,target,'live');
 update public.orders set status='test_created', gateway_order_id='order_RetentionFixture', reservation_token=null,
 reservation_expires_at=null where id=invoice;
 if public.record_razorpay_test_payment('order_RetentionFixture','pay_RetentionFixture',169900,'INR','captured',buyer,null)<>'verified'
 then raise exception 'Synthetic receipt'; end if;
 if public.wedding_locked(target) or exists(select from public.claim_wedding_notice(target)) then raise exception 'Early lock'; end if;
 alter table public.invitations disable trigger invitations_wedding_window;
 update public.invitations set locks_at=statement_timestamp()-interval '48 hours' where id=target;
 alter table public.invitations enable trigger invitations_wedding_window;
 if not public.wedding_locked(target) then raise exception 'Missing day four lock'; end if;
 begin
   perform public.save_private_draft(buyer,target,2,payload||'{"welcomeNote":"changed"}');
   raise exception 'Paid edit allowed';
 exception when check_violation then if sqlerrm<>'Wedding preserved' then raise; end if; end;
 begin
   perform public.reserve_draft_media(buyer,target,gen_random_uuid(),'image/webp',40);
   raise exception 'Paid upload allowed';
 exception when check_violation then if sqlerrm<>'Wedding preserved' then raise; end if; end;
 if public.publish_checkout_invitation(buyer,target,2,'Invitation',link,'live')<>'published'
 then raise exception 'Publication'; end if;
 select * into strict claim from public.claim_wedding_notice(target);
 notice:=claim.token;
 if claim.slug<>link or claim.deletion_day<>(today+interval '3 months')::date or exists(select from public.claim_wedding_notice(target))
 then raise exception 'Claim incorrect'; end if;
 update yugma_private.wedding_jobs set next_attempt=now()-interval '1 minute' where invitation_id=target;
 if (select token from public.claim_wedding_notice(target)) is distinct from notice then raise exception 'Unsafe retry'; end if;
 perform public.complete_wedding_notice(notice);
 if exists(select from public.claim_wedding_notice(target)) or not exists(select from public.get_checkout_guest_content(link,'live'))
 or public.record_checkout_rsvp(link,gen_random_uuid(),'Synthetic',1,null,'live')<>'saved'
 or public.purge_due_wedding(target) is not null then raise exception 'Locked guest access'; end if;
 alter table public.invitations disable trigger invitations_wedding_window;
 update public.invitations set wedding_expires_at=statement_timestamp() where id=target;
 alter table public.invitations enable trigger invitations_wedding_window;
 if exists(select from public.get_checkout_guest_content(link,'live'))
 or public.record_checkout_rsvp(link,gen_random_uuid(),'Synthetic',1,null,'live')<>'closed'
 or public.publish_checkout_invitation(buyer,target,4,'Invitation',link,'live')<>'missing'
 or exists(select from public.reserve_razorpay_order(buyer,target,'live')) then raise exception 'Expired access'; end if;
 if public.purge_due_wedding(target) is distinct from target then raise exception 'Missing cleanup'; end if;
 if public.purge_due_wedding(target) is not null or exists(select from public.assets where invitation_id=target)
 or exists(select from public.draft_media_uploads where invitation_id=target)
 or exists(select from public.invitation_test_rsvps where invitation_id=target)
 or not exists(select from public.invitations where id=target and status='revoked' and data='{}' and share_slug is null and wedding_on is null)
 or not exists(select from auth.users where id=buyer)
 or not exists(select from public.orders where id=invoice and gateway_payment_id='pay_RetentionFixture')
 or not exists(select from yugma_private.payment_receipts where order_id=invoice)
 or not exists(select from public.assets where invitation_id=other_id and id=other_asset)
 then raise exception 'Unsafe cleanup'; end if;
 if public.claim_wedding_sweep(target) is distinct from target then raise exception 'No sweep'; end if;
 perform public.complete_wedding_sweep(target);
 update yugma_private.wedding_jobs set next_attempt=now()-interval '1 minute',purged_at=now()-interval '6 minutes' where invitation_id=target;
 if public.claim_wedding_sweep(target) is distinct from target then raise exception 'Lost retry'; end if;
 perform public.complete_wedding_sweep(target);
 if public.claim_wedding_sweep(target) is not null then raise exception 'Sweep did not finish'; end if;
end $$;
rollback;
