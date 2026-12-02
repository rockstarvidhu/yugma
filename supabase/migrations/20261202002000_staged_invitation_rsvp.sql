create table public.invitation_test_rsvps (
  invitation_id uuid not null,
  owner_id uuid not null,
  request_id uuid not null,
  guest_name text not null check (char_length(btrim(guest_name)) between 1 and 100),
  guest_count smallint not null check (guest_count between 0 and 4),
  message text check (char_length(message) <= 300),
  created_at timestamptz not null default clock_timestamp(),
  primary key (invitation_id, request_id),
  foreign key (invitation_id, owner_id) references public.invitations(id, owner_id) on delete cascade
);
create index invitation_test_rsvps_order on public.invitation_test_rsvps(invitation_id, created_at desc);
alter table public.invitation_test_rsvps enable row level security;
revoke all on public.invitation_test_rsvps from public, anon, authenticated, service_role;
grant select on public.invitation_test_rsvps to authenticated;
grant select, insert on public.invitation_test_rsvps to service_role;
create policy invitation_test_rsvps_owner_read on public.invitation_test_rsvps for select to authenticated using (
  owner_id = (select auth.uid())
  and (select auth.jwt()->>'is_anonymous') is distinct from 'true'
);

create function public.test_rsvp_is_open(p_slug text)
returns boolean language sql stable set search_path = '' as $$
  select exists (
    select 1 from public.invitations i
    where i.share_slug = p_slug and i.data #> '{rsvp,enabled}' = 'true'::jsonb
      and exists (select 1 from public.get_checkout_publication(p_slug, 'test') p
        where p.registry_key = 'scribbled-with-love')
  );
$$;

create function public.record_test_rsvp(
  p_slug text, p_request uuid, p_name text, p_guests integer, p_message text
) returns text language plpgsql set search_path = '' as $$
declare
  entry public.invitations%rowtype;
  response public.invitation_test_rsvps%rowtype;
begin
  if p_request is null or p_name is null or char_length(btrim(p_name)) not between 1 and 100
    or p_guests is null or p_guests not between 0 and 4 or char_length(p_message) > 300
  then return 'closed'; end if;

  -- Lock first to serialize per-invitation idempotency and rate checks.
  select i.* into entry from public.invitations i
    where i.share_slug = p_slug and i.status = 'published' and i.test_publication_title is not null
    for update;
  if not found or not public.test_rsvp_is_open(p_slug) then return 'closed'; end if;

  select r.* into response from public.invitation_test_rsvps r
    where r.invitation_id = entry.id and r.request_id = p_request;
  if found then
    if response.guest_name = btrim(p_name) and response.guest_count = p_guests
      and response.message is not distinct from p_message then return 'duplicate'; end if;
    return 'conflict';
  end if;

  if (select count(*) from public.invitation_test_rsvps r where r.invitation_id = entry.id) >= 300
    or (select count(*) from public.invitation_test_rsvps r where r.invitation_id = entry.id
      and r.created_at > clock_timestamp() - interval '1 minute') >= 30
  then return 'limited'; end if;

  insert into public.invitation_test_rsvps(invitation_id, owner_id, request_id, guest_name, guest_count, message)
    values (entry.id, entry.owner_id, p_request, btrim(p_name), p_guests, p_message);
  return 'saved';
end
$$;

revoke all on function public.test_rsvp_is_open(text),
  public.record_test_rsvp(text,uuid,text,integer,text) from public, anon, authenticated, service_role;
grant execute on function public.test_rsvp_is_open(text),
  public.record_test_rsvp(text,uuid,text,integer,text) to service_role;
