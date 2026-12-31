-- Selecting a different ceremony must affect the guest cover and the wedding day together.
do $$
declare
  data jsonb := '{"weddingStory":{"partnerOne":"Raj & Lila","text":"Our story","private":"redacted"},"events":[
    {"id":"first","motif":"wedding-rings","startsAt":"2027-01-02T10:30:00+05:30"},
    {"id":"second","primary":true,"startsAt":"2027-01-02T22:00:00Z","venue":{"name":"Lotus Hall","city":"Kochi"}}
  ]}';
  guest jsonb := yugma_private.project_guest_invitation(data);
begin
  if guest -> 'weddingStory' is distinct from '{"partnerOne":"Raj & Lila","text":"Our story"}'::jsonb then
    raise exception 'Expected only public story fields on the invitation';
  end if;
  if yugma_private.wedding_day('kalyani', data) is distinct from date '2027-01-03'
     or guest #> '{events,1,primary}' is distinct from 'true'::jsonb
     or guest #>> '{events,1,venue,city}' is distinct from 'Kochi' then
    raise exception 'Primary ceremony was lost in the guest projection or wedding day';
  end if;
  if yugma_private.wedding_day('noor',data || '{"noor":{"mainEventId":"first"}}'::jsonb)
     is distinct from date '2027-01-02' then
    raise exception 'The template-specific ceremony selector must take precedence';
  end if;
end;
$$;
