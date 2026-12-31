-- Match weddingIndex for new primary selections. Preserve existing ranks, ACLs and stored dates.
create or replace function yugma_private.wedding_day(p_key text, p_data jsonb)
returns date language plpgsql stable set search_path = '' as $$
declare
  event_start text;
  main_event_id text := case p_key
    when 'mazha' then p_data #>> '{mazha,mainEventId}'
    when 'noor' then p_data #>> '{noor,mainEventId}'
    when 'temple-vows' then p_data #>> '{temple,mainEventId}'
  end;
begin
  if jsonb_typeof(p_data -> 'events') is distinct from 'array' then return null; end if;

  select event ->> 'startsAt' into event_start
  from jsonb_array_elements(p_data -> 'events') with ordinality as e(event, position)
  where p_key <> 'temple-vows' or event ->> 'templePageId' is null
  order by case
    when event ->> 'id' = main_event_id then 0
    when p_key not in ('noor', 'mazha', 'temple-vows', 'baptism') and event -> 'primary' = 'true'::jsonb then 0
    when p_key not in ('temple-vows', 'vow-in-velvet') and (event ->> 'motif' = 'wedding-rings'
      or (p_key = 'the-terrace' and event ->> 'motif' = 'ceremony-arch')) then 1
    when p_key not in ('temple-vows', 'vow-in-velvet', 'noor', 'mazha')
      and (event ->> 'motif' = 'ceremony-arch' or event ->> 'title' ~* '^(the )?wedding( ceremony)?$') then 2
    when p_key not in ('temple-vows', 'noor', 'mazha')
      and coalesce(event ->> 'motif', '') <> 'reception'
      and (p_key = 'vow-in-velvet' or coalesce(event ->> 'title', '') !~* '\mreception\M') then 3
    else 4
  end, case when p_key = 'mazha' then (event ->> 'startsAt')::timestamptz end, position
  limit 1;

  if event_start is null or event_start !~ '(Z|[+-][0-9]{2}:[0-9]{2})$' then return null; end if;

  return (event_start::timestamptz at time zone 'Asia/Kolkata')::date;
exception when invalid_parameter_value or invalid_datetime_format or datetime_field_overflow then
  return null;
end;
$$;


create or replace function yugma_private.project_guest_invitation(p_data jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_strip_nulls(jsonb_build_object(
    'couple', jsonb_build_object(
      'partnerOne', yugma_private.public_text(p_data #> '{couple,partnerOne}'),
      'partnerTwo', yugma_private.public_text(p_data #> '{couple,partnerTwo}')
    ),
    'music', case when jsonb_typeof(p_data #> '{music,enabled}') = 'boolean'
      then jsonb_build_object('enabled', p_data #> '{music,enabled}',
        'useUpload', case when p_data #> '{music,useUpload}' = 'true'::jsonb and p_data #> '{music,enabled}' = 'true'::jsonb then true end) end,
    'timeZone', yugma_private.public_text(p_data -> 'timeZone'),
    'weddingStory', case when jsonb_typeof(p_data -> 'weddingStory') = 'object' then jsonb_build_object(
      'text', yugma_private.public_text(p_data #> '{weddingStory,text}'),
      'partnerOne', yugma_private.public_text(p_data #> '{weddingStory,partnerOne}'),
      'partnerTwo', yugma_private.public_text(p_data #> '{weddingStory,partnerTwo}')
    ) end,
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
        'primary', case when e.item -> 'primary' = 'true'::jsonb then true end,
        'id', yugma_private.public_text(e.item -> 'id'), 'title', yugma_private.public_text(e.item -> 'title'), 'startsAt', yugma_private.public_text(e.item -> 'startsAt'),
        'location', yugma_private.public_text(e.item -> 'location'), 'description', yugma_private.public_text(e.item -> 'description'), 'dressCode', yugma_private.public_text(e.item -> 'dressCode'),
        'venue', jsonb_build_object(
          'city', yugma_private.public_text(e.item #> '{venue,city}'),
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
