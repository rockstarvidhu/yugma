-- Make Nayanakavya available in the private Studio with the existing demo status.
insert into public.templates (slug, registry_key, status, draft_eligible)
values ('nayanakavya', 'nayanakavya', 'demo', true)
on conflict (registry_key) do update set draft_eligible = true;

create or replace function public.reserve_draft_media(
  p_owner uuid, p_draft uuid, p_id uuid, p_type text, p_size integer
) returns text language plpgsql set search_path = '' as $$
declare
  ready_limit integer;
  pending_count integer;
  ready_count integer;
begin
  select case when t.registry_key in ('scribbled-with-love', 'the-terrace', 'mazha', 'temple-vows', 'nayanakavya') then 12 else 5 end
  into ready_limit
  from public.invitations i
  join public.templates t on i.template_id = t.id
  where i.id = p_draft and i.owner_id = p_owner and i.status = 'draft'
    and t.draft_eligible
  for update of i;
  if not found then return 'missing'; end if;

  select count(*) into ready_count from public.assets a where a.invitation_id = p_draft;
  select count(*) into pending_count from public.draft_media_uploads u
    where u.invitation_id = p_draft and u.expires_at > clock_timestamp()
      and not exists (select 1 from public.assets a where a.id = u.id);
  if ready_count + pending_count >= ready_limit or pending_count >= 3 or
    (select count(*) from public.draft_media_uploads u
      where u.invitation_id = p_draft and u.created_at > clock_timestamp() - interval '1 hour') >= 20
  then return 'quota'; end if;

  insert into public.draft_media_uploads (id, invitation_id, owner_id, input_type, input_size)
    values (p_id, p_draft, p_owner, p_type, p_size);
  return 'reserved';
end
$$;

-- Validate each attached photo in the same write as the invitation draft.
create function yugma_private.check_entre_nous_photo_references()
returns trigger language plpgsql set search_path = '' as $$
declare
  photos jsonb := new.data #> '{entreNous,photos}';
  prefix constant text := 'https://media.yugma.invalid/';
  item record;
begin
  if photos is null then return new; end if;
  if jsonb_typeof(photos) <> 'object' or not exists (
    select 1 from public.templates t
    where t.id = new.template_id and t.registry_key = 'nayanakavya'
  ) then
    raise exception 'Invalid private Entre Nous photo reference' using errcode = '23514';
  end if;
  for item in select key as slot, value ->> 'src' as src from jsonb_each(photos)
  loop
    if item.slot not in ('partnerOneEyes', 'partnerTwoEyes', 'partnerOnePortrait',
      'partnerTwoPortrait', 'gallerySea', 'galleryTogether', 'galleryFlowers')
      or item.src is null
      or item.src !~ '^https://media[.]yugma[.]invalid/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
    then
      raise exception 'Invalid private Entre Nous photo reference' using errcode = '23514';
    end if;
    if not exists (
      select 1 from public.assets a
      where a.id = substring(item.src from length(prefix) + 1)::uuid
        and a.invitation_id = new.id and a.owner_id = new.owner_id
        and a.media_type = 'image/webp'
        and a.object_key = 'draft-media/' || new.id::text || '/' || a.id::text
    ) then
      raise exception 'Invalid private Entre Nous photo reference' using errcode = '23514';
    end if;
  end loop;
  return new;
end
$$;

create trigger check_entre_nous_photo_references
before insert or update of data on public.invitations
for each row execute function yugma_private.check_entre_nous_photo_references();
