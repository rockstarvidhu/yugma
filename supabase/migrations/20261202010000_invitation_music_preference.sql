-- Expose the optional guest music preference without exposing track metadata.
-- The application picks an approved soundtrack from the template registry.
create or replace function yugma_private.project_guest_invitation(p_data jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'couple', jsonb_build_object(
      'partnerOne', yugma_private.public_text(p_data #> '{couple,partnerOne}'),
      'partnerTwo', yugma_private.public_text(p_data #> '{couple,partnerTwo}')
    ),
    'music', case when jsonb_typeof(p_data #> '{music,enabled}') = 'boolean'
      then jsonb_build_object('enabled', p_data #> '{music,enabled}') end,
    'timeZone', yugma_private.public_text(p_data -> 'timeZone'),
    'welcomeNote', yugma_private.public_text(p_data -> 'welcomeNote'),
    'closingNote', yugma_private.public_text(p_data -> 'closingNote'),
    'hosts', (
      select jsonb_agg(host.item order by host.ordinal)
      from jsonb_array_elements(
        case when jsonb_typeof(p_data -> 'hosts') = 'array' then p_data -> 'hosts' else '[]'::jsonb end
      ) with ordinality as host(item, ordinal)
      where jsonb_typeof(host.item) = 'string'
    ),
    'events', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', yugma_private.public_text(e.item -> 'id'), 'title', yugma_private.public_text(e.item -> 'title'), 'startsAt', yugma_private.public_text(e.item -> 'startsAt'),
        'location', yugma_private.public_text(e.item -> 'location'), 'description', yugma_private.public_text(e.item -> 'description'), 'dressCode', yugma_private.public_text(e.item -> 'dressCode'),
        'venue', jsonb_build_object(
          'name', yugma_private.public_text(e.item #> '{venue,name}'), 'address', yugma_private.public_text(e.item #> '{venue,address}'),
          'mapsUrl', case when e.item #>> '{venue,mapsUrl}' ~*
            $url$^https?://[^/?#[:space:]\\@]+([/?#]|$)$url$
            then yugma_private.public_text(e.item #> '{venue,mapsUrl}') end
        )
      ) order by e.ordinal), '[]'::jsonb)
      from jsonb_array_elements(
        case when jsonb_typeof(p_data -> 'events') = 'array' then p_data -> 'events' else '[]'::jsonb end
      ) with ordinality as e(item, ordinal)
    )
  ));
$$;
