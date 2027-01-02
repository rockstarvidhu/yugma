begin;
-- Keep the fixture usable after the real campaign closes. Rolled back below.
alter table yugma_private.january_promos drop constraint january_promos_expires_at_check;
do $$
declare
 t record; sample_id uuid; buyer uuid;
 a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); d uuid; d2 uuid; d3 uuid;
 result jsonb; first_code text:=repeat('a',64); second_code text:=repeat('b',64);
 payload jsonb:=jsonb_build_object('couple',jsonb_build_object('partnerOne','Example','partnerTwo','Sample'),
 'timeZone','Asia/Kolkata','events',jsonb_build_array(jsonb_build_object('id','wedding','title','Wedding',
 'startsAt',((now() at time zone 'Asia/Kolkata')::date+30)::text||'T10:00:00+05:30',
 'venue',jsonb_build_object('name','Example Hall','address','Example City'))));
begin
 if has_function_privilege('authenticated','public.january_promo_order(uuid,uuid,text,text,integer,boolean)','execute')
 or has_table_privilege('anon','yugma_private.january_promos','select') then raise exception 'unsafe privileges'; end if;
 insert into auth.users(id,email,email_confirmed_at) values(a,'promo-a@example.invalid',now()),(b,'promo-b@example.invalid',now());
 select id into strict d from public.create_private_draft(a,'mazha','{}');
 select id into strict d2 from public.create_private_draft(b,'mazha','{}');
 select id into strict d3 from public.create_private_draft(a,'noor','{}');
 perform public.save_private_draft(a,d,1,payload);
 perform public.save_private_draft(b,d2,1,payload);
 perform public.save_private_draft(a,d3,1,payload);
 insert into yugma_private.january_promos(payment_mode,slot,digest,expires_at) values
 ('test',1,first_code,now()+interval '1 day'),('test',2,second_code,now()+interval '1 day'),
 ('test',3,repeat('c',64),now()-interval '1 minute');
 for t in select registry_key,price_in_paise from public.templates where draft_eligible and status='active' and registry_key<>'baptism' loop
     buyer:=gen_random_uuid();
     insert into auth.users(id) values(buyer);
     select id into strict sample_id from public.create_private_draft(buyer,t.registry_key,'{}');
     perform public.save_private_draft(buyer,sample_id,1,payload);
     if (public.january_promo_order(buyer,sample_id,'test',first_code,t.price_in_paise,true)->>'amount')::integer is distinct from t.price_in_paise/2
     then raise exception 'quote mismatch for %', t.registry_key; end if;

 end loop;
 set local role service_role;
 if public.january_promo_order(a,d,'live',first_code,169900,true) is not null
 or public.january_promo_order(b,d,'test',first_code,169900,true) is not null
 or public.january_promo_order(a,d,'test',first_code,100,false) is not null
 or public.january_promo_order(a,d,'test',repeat('c',64),169900,false) is not null
 then raise exception 'bad request accepted'; end if;
 if public.january_promo_order(a,d,'test',first_code,169900,true)->>'amount' is distinct from '84950'
 or public.january_promo_order(b,d2,'test',first_code,169900,true)->>'amount' is distinct from '84950'
 or exists(select from public.orders where invitation_id=d) then raise exception 'quote fault'; end if;
 result:=public.january_promo_order(a,d,'test',first_code,169900,false);
 if result->>'amount_paise' is distinct from '84950' or not exists(select from public.orders
 where id=(result->>'id')::uuid and promo_original_paise=169900 and amount_paise=84950)
 or public.january_promo_order(b,d2,'test',first_code,169900,false) is not null
 or public.january_promo_order(a,d3,'test',second_code,169900,false) is not null
 or public.january_promo_order(a,d,'test',second_code,169900,false) is not null
 then raise exception 'binding fault';end if;
 if not exists(select from public.reserve_razorpay_order(b,d2,'test') where amount_paise=169900)
 then raise exception 'ordinary price fault';end if;
 update public.orders set reservation_expires_at=now()-interval '1 second'
 where id=(result->>'id')::uuid;
 if not exists(select from public.reserve_razorpay_order(a,d,'test') where amount_paise=84950 and recovering)
 then raise exception 'recovery fault';end if;
 update public.orders set status='test_created',gateway_order_id='order_JanuaryFixture',
   reservation_token=null,reservation_expires_at=null where id=(result->>'id')::uuid;
 if public.record_razorpay_test_payment('order_JanuaryFixture','pay_JanuaryFixture',84950,'INR','captured',a,null) is distinct from 'verified' then
   raise exception 'discounted payment rejected';end if;
 if public.january_promo_order(b,d2,'test',first_code,169900,true) is not null then
   raise exception 'paid code was available'; end if;
 reset role;
 -- Add fourteen more places after the first claim and test the final slot and the first rejection.
 delete from yugma_private.january_promos where payment_mode='test' and slot in (2,3);
 insert into yugma_private.january_promos(payment_mode,slot,digest,expires_at)
 select 'test',n,first_code,now()+interval '1 day' from generate_series(2,15) n;
 if public.january_promo_order(a,d3,'test',first_code,169900,false) is not null then
   raise exception 'repeat customer accepted';end if;
 for n in 2..16 loop
   buyer:=gen_random_uuid();
   insert into auth.users(id) values(buyer);
   select id into strict sample_id from public.create_private_draft(buyer,'noor','{}');
   perform public.save_private_draft(buyer,sample_id,1,payload);
   if n=15 and public.january_promo_order(buyer,sample_id,'test',first_code,169900,true) is null then
     raise exception 'last place not quoted';end if;
   result:=public.january_promo_order(buyer,sample_id,'test',first_code,169900,false);
   if (n<=15) is distinct from (result is not null) then raise exception 'wrong campaign limit %',n;end if;
 end loop;
 if (select count(distinct owner_id) from yugma_private.january_promos where payment_mode='test')<>15
   or public.january_promo_order(buyer,sample_id,'test',first_code,169900,true) is not null
   then raise exception 'incorrect final availability';end if;
end;
$$;
rollback;
