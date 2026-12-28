-- Server-only MP3 reservations. Objects share the UUID namespace already
-- swept on draft discard and wedding expiry. They do not consume photo slots.
create table yugma_private.invitation_music (
  track_id uuid primary key,
  draft_id uuid not null,
  owner_id uuid not null,
  size_bytes integer not null check (size_bytes between 1 and 4000000),
  created_at timestamptz not null default now(),
  ready boolean not null default false,
  foreign key (draft_id,owner_id) references public.invitations(id,owner_id) on delete cascade
);
create index invitation_music_draft on yugma_private.invitation_music (draft_id);
alter table yugma_private.invitation_music enable row level security;
revoke all on yugma_private.invitation_music from public,anon,authenticated;
grant select,insert,update on yugma_private.invitation_music to service_role;

create function public.reserve_invitation_music(p_owner uuid,p_draft uuid,p_track uuid,p_size integer)
returns text language plpgsql set search_path='' as $$
begin
  perform 1 from public.invitations i join public.templates t on t.id=i.template_id
  where i.id=p_draft and i.owner_id=p_owner and i.status='draft' and t.draft_eligible
    and (i.wedding_expires_at is null or i.wedding_expires_at>now()) for update of i;
  if not found or public.wedding_locked(p_draft) then return 'missing'; end if;
  if (select count(*) from yugma_private.invitation_music where draft_id=p_draft
      and (ready or created_at>now()-interval '10 minutes')) >= 5 then return 'quota'; end if;
  insert into yugma_private.invitation_music(track_id,draft_id,owner_id,size_bytes)
  values(p_track,p_draft,p_owner,p_size);
  return 'reserved';
end;
$$;

create function public.finish_invitation_music(p_owner uuid,p_draft uuid,p_track uuid)
returns boolean language plpgsql set search_path='' as $$
begin
  perform 1 from public.invitations i where i.id=p_draft and i.owner_id=p_owner
    and i.status='draft' and (i.wedding_expires_at is null or i.wedding_expires_at>now()) for update;
  if not found or public.wedding_locked(p_draft) then return false; end if;
  update yugma_private.invitation_music set ready=true where track_id=p_track
    and owner_id=p_owner and draft_id=p_draft and created_at>now()-interval '10 minutes';
  return found;
end;
$$;

create function public.get_owner_music(p_owner uuid,p_draft uuid,p_track uuid)
returns table(draft_id uuid,track_id uuid,size_bytes integer)
language sql stable set search_path='' as $$
  select m.draft_id,m.track_id,m.size_bytes from yugma_private.invitation_music m
  join public.invitations i on i.id=m.draft_id and i.owner_id=m.owner_id
  where m.ready and m.owner_id=p_owner and m.draft_id=p_draft and m.track_id=p_track
    and i.status in ('draft','published') and (i.wedding_expires_at is null or i.wedding_expires_at>now());
$$;

create function public.get_guest_music(p_slug text,p_mode text)
returns table(draft_id uuid,track_id uuid,size_bytes integer)
language sql stable set search_path='' as $$
  select m.draft_id,m.track_id,m.size_bytes from public.invitations i
  join yugma_private.invitation_music m on m.draft_id=i.id and m.owner_id=i.owner_id
  where i.share_slug=p_slug and i.status='published' and m.ready
    and exists(select 1 from public.get_checkout_publication(p_slug,p_mode))
    and i.data#>'{music,enabled}'='true'::jsonb and i.data#>'{music,useUpload}'='true'::jsonb
    and i.data#>>'{music,uploadId}'=m.track_id::text;
$$;

revoke all on function public.reserve_invitation_music(uuid,uuid,uuid,integer),
  public.finish_invitation_music(uuid,uuid,uuid),public.get_owner_music(uuid,uuid,uuid),
  public.get_guest_music(text,text) from public,anon,authenticated;
grant execute on function public.reserve_invitation_music(uuid,uuid,uuid,integer),
  public.finish_invitation_music(uuid,uuid,uuid),public.get_owner_music(uuid,uuid,uuid),
  public.get_guest_music(text,text) to service_role;

create function yugma_private.check_music_reference() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.status='revoked' and new.data='{}'::jsonb then
    delete from yugma_private.invitation_music where draft_id=new.id;
  elsif (new.data#>'{music,useUpload}'='true'::jsonb or new.data#>'{music,uploadId}' is not null)
    and not exists(select 1 from yugma_private.invitation_music m where m.ready
      and m.draft_id=new.id and m.owner_id=new.owner_id and m.track_id::text=new.data#>>'{music,uploadId}')
    then raise exception 'Invalid music selection' using errcode='23514';
  end if;
  return new;
end;
$$;
revoke all on function yugma_private.check_music_reference() from public,anon,authenticated;
create trigger check_music_reference before insert or update of data on public.invitations
  for each row execute function yugma_private.check_music_reference();

-- Only the selection is public, never the storage reference.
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
