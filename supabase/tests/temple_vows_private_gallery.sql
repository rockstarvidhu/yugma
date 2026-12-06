\set ON_ERROR_STOP on
begin;

insert into auth.users (id) values ('ef000000-0000-4000-8000-000000000001');

set local role service_role;
do $$
declare
  draft_owner constant uuid := 'ef000000-0000-4000-8000-000000000001';
  own_draft uuid;
  other_draft uuid;
  asset_id uuid;
  album jsonb := '[]';
  payload jsonb;
begin
  select d.id into strict own_draft
    from public.create_private_draft(draft_owner, 'temple-vows', '{}') d;
  select d.id into strict other_draft
    from public.create_private_draft(draft_owner, 'temple-vows', '{}') d;

  -- A full album and a replacement upload must fit within the draft media quota.
  for n in 1..6 loop
    asset_id := gen_random_uuid();
    if public.reserve_draft_media(draft_owner, own_draft, asset_id, 'image/png', 31) <> 'reserved'
      or not public.register_draft_media(draft_owner, own_draft, asset_id, 20, 30, 35)
    then raise exception 'Temple Vows album upload failed'; end if;
    if n <= 5 then
      album := album || jsonb_build_object('src', 'https://media.yugma.invalid/' || asset_id, 'alt', 'Album photo ' || n);
    end if;
  end loop;

  payload := jsonb_build_object('gallery', album);
  if not exists (select 1 from public.save_private_draft(draft_owner, own_draft, 1, payload) d where d.data = payload)
  then raise exception 'Temple Vows album did not persist'; end if;

  begin
    perform public.save_private_draft(draft_owner, other_draft, 1, payload);
    raise exception 'The album accepted assets from a different draft';
  exception when check_violation then
    if sqlerrm <> 'Invalid Temple Vows gallery reference' then raise; end if;
  end;

  begin
    perform public.save_private_draft(draft_owner, own_draft, 2,
      jsonb_set(payload, '{gallery,0,src}', '"https://example.com/remote.webp"'));
    raise exception 'The album accepted an external image URL';
  exception when check_violation then
    if sqlerrm <> 'Invalid Temple Vows gallery reference' then raise; end if;
  end;
end
$$;

rollback;
