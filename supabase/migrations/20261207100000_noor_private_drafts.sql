-- Hidden review template. The disposable local Studio explicitly enables its row.
insert into public.templates (slug, registry_key, status, draft_eligible)
values ('noor','noor','demo',false) on conflict (registry_key) do nothing;

-- Extend the existing atomic gallery ownership checks to Noor.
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
  if template_key in ('mazha', 'noor') and cover is not null and cover not like media_prefix || '%' then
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
    if template_key in ('mazha', 'temple-vows', 'noor') then
      gallery_error := case template_key
        when 'noor' then 'Invalid Noor gallery reference'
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
