-- Allow Temple Vows album uploads in private drafts.
create or replace function public.reserve_draft_media(
  p_owner uuid, p_draft uuid, p_id uuid, p_type text, p_size integer
) returns text language plpgsql set search_path = '' as $$
declare
  ready_limit integer;
  pending_count integer;
  ready_count integer;
begin
  select case when t.registry_key in ('scribbled-with-love', 'the-terrace', 'mazha', 'temple-vows') then 12 else 5 end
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

-- Verify each album photo belongs to the draft and was uploaded through Studio.
create or replace function yugma_private.check_draft_media_reference()
returns trigger language plpgsql set search_path = '' as $$
declare
  cover text := new.data #>> '{coverImage,src}';
  media_prefix constant text := 'https://media.yugma.invalid/';
  template_key text;
  gallery_error text;
  gallery_src text;
begin
  select t.registry_key into template_key
    from public.templates t where t.id = new.template_id;
  if template_key = 'mazha' and cover is not null and cover not like media_prefix || '%' then
    raise exception 'Invalid private cover reference' using errcode = '23514';
  end if;
  if cover like media_prefix || '%' then
    if cover !~ '^https://media[.]yugma[.]invalid/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$' then
      raise exception 'Invalid private cover reference' using errcode = '23514';
    end if;
    if not exists (select 1 from public.assets a
      where a.id = substring(cover from length(media_prefix) + 1)::uuid
        and a.invitation_id = new.id and a.owner_id = new.owner_id and a.media_type = 'image/webp'
        and a.object_key = 'draft-media/' || new.id::text || '/' || a.id::text)
      then raise exception 'Invalid private cover reference' using errcode = '23514';
    end if;
  end if;
  if jsonb_typeof(new.data -> 'gallery') = 'array' then
    if template_key in ('mazha', 'temple-vows') then
      gallery_error := case template_key
        when 'temple-vows' then 'Invalid Temple Vows gallery reference'
        else 'Invalid Mazha gallery reference'
      end;
      for gallery_src in select item ->> 'src'
        from jsonb_array_elements(new.data -> 'gallery') item
      loop
        if gallery_src is null or
          gallery_src !~ '^https://media[.]yugma[.]invalid/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
        then raise exception '%', gallery_error using errcode = '23514'; end if;
        if not exists (select 1 from public.assets a
          where a.id = substring(gallery_src from length(media_prefix) + 1)::uuid
            and a.invitation_id = new.id and a.owner_id = new.owner_id and a.media_type = 'image/webp'
            and a.object_key = 'draft-media/' || new.id::text || '/' || a.id::text)
        then raise exception '%', gallery_error using errcode = '23514'; end if;
      end loop;
    elsif exists (select 1 from jsonb_array_elements(new.data -> 'gallery') item
      where item ->> 'src' like media_prefix || '%')
    then raise exception 'Invalid private cover reference' using errcode = '23514'; end if;
  end if;
  return new;
end
$$;
