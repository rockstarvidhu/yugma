\set ON_ERROR_STOP on
begin;
insert into auth.users(id) values ('dd000000-0000-4000-8000-000000000001'), ('dd000000-0000-4000-8000-000000000002');

do $$
begin
  if not exists (select 1 from public.templates where registry_key='scribbled-with-love'
    and not draft_eligible and status='demo' and price_in_paise is null)
    then raise exception 'Scribbled seed opened a commercial or draft gate'; end if;
end
$$;
update public.templates set draft_eligible=true where registry_key='scribbled-with-love';

set local role service_role;
do $$
declare
  owner constant uuid := 'dd000000-0000-4000-8000-000000000001';
  other_owner constant uuid := 'dd000000-0000-4000-8000-000000000002';
  own_draft uuid;
  foreign_draft uuid;
  id uuid;
  reference jsonb;
  original jsonb;
begin
  select d.id into strict own_draft from public.create_private_draft(owner, 'scribbled-with-love', '{}') d;
  select d.id into strict foreign_draft from public.create_private_draft(other_owner, 'scribbled-with-love', '{}') d;
  for n in 1..12 loop
    id := gen_random_uuid();
    if public.reserve_draft_media(owner,own_draft,id,'image/png',31) <> 'reserved'
      or not public.register_draft_media(owner,own_draft,id,20,30,35)
      then raise exception 'Reservation or registration failed at %', n; end if;
  end loop;
  if public.reserve_draft_media(owner,own_draft,gen_random_uuid(),'image/png',31) <> 'quota'
    then raise exception 'Scribbled media ceiling not enforced'; end if;
  reference := jsonb_build_object('scribbled',jsonb_build_object('photos',jsonb_build_object('storyPortrait',
    jsonb_build_object('src','https://media.yugma.invalid/'||id,'alt','Sample caption'))));
  select d.data into strict original from public.save_private_draft(owner,own_draft,1,reference) d;
  if original <> reference or exists (select 1 from public.save_private_draft(owner,own_draft,1,'{}'))
    then raise exception 'Versioned attachment save failed'; end if;
  begin
    perform public.save_private_draft(other_owner,foreign_draft,1,reference);
    raise exception 'Foreign photo attachment accepted';
  exception when check_violation then
    if sqlerrm <> 'Invalid private scrapbook photo reference' then raise; end if;
  end;
  begin
    perform public.save_private_draft(owner,own_draft,2,
      jsonb_set(reference,'{scribbled,photos,storyPortrait,src}','"https://example.com/sample.webp"'));
    raise exception 'External scrapbook reference accepted';
  exception when check_violation then
    if sqlerrm <> 'Invalid private scrapbook photo reference' then raise; end if;
  end;
end
$$;
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"dd000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
do $$
begin
  if exists (select 1 from public.assets) then raise exception 'Foreign normalized assets are readable'; end if;
  if has_function_privilege('public.reserve_draft_media(uuid,uuid,uuid,text,integer)','EXECUTE')
    then raise exception 'Authenticated role gained direct reservation access'; end if;
end $$;
rollback;
