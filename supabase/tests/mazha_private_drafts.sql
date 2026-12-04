\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('ed000000-0000-4000-8000-000000000001'), ('ed000000-0000-4000-8000-000000000002');

do $$
begin
  if exists (select 1 from public.templates where registry_key='mazha'
    and (status <> 'demo' or price_in_paise is not null))
  then raise exception 'Mazha acquired a commercial grant'; end if;
  if exists (select 1 from public.templates where registry_key='mazha' and draft_eligible)
  then raise exception 'Mazha acquired default private draft eligibility'; end if;
end
$$;
update public.templates set draft_eligible=true where registry_key='mazha';

set local role service_role;
do $$
declare
  owner constant uuid := 'ed000000-0000-4000-8000-000000000001';
  other_owner constant uuid := 'ed000000-0000-4000-8000-000000000002';
  own_draft uuid;
  foreign_draft uuid;
  photo_id uuid;
  photo jsonb;
  payload jsonb;
begin
  select d.id into strict own_draft from public.create_private_draft(owner, 'mazha', '{}') d;
  select d.id into strict foreign_draft from public.create_private_draft(other_owner, 'mazha', '{}') d;
  for n in 1..7 loop
    photo_id := gen_random_uuid();
    if public.reserve_draft_media(owner,own_draft,photo_id,'image/png',31) <> 'reserved'
      or not public.register_draft_media(owner,own_draft,photo_id,20,30,35)
    then raise exception 'Mazha replacement media reservation failed'; end if;
  end loop;
  photo := jsonb_build_object('src','https://media.yugma.invalid/'||photo_id,'alt','Sample photo');
  payload := jsonb_build_object('gallery',jsonb_build_array(photo),'coverImage',photo,
    'mazha',jsonb_build_object('heading','Fictional invitation'));
  if not exists (select 1 from public.save_private_draft(owner,own_draft,1,payload) d where d.data=payload)
    then raise exception 'Gallery and venue photo did not persist'; end if;
  begin
    perform public.save_private_draft(other_owner,foreign_draft,1,payload - 'coverImage');
    raise exception 'Cross-draft gallery reference was accepted';
  exception when check_violation then
    if sqlerrm <> 'Invalid Mazha gallery reference' then raise; end if;
  end;
  begin
    perform public.save_private_draft(owner,own_draft,2,
      jsonb_set(payload,'{gallery,0,src}','"https://example.com/remote.webp"'));
    raise exception 'External gallery URL was accepted';
  exception when check_violation then
    if sqlerrm <> 'Invalid Mazha gallery reference' then raise; end if;
  end;
  if exists (select 1 from public.get_checkout_publication('mazha','test'))
    or public.test_rsvp_is_open('mazha') then raise exception 'Publishing or RSVP opened for a draft'; end if;
end
$$;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"ed000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$
begin
  if exists (select 1 from public.assets) then raise exception 'Another owner’s gallery assets are readable'; end if;
  if has_function_privilege('public.reserve_draft_media(uuid,uuid,uuid,text,integer)','EXECUTE')
    then raise exception 'Direct reservation privileges changed'; end if;
end $$;
rollback;
