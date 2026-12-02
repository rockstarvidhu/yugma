-- Use the existing active test-entitlement boundary. This read projection
-- does not change checkout or the transaction that can publish a draft.
create function public.get_test_scrapbook(p_slug text)
returns table (content jsonb, media jsonb)
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'scribbled', jsonb_strip_nulls(jsonb_build_object(
      'heroMode', i.data #> '{scribbled,heroMode}',
      'customEventOrder', i.data #> '{scribbled,customEventOrder}',
      'annotation', i.data #> '{scribbled,annotation}',
      'announcement', i.data #> '{scribbled,announcement}',
      'city', i.data #> '{scribbled,city}',
      'storyHeading', i.data #> '{scribbled,storyHeading}',
      'storyEnding', i.data #> '{scribbled,storyEnding}',
      'memoriesNote', i.data #> '{scribbled,memoriesNote}',
      'dateOnlyEventIds', i.data #> '{scribbled,dateOnlyEventIds}'
    )),
    'events', (
      select jsonb_agg(e.event || jsonb_strip_nulls(jsonb_build_object(
        'motif', i.data -> 'events' -> (e.n::integer - 1) -> 'motif',
        'endsAt', i.data -> 'events' -> (e.n::integer - 1) -> 'endsAt',
        'venue', (e.event -> 'venue') || jsonb_strip_nulls(jsonb_build_object(
          'coordinates', case when jsonb_typeof(i.data #> array['events',(e.n::integer - 1)::text,'venue','coordinates']) = 'object' then jsonb_build_object(
            'latitude', i.data #> array['events',(e.n::integer - 1)::text,'venue','coordinates','latitude'],
            'longitude', i.data #> array['events',(e.n::integer - 1)::text,'venue','coordinates','longitude']
          ) end,
          'placeId', i.data #> array['events',(e.n::integer - 1)::text,'venue','placeId'],
          'arrivalNote', i.data #> array['events',(e.n::integer - 1)::text,'venue','arrivalNote']
        ))
        )) order by e.n)
      from jsonb_array_elements(p.data -> 'events') with ordinality as e(event,n)
    )
  ),
  coalesce((
    select jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
      'slot', item.slot, 'draftId', i.id, 'assetId', a.asset_id, 'bytes', a.size_bytes,
      'alt', item.photo -> 'alt', 'caption', item.photo -> 'caption',
      'focalPosition', item.photo -> 'focalPosition'
    )))
    from jsonb_each(case when jsonb_typeof(i.data #> '{scribbled,photos}') = 'object'
      then i.data #> '{scribbled,photos}' else '{}'::jsonb end) as item(slot,photo)
    cross join lateral yugma_private.staged_public_cover(i.id,i.owner_id,item.photo ->> 'src') a
    where item.slot in ('storyPortrait','storyDetail','galleryPortrait','gallerySunset','galleryHands')
  ), '[]'::jsonb)
  from public.get_checkout_publication(p_slug, 'test') p
  join public.invitations i on i.share_slug = p_slug
  where p.registry_key = 'scribbled-with-love';
$$;

revoke all on function public.get_test_scrapbook(text) from public, anon, authenticated, service_role;
grant execute on function public.get_test_scrapbook(text) to service_role;
