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


alter function yugma_private.guest_link_expiry(text,jsonb) rename to legacy_guest_expiry;
create function yugma_private.guest_link_expiry(p_key text,p_data jsonb)
returns timestamptz language sql stable set search_path='' as $$
  select case when p_key='baptism' then yugma_private.legacy_guest_expiry(p_key,p_data)
    else (yugma_private.wedding_day(p_key,p_data)+interval '3 months') at time zone 'Asia/Kolkata' end;
$$;
revoke all on function yugma_private.guest_link_expiry(text,jsonb) from public,anon,authenticated;
grant execute on function yugma_private.guest_link_expiry(text,jsonb) to service_role;
grant execute on function yugma_private.wedding_day(text,jsonb) to service_role;
alter table public.invitations add column started_on date, add column wedding_on date, add column locks_at timestamptz, add column wedding_expires_at timestamptz;
create index invitations_retention_idx on public.invitations(wedding_expires_at) where wedding_expires_at is not null;
create index wedding_lock_idx on public.invitations(locks_at) where status='published';
create table yugma_private.wedding_jobs (
 invitation_id uuid primary key, notice_id uuid not null default gen_random_uuid(),
 first_attempt timestamptz, next_attempt timestamptz, sent_at timestamptz,
 purged_at timestamptz, swept_at timestamptz
);
revoke all on yugma_private.wedding_jobs from public, anon, authenticated, service_role;
create or replace function yugma_private.maintain_invitation()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'draft' then
      raise exception 'Invitations must start as drafts' using errcode = '23514';
    end if;
    return new;
  end if;

  -- Only the exact empty payload may replace an expired invitation referenced by orders.
  if old.wedding_on is not null and old.wedding_expires_at <= statement_timestamp() and new.status = 'revoked'
     and new.data = '{}'::jsonb and new.test_publication_title is null
     and new.share_slug is null and new.published_at is null then
    new.version := old.version + 1;
    new.updated_at := statement_timestamp();
    return new;
  end if;
  if old.status = 'draft' and new.status = 'published' and new.test_publication_title is not null then
    if not exists (select 1 from public.orders o where o.invitation_id = new.id
      and o.owner_id = new.owner_id and o.template_id = new.template_id
      and o.status = 'test_verified' and o.test_entitlement = 'active') then
      raise exception 'Verified test order required' using errcode = '23514';
    end if;
  else
    if old.test_publication_title is distinct from new.test_publication_title then
      raise exception 'Test publication title is immutable' using errcode = '23514';
    end if;
    if old.test_publication_title is not null and
      row(old.share_slug, old.published_at) is distinct from row(new.share_slug, new.published_at)
    then
      raise exception 'Test publication link is immutable' using errcode = '23514';
    end if;
    if old.status is distinct from new.status then
      if not (
        (old.status = 'draft' and new.status = 'payment_pending')
        or (old.status = 'payment_pending' and new.status in ('draft', 'paid'))
        or (old.status = 'paid' and new.status in ('published', 'revoked'))
        or (old.status = 'published' and new.status = 'revoked')
      ) then
        raise exception 'Invalid invitation status transition' using errcode = '23514';
      end if;
      if new.status in ('paid', 'published') and not exists (
        select 1 from public.orders where invitation_id = new.id and status = 'captured'
      ) then
        raise exception 'Captured order required' using errcode = '23514';
      end if;
    end if;
  end if;

  if old.status <> 'draft' and (
    old.data is distinct from new.data or old.schema_version is distinct from new.schema_version
  ) then
    raise exception 'Only draft invitation data can be updated' using errcode = '23514';
  end if;
  new.version := old.version + 1;
  new.updated_at := statement_timestamp();
  return new;
end;
$$;


create function public.wedding_locked(p_id uuid)
returns boolean language sql stable security definer set search_path='' as $$
  select exists(select from public.invitations i where i.id=p_id and
    (i.wedding_expires_at<=statement_timestamp() or (i.locks_at<=statement_timestamp() and
      (i.status in ('published','paid','revoked') or exists(select from public.orders o
        where o.invitation_id=i.id and (o.verified_at is not null or o.status in ('captured','test_verified')))))));
$$;
revoke all on function public.wedding_locked(uuid) from public,anon,authenticated;
grant execute on function public.wedding_locked(uuid) to service_role;

create function yugma_private.guard_wedding_media()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if public.wedding_locked(new.invitation_id) then
    raise exception 'Wedding preserved' using errcode='23514';
  end if;
  return new;
end;
$$;
revoke all on function yugma_private.guard_wedding_media() from public,anon,authenticated;
create trigger guard_wedding_upload before insert on public.draft_media_uploads
  for each row execute function yugma_private.guard_wedding_media();
create trigger guard_wedding_asset before insert or update on public.assets
  for each row execute function yugma_private.guard_wedding_media();

create function yugma_private.enforce_wedding_window()
returns trigger language plpgsql security definer set search_path='' as $$
declare
  k text;
  today date := (statement_timestamp() at time zone 'Asia/Kolkata')::date;
  previous_day date;
begin
  select registry_key into strict k from public.templates where id = new.template_id;
  if tg_op='INSERT' then
    new.started_on := coalesce(new.started_on,today);
    if new.started_on > today then raise exception 'Invalid wedding window' using errcode='23514'; end if;
  else
    new.started_on := old.started_on;
    if old.wedding_expires_at <= statement_timestamp() then
      if new.status='revoked' and new.data='{}'::jsonb and new.share_slug is null
         and exists (select from yugma_private.wedding_jobs where invitation_id=old.id and purged_at is not null) then
        new.wedding_on := null;
        new.locks_at := null;
        new.started_on := null;
        new.wedding_expires_at := '-infinity';
        return new;
      end if;
      raise exception 'Invalid wedding window' using errcode='23514';
    end if;
    if old.locks_at <= statement_timestamp() and (new.data is distinct from old.data or new.status='draft')
       and public.wedding_locked(old.id) then
      raise exception 'Wedding preserved' using errcode='23514';
    end if;
    previous_day := old.wedding_on;
  end if;
  if k='baptism' then return new; end if;
  new.wedding_on := yugma_private.wedding_day(k,new.data);
  if new.wedding_on is distinct from previous_day then
    if previous_day < today or new.wedding_on < today
       or new.wedding_on > (new.started_on + interval '1 year')::date then
      raise exception 'Invalid wedding window' using errcode='23514';
    end if;
  end if;
  if new.wedding_on is null and (new.status in ('published','payment_pending','paid')
    or exists(select from public.orders where invitation_id=new.id and status in ('test_verified','captured'))) then
    raise exception 'Invalid wedding window' using errcode='23514';
  end if;
  if tg_op='UPDATE' and new.wedding_on is not distinct from old.wedding_on then
    new.locks_at := old.locks_at;
    new.wedding_expires_at := old.wedding_expires_at;
    return new;
  end if;
  new.locks_at := (new.wedding_on + 4)::timestamp at time zone 'Asia/Kolkata';
  new.wedding_expires_at := (new.wedding_on + interval '3 months') at time zone 'Asia/Kolkata';
  return new;
end;
$$;

-- Atomic metadata backfill only. Preserve versions, content and timestamps.
alter table public.invitations disable trigger invitations_before_write;
update public.invitations i set started_on=(i.created_at at time zone 'Asia/Kolkata')::date,
  wedding_on=case when t.registry_key <> 'baptism' then yugma_private.wedding_day(t.registry_key,i.data) end
from public.templates t where t.id=i.template_id;
update public.invitations set locks_at=(wedding_on+4)::timestamp at time zone 'Asia/Kolkata',
  wedding_expires_at=(wedding_on+interval '3 months') at time zone 'Asia/Kolkata'
  where wedding_on is not null;
alter table public.invitations enable trigger invitations_before_write;

create trigger invitations_wedding_window before insert or update on public.invitations
for each row execute function yugma_private.enforce_wedding_window();
create policy within_lifetime on public.invitations as restrictive for select to authenticated
  using (wedding_expires_at is null or wedding_expires_at > statement_timestamp());
create policy within_lifetime on public.assets as restrictive for select to authenticated
  using (exists(select from public.invitations i where i.id=invitation_id));
create policy within_lifetime on public.invitation_test_rsvps as restrictive for select to authenticated
  using (exists(select from public.invitations i where i.id=invitation_id));

create or replace function public.get_published_invitation(p_slug text)
returns table (
  share_slug text, registry_key text, data jsonb, schema_version integer, published_at timestamptz
)
language sql stable security definer set search_path = '' as $$
  select i.share_slug, t.registry_key, yugma_private.project_guest_invitation(i.data) ||
      case when t.registry_key = 'afterglow'
        and i.data #>> '{coverImage,src}' =
          'https://images.unsplash.com/photo-1754782540893-2122877f2975?auto=format&fit=crop&w=2400&q=80'
        and char_length(btrim(yugma_private.public_text(i.data #> '{coverImage,alt}') #>> '{}')) between 1 and 240
      then jsonb_build_object('coverImage', jsonb_strip_nulls(jsonb_build_object(
        'src', i.data #>> '{coverImage,src}',
        'alt', i.data #>> '{coverImage,alt}',
        'focalPosition', case
          when jsonb_typeof(i.data #> '{coverImage,focalPosition,x}') = 'number'
            and jsonb_typeof(i.data #> '{coverImage,focalPosition,y}') = 'number'
          then case
            when (i.data #>> '{coverImage,focalPosition,x}')::numeric between 0 and 1
              and (i.data #> '{coverImage,focalPosition,y}')::numeric between 0 and 1
            then jsonb_build_object(
              'x', i.data #> '{coverImage,focalPosition,x}',
              'y', i.data #> '{coverImage,focalPosition,y}')
          end
        end
      ))) else '{}'::jsonb end, i.schema_version, i.published_at
  from public.invitations i
  join public.templates t on t.id = i.template_id
  where (i.wedding_expires_at is null or i.wedding_expires_at > statement_timestamp()) and i.share_slug = p_slug and i.status = 'published' and i.test_publication_title is null
    and exists (select 1 from public.orders o where (o.invitation_id, o.owner_id, o.template_id) =
      (i.id, i.owner_id, i.template_id) and o.status = 'captured');
$$;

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
          'y', i.data #> '{coverImage,focalPosition,y}') end
      )) end
  from public.invitations i
  join public.templates t on t.id = i.template_id
  left join lateral yugma_private.staged_public_cover(i.id, i.owner_id, i.data #>> '{coverImage,src}') a on true
  where (i.wedding_expires_at is null or i.wedding_expires_at > statement_timestamp()) and i.share_slug = p_slug and i.status = 'published' and i.test_publication_title is not null
    and exists (select 1 from public.orders o where o.invitation_id = i.id
      and o.owner_id = i.owner_id and o.template_id = i.template_id
      and o.status = 'test_verified' and o.test_entitlement = 'active');
$$;

create or replace function public.get_checkout_publication(p_slug text, p_mode text)
returns table (registry_key text, title text, data jsonb, schema_version integer,
  cover_draft_id uuid, cover_asset_id uuid, cover_size integer, cover jsonb)
language sql stable set search_path = '' as $$
  select p.* from public.get_test_publication(p_slug) p
  where exists (
    select 1 from public.invitations i join public.orders o on o.invitation_id = i.id
    where i.share_slug = p_slug and o.owner_id = i.owner_id and o.template_id = i.template_id
      and o.payment_mode = p_mode and o.status = 'test_verified' and o.test_entitlement = 'active'
      and case when p.registry_key='baptism' then
        yugma_private.guest_link_expiry(p.registry_key, i.data) > statement_timestamp()
        else i.wedding_expires_at > statement_timestamp() end
  );
$$;

create or replace function public.create_started_draft(
  p_owner_id uuid, p_registry_key text, p_data jsonb, p_start date
)
returns table (
  id uuid, template_id uuid, registry_key text, data jsonb,
  schema_version integer, version integer, updated_at timestamptz, started_on date
)
language sql set search_path = ''
as $$
  with eligible as materialized (
    select t.id, t.registry_key
    from public.templates as t
    where t.registry_key = p_registry_key and t.draft_eligible
    for share
  ), created as (
    insert into public.invitations as i (owner_id, template_id, data, started_on)
    select p_owner_id, eligible.id, p_data, p_start from eligible
    returning i.id, i.template_id, i.data, i.schema_version, i.version, i.updated_at, i.started_on
  )
  select c.id, c.template_id, e.registry_key, c.data,
    c.schema_version, c.version, c.updated_at, c.started_on
  from created as c join eligible as e on e.id = c.template_id;
$$;

create or replace function public.reserve_razorpay_order(p_owner_id uuid, p_invitation_id uuid, p_mode text)
returns table (id uuid, amount_paise integer, currency text, reservation_token uuid, recovering boolean)
language plpgsql set search_path = '' as $$
declare
  claim uuid := gen_random_uuid();
  expires_at timestamptz := statement_timestamp() + interval '45 seconds';
begin
  if p_mode is null or p_mode not in ('test', 'live') then return; end if;

  -- Use the same invitation lock as capture, reconciliation and publication.
  perform 1 from public.invitations i
    where i.id = p_invitation_id and i.owner_id = p_owner_id and i.status = 'draft'
      and (i.locks_at > statement_timestamp() or exists
        (select from public.templates t where t.id=i.template_id and t.registry_key='baptism')) for update;
  if not found or exists (
    select 1 from public.orders o where o.invitation_id = p_invitation_id
      and starts_with(o.status, 'test_') and o.payment_mode <> p_mode
  ) then return; end if;

  return query
    insert into public.orders as o (
      invitation_id, owner_id, template_id, amount_paise, currency, status,
      payment_mode, reservation_token, reservation_expires_at
    )
    select i.id, i.owner_id, i.template_id, t.price_in_paise, t.currency, 'test_reserving',
      p_mode, claim, expires_at
    from public.invitations i join public.templates t on t.id = i.template_id
    where i.id = p_invitation_id and i.owner_id = p_owner_id and i.status = 'draft'
      and t.draft_eligible and t.status = 'active' and t.price_in_paise >= 100 and t.currency = 'INR'
    on conflict (invitation_id)
      where status in ('test_reserving', 'test_created', 'test_failed', 'test_processing', 'test_verified')
      do nothing
    returning o.id, o.amount_paise, o.currency, o.reservation_token, false;
  if found then return; end if;

  return query
    update public.orders as o set reservation_token = claim, reservation_expires_at = expires_at
    from public.invitations i join public.templates t on t.id = i.template_id
    where o.invitation_id = p_invitation_id and o.owner_id = p_owner_id and o.payment_mode = p_mode
      and o.status = 'test_reserving' and o.reservation_expires_at <= statement_timestamp()
      and i.id = o.invitation_id and i.status = 'draft' and t.draft_eligible and t.status = 'active'
    returning o.id, o.amount_paise, o.currency, o.reservation_token, true;
end;
$$;

-- Row locks and five-minute leases allow overlapping workers. The 23-hour
-- ceiling stays inside Resend's 24-hour idempotency period.
create function public.claim_wedding_notice(p_only uuid default null)
returns table(token uuid, recipient text, deletion_day date, slug text)
language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
  select i.id into target from public.invitations i
    join auth.users u on u.id=i.owner_id and u.email_confirmed_at is not null and u.email is not null
    left join yugma_private.wedding_jobs j on j.invitation_id=i.id
    where (p_only is null or i.id=p_only)
      and i.locks_at <= statement_timestamp() and i.locks_at > statement_timestamp()-interval '24 hours'
      and i.wedding_expires_at > statement_timestamp() and i.status='published' and i.share_slug is not null
      and exists(select from public.orders o where o.invitation_id=i.id and o.payment_mode='live'
        and o.status='test_verified' and o.test_entitlement='active')
      and j.sent_at is null and (j.next_attempt is null or j.next_attempt<=statement_timestamp())
      and (j.first_attempt is null or j.first_attempt>statement_timestamp()-interval '23 hours')
    order by i.locks_at,i.id limit 1 for update of i skip locked;
  if not found then return; end if;
  insert into yugma_private.wedding_jobs(invitation_id,first_attempt,next_attempt)
    values(target,statement_timestamp(),statement_timestamp()+interval '5 minutes')
    on conflict(invitation_id) do update set next_attempt=excluded.next_attempt;
  return query select j.notice_id,u.email::text,(i.wedding_expires_at at time zone 'Asia/Kolkata')::date,i.share_slug from yugma_private.wedding_jobs j
    join public.invitations i on i.id=j.invitation_id join auth.users u on u.id=i.owner_id
    where j.invitation_id=target and j.sent_at is null and u.email_confirmed_at is not null;
end;
$$;

create unique index wedding_notice_token on yugma_private.wedding_jobs(notice_id);
create function public.complete_wedding_notice(p_token uuid)
returns void language sql security definer set search_path='' as $$
  update yugma_private.wedding_jobs set sent_at=statement_timestamp(),next_attempt=null
    where notice_id=p_token and sent_at is null and purged_at is null;
$$;

-- Delete personal rows and enqueue the exact Storage namespace in the same transaction.
create function public.purge_due_wedding(p_only uuid default null)
returns uuid language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
  select i.id into target from public.invitations i
    where i.wedding_expires_at<=statement_timestamp() and i.wedding_on is not null
      and (p_only is null or i.id=p_only)
    order by i.wedding_expires_at,i.id limit 1 for update skip locked;
  if not found then return null; end if;
  insert into yugma_private.wedding_jobs(invitation_id,purged_at)
    values(target,statement_timestamp())
    on conflict(invitation_id) do update set purged_at=excluded.purged_at,next_attempt=null;
  delete from public.invitation_test_rsvps where invitation_id=target;
  delete from public.draft_media_uploads where invitation_id=target;
  delete from public.assets where invitation_id=target;
  if to_regclass('public.invitation_cart_dismissals') is not null then
    delete from public.invitation_cart_dismissals where invitation_id=target;
  end if;
  if exists (select from public.orders where invitation_id=target) then
    update public.invitations set data='{}',status='revoked',share_slug=null,published_at=null,
      test_publication_title=null where id=target;
  else
    delete from public.invitations where id=target;
  end if;
  return target;
end;
$$;

create function public.claim_wedding_sweep(p_only uuid default null)
returns uuid language sql security definer set search_path='' as $$
  update yugma_private.wedding_jobs set next_attempt=statement_timestamp()+interval '5 minutes'
  where invitation_id=(
    select invitation_id from yugma_private.wedding_jobs where purged_at is not null and swept_at is null
      and (next_attempt is null or next_attempt<=statement_timestamp())
      and (p_only is null or invitation_id=p_only)
      order by next_attempt nulls first,purged_at limit 1 for update skip locked
  ) returning invitation_id;
$$;

-- Require another empty listing after any pre-expiry uploads have timed out.
create function public.complete_wedding_sweep(p_id uuid)
returns void language sql security definer set search_path='' as $$
  update yugma_private.wedding_jobs set swept_at=statement_timestamp(),next_attempt=null
    where invitation_id=p_id and purged_at<=statement_timestamp()-interval '5 minutes' and swept_at is null;
$$;

revoke all on function yugma_private.wedding_day(text,jsonb), yugma_private.enforce_wedding_window()
  from public,anon,authenticated;
revoke all on function public.create_started_draft(uuid,text,jsonb,date),
  public.claim_wedding_notice(uuid),public.complete_wedding_notice(uuid),
  public.purge_due_wedding(uuid),public.claim_wedding_sweep(uuid),public.complete_wedding_sweep(uuid)
  from public,anon,authenticated;
grant execute on function public.create_started_draft(uuid,text,jsonb,date),
  public.claim_wedding_notice(uuid),public.complete_wedding_notice(uuid),
  public.purge_due_wedding(uuid),public.claim_wedding_sweep(uuid),public.complete_wedding_sweep(uuid)
  to service_role;
create or replace function public.list_checkout_publications(p_owner uuid, p_mode text, p_id uuid default null)
returns table (id uuid, share_slug text, test_publication_title text)
language sql stable set search_path = '' as $$
  select i.id, i.share_slug, i.test_publication_title from public.invitations i
  where (i.wedding_expires_at is null or i.wedding_expires_at>statement_timestamp()) and i.owner_id = p_owner and i.status = 'published' and i.test_publication_title is not null
    and (p_id is null or i.id = p_id)
    and exists (select 1 from public.orders o where o.invitation_id = i.id
      and o.owner_id = i.owner_id and o.template_id = i.template_id
      and o.payment_mode = p_mode and o.status = 'test_verified')
  order by i.published_at desc limit 20;
$$;

create or replace function public.publish_checkout_invitation(
  p_owner uuid, p_id uuid, p_version integer, p_title text, p_slug text, p_mode text
) returns text language plpgsql set search_path = '' as $$
begin
  perform 1 from public.invitations i where i.id = p_id and i.owner_id = p_owner and (i.wedding_expires_at is null or i.wedding_expires_at>statement_timestamp()) for update;
  if not found then return 'missing'; end if;
  if not exists (select 1 from public.orders o where o.invitation_id = p_id
    and o.owner_id = p_owner and o.payment_mode = p_mode
    and o.status = 'test_verified' and o.test_entitlement = 'active') then return 'unpaid'; end if;

  return public.publish_test_invitation(p_owner, p_id, p_version, p_title, p_slug);
end;
$$;
