-- Private Studio only. Eligibility is an explicit local or staging operator step.
-- No entitlement, checkout or publication grant is attached to this design.
insert into public.templates (slug, registry_key, status, draft_eligible)
values ('mazha', 'mazha', 'demo', false)
on conflict (registry_key) do nothing;

create or replace function public.reserve_draft_media(
  p_owner uuid, p_draft uuid, p_id uuid, p_type text, p_size integer
) returns text language plpgsql set search_path = '' as $$
declare
  ready_limit integer;
  pending_count integer;
  ready_count integer;
begin
  select case when t.registry_key in ('scribbled-with-love', 'the-terrace', 'mazha') then 12 else 5 end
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

-- Keep the existing transactional asset checks and add gallery ownership for Mazha.
create or replace function yugma_private.check_draft_media_reference()
returns trigger language plpgsql set search_path = '' as $$
declare
  cover text := new.data #>> '{coverImage,src}';
  media_prefix constant text := 'https://media.yugma.invalid/';
  is_mazha boolean;
  gallery_src text;
begin
  select t.registry_key = 'mazha' into is_mazha
    from public.templates t where t.id = new.template_id;
  if is_mazha and cover is not null and cover not like media_prefix || '%' then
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
    if is_mazha then
      for gallery_src in select item ->> 'src'
        from jsonb_array_elements(new.data -> 'gallery') item
      loop
        if gallery_src is null or
          gallery_src !~ '^https://media[.]yugma[.]invalid/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
        then raise exception 'Invalid Mazha gallery reference' using errcode = '23514'; end if;
        if not exists (select 1 from public.assets a
          where a.id = substring(gallery_src from length(media_prefix) + 1)::uuid
            and a.invitation_id = new.id and a.owner_id = new.owner_id and a.media_type = 'image/webp'
            and a.object_key = 'draft-media/' || new.id::text || '/' || a.id::text)
        then raise exception 'Invalid Mazha gallery reference' using errcode = '23514'; end if;
      end loop;
    elsif exists (select 1 from jsonb_array_elements(new.data -> 'gallery') item
      where item ->> 'src' like media_prefix || '%')
    then raise exception 'Invalid private cover reference' using errcode = '23514'; end if;
  end if;
  return new;
end
$$;
