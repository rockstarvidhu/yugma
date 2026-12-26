-- One SELECT only. PostgreSQL 16+. No identifiers or invitation contents in output.
with schedule as (
 select i.id,i.status,t.registry_key='baptism' as baptism,
 (i.created_at at time zone 'Asia/Kolkata')::date as started,
 case when t.registry_key<>'baptism' and x.iso ~ '(Z|[+-][0-9]{2}:[0-9]{2})$'
  and pg_input_is_valid(x.iso,'timestamp with time zone')
  then (x.iso::timestamptz at time zone 'Asia/Kolkata')::date end as wedding
 from public.invitations i join public.templates t on t.id=i.template_id
 left join lateral (
 select event->>'startsAt' as iso
  from jsonb_array_elements(case when jsonb_typeof(i.data->'events')='array' then i.data->'events' else '[]' end) with ordinality as e(event, position)
  where t.registry_key <> 'temple-vows' or event ->> 'templePageId' is null
  order by case
    when event ->> 'id' = case t.registry_key
    when 'mazha' then i.data #>> '{mazha,mainEventId}'
    when 'noor' then i.data #>> '{noor,mainEventId}'
    when 'temple-vows' then i.data #>> '{temple,mainEventId}'
  end then 0
    when t.registry_key not in ('temple-vows', 'vow-in-velvet') and (event ->> 'motif' = 'wedding-rings'
      or (t.registry_key = 'the-terrace' and event ->> 'motif' = 'ceremony-arch')) then 1
    when t.registry_key not in ('temple-vows', 'vow-in-velvet', 'noor', 'mazha')
      and (event ->> 'motif' = 'ceremony-arch' or event ->> 'title' ~* '^(the )?wedding( ceremony)?$') then 2
    when t.registry_key not in ('temple-vows', 'noor', 'mazha')
      and coalesce(event ->> 'motif', '') <> 'reception'
      and (t.registry_key = 'vow-in-velvet' or coalesce(event ->> 'title', '') !~* '\mreception\M') then 3
    else 4
  end, case when t.registry_key = 'mazha' and pg_input_is_valid(event->>'startsAt','timestamp with time zone') then (event ->> 'startsAt')::timestamptz end, position
  limit 1) x on true
), deadlines as (
 select *, (wedding+interval '3 months')::date as expiry, (statement_timestamp() at time zone 'Asia/Kolkata')::date as today from schedule
)
select count(*) as total, count(*) filter(where baptism) as exempt_baptism,
 count(*) filter(where not baptism and wedding is null) as unresolved,
 count(*) filter(where not baptism and wedding is null and status='published') as unresolved_published,
 count(*) filter(where wedding not between started and started+interval '1 year') as legacy_outside_window,
 count(*) filter(where wedding+4<=today and expiry>today) as lock_date_reached,
 count(*) filter(where expiry<=today) as overdue,
 count(*) filter(where expiry<=today and status='published') as overdue_published,
 count(*) filter(where expiry<=date '2027-01-01') as by_launch,
 (select count(*) from public.assets where invitation_id in (select id from deadlines where expiry<=today)) as overdue_assets,
 (select count(*) from public.assets where object_key<>'draft-media/'||invitation_id||'/'||id) as nonstandard_keys,
 (select count(*) from public.orders where invitation_id in (select id from deadlines where expiry<=today)) as orders_to_preserve
from deadlines;
