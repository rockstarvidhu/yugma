-- Add The Wedding Gazette to the existing draft and mode-bound checkout flow.
insert into public.templates (slug, registry_key, status, draft_eligible, price_in_paise, currency)
values ('wedding-gazette', 'wedding-gazette', 'active', true, 149900, 'INR')
on conflict (registry_key) do nothing;

-- Reuse the existing private asset ownership and public projection checks.
create or replace function yugma_private.check_draft_media_reference()
returns trigger language plpgsql set search_path = '' as $$
declare
  cover text := new.data #>> '{coverImage,src}';
  media_prefix constant text := 'https://media.yugma.invalid/';
  template_key text;
  venue_src text := new.data #>> '{issueVenue,src}';
  gallery_error text;
  gallery_src text;
begin
  select t.registry_key into template_key
    from public.templates t where t.id = new.template_id;
  if template_key in ('mazha', 'noor', 'baptism','all-of-us','contact-sheet','wedding-issue','under-the-same-sky','after-hours','wedding-gazette') and cover is not null and cover not like media_prefix || '%' then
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
    if template_key in ('mazha', 'temple-vows', 'noor', 'baptism','all-of-us','contact-sheet','wedding-issue','under-the-same-sky','after-hours','wedding-gazette') then
      gallery_error := case template_key
        when 'wedding-gazette' then 'Invalid album gallery reference'
        when 'after-hours' then 'Invalid album gallery reference'
        when 'under-the-same-sky' then 'Invalid album gallery reference'
        when 'wedding-issue' then 'Invalid album gallery reference'
        when 'contact-sheet' then 'Invalid album gallery reference'
        when 'all-of-us' then 'Invalid album gallery reference'
        when 'baptism' then 'Invalid Baptism gallery reference'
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
  if new.data ? 'issueVenue' then
    if template_key is distinct from 'wedding-issue' or venue_src is null or
      venue_src !~ '^https://media[.]yugma[.]invalid/[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'
    then raise exception 'Invalid private venue reference' using errcode = '23514'; end if;
    if not exists (select 1 from public.assets a
      where a.id = substring(venue_src from length(media_prefix) + 1)::uuid
        and a.invitation_id = new.id and a.owner_id = new.owner_id and a.media_type = 'image/webp'
        and a.object_key = 'draft-media/' || new.id::text || '/' || a.id::text)
    then raise exception 'Invalid private venue reference' using errcode = '23514'; end if;
  end if;
  return new;
end
$$;

create or replace function public.get_checkout_guest_content(p_slug text, p_mode text)
returns table (content jsonb, media jsonb)
language sql stable set search_path = '' as $$
  select p.data || jsonb_strip_nulls(jsonb_build_object(
    'babyName', case when p.registry_key = 'baptism' then yugma_private.public_text(i.data->'babyName') end,
    'baptismChild', case when p.registry_key = 'baptism' then yugma_private.public_text(i.data->'baptismChild') end,
    'baptismCopy', case when p.registry_key = 'baptism' then (
      select jsonb_object_agg(key, yugma_private.public_text(value))
      from jsonb_each(case when jsonb_typeof(i.data->'baptismCopy') = 'object'
        then i.data->'baptismCopy' else '{}'::jsonb end)
      where key in ('coverTitle', 'coverPrefix', 'openLabel', 'heroIntro', 'heroTitle', 'heroLine', 'countdownComplete', 'parentsKicker', 'albumTitle', 'directionsLabel', 'thanksTitle', 'signoff')
    ) end,
    'showCountdown', case when p.registry_key in ('after-hours','wedding-gazette') and jsonb_typeof(i.data->'showCountdown') = 'boolean' then i.data->'showCountdown' end,
    'showVenueImage', case when p.registry_key = 'wedding-issue'
      and jsonb_typeof(i.data->'showVenueImage') = 'boolean' then i.data->'showVenueImage' end,
    'events', i.data->'events',
    'scribbled', case when p.registry_key in ('scribbled-with-love', 'vow-in-velvet')
      then (i.data->'scribbled') - 'photos' end,
    'terrace', case when p.registry_key = 'the-terrace' then i.data->'terrace' end,
    'entreNous', case when p.registry_key = 'nayanakavya' then (i.data->'entreNous') - 'photos' end,
    'mazha', case when p.registry_key = 'mazha' then i.data->'mazha' end,
    'noor', case when p.registry_key = 'noor' then i.data->'noor' end,
    'temple', case when p.registry_key = 'temple-vows' then i.data->'temple' end
  )), (
    select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'slot', image.slot, 'draftId', i.id, 'assetId', a.asset_id, 'bytes', a.size_bytes,
      'alt', yugma_private.public_text(image.photo->'alt'),
      'caption', yugma_private.public_text(image.photo->'caption'),
      'focalPosition', case when jsonb_typeof(image.photo->'focalPosition') = 'object'
        then jsonb_build_object('x', image.photo#>'{focalPosition,x}', 'y', image.photo#>'{focalPosition,y}') end
    )) order by image.ordinal, image.slot), '[]'::jsonb)
    from (
      select case when p.registry_key = 'noor' then 'noor-' else 'gallery-' end
        || (gallery.ordinal - 1) as slot, gallery.photo, gallery.ordinal
      from jsonb_array_elements(case when p.registry_key in ('noor','temple-vows','mazha','baptism','all-of-us','contact-sheet','wedding-issue','under-the-same-sky','after-hours','wedding-gazette')
          and jsonb_typeof(i.data->'gallery') = 'array' then i.data->'gallery' else '[]'::jsonb end)
        with ordinality as gallery(photo, ordinal)
      union all
      select 'issueVenue', i.data->'issueVenue', 100
      where p.registry_key = 'wedding-issue' and i.data ? 'issueVenue'
        and i.data->'showVenueImage' = 'true'::jsonb
      union all
      select named.slot, named.photo, 0
      from jsonb_each(case
        when p.registry_key in ('scribbled-with-love','the-terrace','vow-in-velvet')
          and jsonb_typeof(i.data#>'{scribbled,photos}') = 'object' then i.data#>'{scribbled,photos}'
        when p.registry_key = 'nayanakavya' and jsonb_typeof(i.data#>'{entreNous,photos}') = 'object'
          then i.data#>'{entreNous,photos}'
        else '{}'::jsonb end) named(slot, photo)
      where (p.registry_key = 'nayanakavya' and named.slot in ('partnerOneEyes','partnerTwoEyes',
          'partnerOnePortrait','partnerTwoPortrait','gallerySea','galleryTogether','galleryFlowers'))
        or (p.registry_key in ('scribbled-with-love','the-terrace','vow-in-velvet')
          and named.slot in ('storyPortrait','storyDetail','galleryPortrait','gallerySunset','galleryHands'))
    ) image
    cross join lateral yugma_private.staged_public_cover(i.id, i.owner_id, image.photo->>'src') a
  )
  from public.get_checkout_publication(p_slug, p_mode) p
  join public.invitations i on i.share_slug = p_slug
  where p.registry_key in ('noor','scribbled-with-love','vow-in-velvet','the-terrace',
    'temple-vows','nayanakavya','mazha','baptism','all-of-us','contact-sheet','wedding-issue','under-the-same-sky','after-hours','wedding-gazette');
$$;

create or replace function public.publish_test_invitation(
  p_owner uuid, p_id uuid, p_version integer, p_title text, p_slug text
) returns text language plpgsql set search_path = '' as $$
declare
  invitation public.invitations%rowtype;
  cover_src text;
begin
  if p_title is null or char_length(btrim(p_title)) not between 1 and 170
    or p_slug is null or char_length(p_slug) not between 3 and 80
    or p_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or p_version is null then
    return 'invalid';
  end if;

  select * into invitation from public.invitations where id = p_id and owner_id = p_owner for update;
  if not found then return 'missing'; end if;
  if invitation.schema_version <> 1 or (
    invitation.status <> 'draft' and
    (invitation.status <> 'published' or invitation.test_publication_title is null)
  ) then return 'missing'; end if;
  if not exists (select 1 from public.orders o join public.templates t on t.id = o.template_id
    where (o.invitation_id, o.owner_id, o.template_id) = (invitation.id, invitation.owner_id, invitation.template_id)
      and (t.registry_key in ('afterglow','heirloom')
        or (t.registry_key in ('noor','scribbled-with-love','vow-in-velvet','the-terrace',
          'temple-vows','nayanakavya','mazha','baptism','all-of-us','contact-sheet','wedding-issue','under-the-same-sky','after-hours','wedding-gazette')
          and (invitation.status = 'published' or (t.status = 'active' and t.draft_eligible))))
      and o.status = 'test_verified'
      and o.test_entitlement = 'active') then return 'unpaid'; end if;
  if invitation.status = 'published' then return 'published'; end if;
  if invitation.version <> p_version then return 'stale'; end if;

  cover_src := invitation.data #>> '{coverImage,src}';
  if cover_src is not null and not exists (
    select 1 from yugma_private.staged_public_cover(invitation.id, invitation.owner_id, cover_src)
  ) then return 'invalid_media'; end if;

  update public.invitations set status = 'published', test_publication_title = btrim(p_title),
    share_slug = p_slug, published_at = statement_timestamp() where id = invitation.id;
  return 'published';
exception when unique_violation then
  return 'slug_taken';
end;
$$;

create or replace function public.checkout_rsvp_is_open(p_slug text, p_mode text)
returns boolean language sql stable set search_path = '' as $$
  select exists (
    select 1 from public.get_checkout_publication(p_slug, p_mode) p
    join public.invitations i on i.share_slug = p_slug
    where p.registry_key in ('noor','scribbled-with-love','mazha','nayanakavya','all-of-us','contact-sheet','wedding-issue','under-the-same-sky','after-hours','wedding-gazette')
      and i.data#>'{rsvp,enabled}' = 'true'::jsonb
  );
$$;

-- Cover, four supporting photos, up to five event photos and two replacements.
create or replace function public.reserve_draft_media(
  p_owner uuid, p_draft uuid, p_id uuid, p_type text, p_size integer
) returns text language plpgsql set search_path = '' as $$
declare
  ready_limit integer;
  pending_count integer;
  ready_count integer;
begin
  select case when t.registry_key = 'wedding-issue' then 23 when t.registry_key in ('all-of-us','contact-sheet') then 20 when t.registry_key in ('wedding-gazette','after-hours', 'scribbled-with-love', 'the-terrace', 'mazha', 'temple-vows', 'nayanakavya') then 12 else 5 end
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
      where u.invitation_id = p_draft and u.created_at > clock_timestamp() - interval '1 hour') >= greatest(20, ready_limit)
  then return 'quota'; end if;

  insert into public.draft_media_uploads (id, invitation_id, owner_id, input_type, input_size)
    values (p_id, p_draft, p_owner, p_type, p_size);
  return 'reserved';
end
$$;
