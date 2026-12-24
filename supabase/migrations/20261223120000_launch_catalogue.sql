-- One-time launch activation. Leave retired templates and historical orders alone.
insert into public.templates (slug, registry_key, status, draft_eligible, price_in_paise, currency)
values ('the-long-way', 'the-long-way', 'active', true, 129900, 'INR')
on conflict (registry_key) do nothing;

update public.templates set status = 'active', draft_eligible = true
where registry_key in ('mazha','noor','scribbled-with-love','the-terrace',
  'temple-vows','nayanakavya','vow-in-velvet','the-long-way')
  and (status = 'demo' or (status = 'active' and not draft_eligible));

-- The receipt queue is accessed by its owner through restricted definer functions.
alter table yugma_private.payment_receipts enable row level security;

-- Extend only the two commercial allowlists. The illustrated design has no guest photo or RSVP slots.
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
        or (t.registry_key in ('noor','the-long-way','kalyani','scribbled-with-love','vow-in-velvet','the-terrace',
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
