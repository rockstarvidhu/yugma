begin;
insert into auth.users(id) values
  ('76c00000-0000-4000-8000-000000000001'), ('76c00000-0000-4000-8000-000000000002');
insert into public.invitations(id,owner_id,template_id,data)
select '76c00000-0000-4000-8000-000000000003','76c00000-0000-4000-8000-000000000001',id,'{}'
from public.templates where registry_key='noor';

set local role service_role;
insert into public.invitation_cart_dismissals(owner_id,invitation_id) values
  ('76c00000-0000-4000-8000-000000000001','76c00000-0000-4000-8000-000000000003');
do $$ begin
  begin
    insert into public.invitation_cart_dismissals(owner_id,invitation_id) values
      ('76c00000-0000-4000-8000-000000000002','76c00000-0000-4000-8000-000000000003');
    raise exception 'Cross-account cart modification accepted';
  exception when foreign_key_violation then null;
  end;
end $$;

reset role;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"76c00000-0000-4000-8000-000000000001","role":"authenticated"}',true);
do $$ begin
  if (select count(*) from public.invitation_cart_dismissals) <> 1
    then raise exception 'Owner cannot read their cart'; end if;
  if public.account_cart_count('test',true,array['noor']) <> 0 then raise exception 'Removed cart line was counted'; end if;
  if has_table_privilege('public.invitation_cart_dismissals','INSERT')
    or has_table_privilege('public.invitation_cart_dismissals','DELETE')
    then raise exception 'Cart writes are not server-only'; end if;
end $$;
select set_config('request.jwt.claims','{"sub":"76c00000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$ begin
  if exists(select 1 from public.invitation_cart_dismissals)
    then raise exception 'Cart data exposed to another account'; end if;
  if public.account_cart_count('test',true,array['noor']) <> 0 then raise exception 'Cart count leaked another customer'; end if;
end $$;
reset role;
set local role service_role;
delete from public.invitation_cart_dismissals where owner_id='76c00000-0000-4000-8000-000000000001';
do $$ begin
  if not exists (select 1 from public.invitations where id='76c00000-0000-4000-8000-000000000003')
    then raise exception 'Removing an item deleted the draft'; end if;
end $$;
reset role;
set local role service_role;
do $$
declare
  target uuid := '76c00000-0000-4000-8000-000000000003';
  customer uuid := '76c00000-0000-4000-8000-000000000001';
  v integer;
begin
  insert into public.invitation_cart_dismissals(owner_id,invitation_id) values(customer,target);
  insert into public.assets(id,invitation_id,owner_id,object_key,media_type,width,height,size_bytes)
    values('76c00000-0000-4000-8000-000000000004',target,customer,
      'draft-media/'||target||'/76c00000-0000-4000-8000-000000000004','image/webp',120,120,1024);
  select version into strict v from public.invitations where id=target;
  if not public.discard_unordered_draft(customer,target,v) then raise exception 'Could not remove own draft'; end if;
  if public.discard_unordered_draft(customer,target,v)
    or exists(select from public.invitations where id=target)
    or exists(select from public.assets where invitation_id=target)
    or exists(select from public.invitation_cart_dismissals where invitation_id=target)
    or public.claim_wedding_sweep(target) is distinct from target
    then raise exception 'Draft deletion did not remove the draft and queue its private media'; end if;
end;
$$;
rollback;
