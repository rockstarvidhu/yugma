begin;
do $$
declare
  guest jsonb;
begin
  guest := yugma_private.project_guest_invitation('{
    "couple":{"partnerOne":"Dev","partnerTwo":"Tara","brideSecond":true,
      "brideParent":"Lalitha","groomParent":"Ravi","brideLate":true,"private":"hidden"},
    "events":[{"id":"w","venue":{"name":"Garden","address":"River Lane","city":"Kochi","private":"hidden"}},
              {"id":"h","venue":{"pending":true}}],
    "music":{"enabled":true,"uploadId":"hidden"},"private":"hidden"
  }'::jsonb);
  if guest #> '{couple}' is distinct from '{"partnerOne":"Dev","partnerTwo":"Tara","brideSecond":true,
     "brideParent":"Lalitha","groomParent":"Ravi","brideLate":true}'::jsonb
     or guest #>> '{events,0,venue,city}' is distinct from 'Kochi'
     or guest #> '{events,1,venue,pending}' is distinct from 'true'::jsonb
     or guest::text like '%hidden%' then
    raise exception 'Unexpected wedding guest projection';
  end if;
end;
$$;
rollback;
