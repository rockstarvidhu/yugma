-- Carry only the validated optional zoom through the existing guest projections.
create or replace function public.get_test_publication(p_slug text)
returns table (registry_key text, title text, data jsonb, schema_version integer,
  cover_draft_id uuid, cover_asset_id uuid, cover_size integer, cover jsonb)
language sql stable set search_path = '' as $$
  select t.registry_key, i.test_publication_title, yugma_private.project_guest_invitation(i.data),
    i.schema_version, case when a.asset_id is not null then i.id end, a.asset_id, a.size_bytes,
    case when a.asset_id is not null then jsonb_strip_nulls(jsonb_build_object(
      'alt', yugma_private.public_text(i.data #> '{coverImage,alt}'),
      'focalPosition', case when jsonb_typeof(i.data #> '{coverImage,focalPosition}') = 'object'
        then jsonb_build_object('x', i.data #> '{coverImage,focalPosition,x}',
          'y', i.data #> '{coverImage,focalPosition,y}',
          'zoom', case when i.data #> '{coverImage,focalPosition,zoom}' between '1'::jsonb and '2.5'::jsonb then i.data #> '{coverImage,focalPosition,zoom}' end) end
      )) end
  from public.invitations i
  join public.templates t on t.id = i.template_id
  left join lateral yugma_private.staged_public_cover(i.id, i.owner_id, i.data #>> '{coverImage,src}') a on true
  where (i.wedding_expires_at is null or i.wedding_expires_at > statement_timestamp()) and i.share_slug = p_slug and i.status = 'published' and i.test_publication_title is not null
    and exists (select 1 from public.orders o where o.invitation_id = i.id
      and o.owner_id = i.owner_id and o.template_id = i.template_id
      and o.status = 'test_verified' and o.test_entitlement = 'active');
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
    'scribbled', case when p.registry_key in ('kalyani','scribbled-with-love', 'vow-in-velvet')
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
        then jsonb_build_object('x', image.photo#>'{focalPosition,x}', 'y', image.photo#>'{focalPosition,y}',
          'zoom', case when image.photo#>'{focalPosition,zoom}' between '1'::jsonb and '2.5'::jsonb then image.photo#>'{focalPosition,zoom}' end) end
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
        when p.registry_key in ('kalyani','scribbled-with-love','the-terrace','vow-in-velvet')
          and jsonb_typeof(i.data#>'{scribbled,photos}') = 'object' then i.data#>'{scribbled,photos}'
        when p.registry_key = 'nayanakavya' and jsonb_typeof(i.data#>'{entreNous,photos}') = 'object'
          then i.data#>'{entreNous,photos}'
        else '{}'::jsonb end) named(slot, photo)
      where (p.registry_key = 'nayanakavya' and named.slot in ('partnerOneEyes','partnerTwoEyes',
          'partnerOnePortrait','partnerTwoPortrait','gallerySea','galleryTogether','galleryFlowers'))
        or (p.registry_key in ('kalyani','scribbled-with-love','the-terrace','vow-in-velvet')
          and (named.slot in ('storyPortrait','storyDetail','galleryPortrait','gallerySunset','galleryHands')
            or (p.registry_key = 'kalyani' and named.slot in ('childhoodOne','childhoodTwo'))))
    ) image
    cross join lateral yugma_private.staged_public_cover(i.id, i.owner_id, image.photo->>'src') a
  )
  from public.get_checkout_publication(p_slug, p_mode) p
  join public.invitations i on i.share_slug = p_slug
  where p.registry_key in ('noor','the-long-way','kalyani','scribbled-with-love','vow-in-velvet','the-terrace',
    'temple-vows','nayanakavya','mazha','baptism','all-of-us','contact-sheet','wedding-issue','under-the-same-sky','after-hours','wedding-gazette');
$$;
