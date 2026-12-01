-- Default to discoverable demo only. The existing server-verified draft RPC
-- needs a separate staging decision before draft creation is enabled.
insert into public.templates (slug, registry_key, status, draft_eligible)
values ('scribbled-with-love', 'scribbled-with-love', 'demo', false)
on conflict (registry_key) do nothing;

create or replace function public.reserve_draft_media(
  p_owner uuid, p_draft uuid, p_id uuid, p_type text, p_size integer
) returns text language plpgsql set search_path = '' as $$
declare
  ready_limit integer;
  pending_count integer;
  ready_count integer;
begin
  select case when t.registry_key = 'scribbled-with-love' then 12 else 5 end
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

-- Preserve the original cover/gallery trigger. Validate named attachments as
-- part of the same versioned write. A private reference is never a fetch URL.
create function yugma_private.check_scribbled_photo_references()
returns trigger language plpgsql set search_path = '' as $$
declare
  is_scribbled boolean;
  item record;
  prefix constant text := 'https://media.yugma.invalid/';
begin
  select t.registry_key = 'scribbled-with-love' into is_scribbled
    from public.templates t where t.id = new.template_id;
  if is_scribbled and new.data #>> '{coverImage,src}' is not null
    and new.data #>> '{coverImage,src}' not like prefix || '%' then
    raise exception 'Invalid private cover reference' using errcode = '23514';
  end if;
  if is_scribbled and jsonb_typeof(new.data -> 'gallery') = 'array'
    and jsonb_array_length(new.data -> 'gallery') > 0 then
    raise exception 'Use named Scribbled photo slots' using errcode = '23514';
  end if;
  for item in
    select key as slot, value ->> 'src' as src
    from jsonb_each(case when jsonb_typeof(new.data #> '{scribbled,photos}') = 'object'
      then new.data #> '{scribbled,photos}' else '{}'::jsonb end)
  loop
    if not is_scribbled and item.src not like prefix || '%' then continue; end if;
    if not coalesce(is_scribbled, false) or item.src is null
      or item.slot not in ('storyPortrait', 'storyDetail', 'galleryPortrait', 'gallerySunset', 'galleryHands')
      or item.src !~ '^https://media[.]yugma[.]invalid/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
      raise exception 'Invalid private scrapbook photo reference' using errcode = '23514';
    end if;
    if not exists (
      select 1 from public.assets a
      where a.id = substring(item.src from length(prefix) + 1)::uuid
        and a.invitation_id = new.id and a.owner_id = new.owner_id
        and a.media_type = 'image/webp'
        and a.object_key = 'draft-media/' || new.id::text || '/' || a.id::text
    ) then
      raise exception 'Invalid private scrapbook photo reference' using errcode = '23514';
    end if;
  end loop;
  return new;
end
$$;

revoke all on function yugma_private.check_scribbled_photo_references() from public, anon, authenticated;
create trigger invitations_check_scrapbook_media
  before insert or update of data, owner_id, template_id on public.invitations
  for each row execute function yugma_private.check_scribbled_photo_references();
