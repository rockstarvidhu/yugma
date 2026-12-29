-- An owner can revise a published wedding only while its matching purchase is active.
create function yugma_private.can_edit_publication(p_owner uuid,p_id uuid,p_mode text)
returns boolean language sql stable set search_path='' as $$
  select exists(
    select from public.invitations i join public.orders o
      on o.invitation_id=i.id and o.owner_id=i.owner_id and o.template_id=i.template_id
    where i.id=p_id and i.owner_id=p_owner and i.status='published'
      and i.test_publication_title is not null and i.share_slug is not null
      and i.locks_at>statement_timestamp() and i.wedding_expires_at>statement_timestamp()
      and o.status='test_verified' and o.test_entitlement='active'
      and (p_mode is null or o.payment_mode=p_mode)
  );
$$;
revoke all on function yugma_private.can_edit_publication(uuid,uuid,text) from public,anon,authenticated;
grant execute on function yugma_private.can_edit_publication(uuid,uuid,text) to service_role;

create function public.edit_published_wedding(p_owner uuid,p_id uuid,p_version integer,p_data jsonb,p_mode text)
returns boolean language plpgsql set search_path='' as $$
declare
  current_row public.invitations%rowtype;
  heading text;
begin
  if p_mode is null or p_mode not in ('test','live') then return false; end if;
  select * into current_row from public.invitations where id=p_id and owner_id=p_owner
    and version=p_version and schema_version=1 and status='published' for update;
  if not found or not yugma_private.can_edit_publication(p_owner,p_id,p_mode) then return false; end if;
  -- Serialize against refunds and suspensions, with the same lock order as capture.
  perform 1 from public.orders o where o.invitation_id=p_id and o.owner_id=p_owner
    and o.template_id=current_row.template_id and o.payment_mode=p_mode
    and o.test_entitlement='active' and o.status='test_verified' for update;
  if not found then return false; end if;
  if nullif(trim(p_data#>>'{couple,partnerOne}'),'') is null
    or nullif(trim(p_data#>>'{couple,partnerTwo}'),'') is null
    or jsonb_typeof(p_data->'events') is distinct from 'array'
    or jsonb_array_length(p_data->'events')=0 then return false; end if;
  heading:=current_row.test_publication_title;
  if current_row.data->'couple' is distinct from p_data->'couple' then
    heading:=(p_data#>>'{couple,partnerOne}')||' & '||(p_data#>>'{couple,partnerTwo}');
  end if;
  perform set_config('yugma.edit_published',p_id::text,true);
  update public.invitations set data=p_data,test_publication_title=heading
    where id=p_id and owner_id=p_owner and status='published' and version=p_version;
  perform set_config('yugma.edit_published','',true);
  return true;
end;
$$;
revoke all on function public.edit_published_wedding(uuid,uuid,integer,jsonb,text) from public,anon,authenticated;
grant execute on function public.edit_published_wedding(uuid,uuid,integer,jsonb,text) to service_role;


create or replace function yugma_private.maintain_invitation()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'draft' then
      raise exception 'Invitations must start as drafts' using errcode = '23514';
    end if;
    return new;
  end if;

  -- Only the scoped save above may replace published content. Never change
  -- identity, share link, publication history, schema or payment records.
  if old.status='published' and new.status='published'
    and current_setting('yugma.edit_published',true)=old.id::text
    and (to_jsonb(new)-'data'-'test_publication_title')=(to_jsonb(old)-'data'-'test_publication_title')
    and yugma_private.can_edit_publication(old.owner_id,old.id,null) then
    new.version:=old.version+1;
    new.updated_at:=statement_timestamp();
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

create or replace function public.reserve_draft_media(
  p_owner uuid, p_draft uuid, p_id uuid, p_type text, p_size integer
) returns text language plpgsql set search_path = '' as $$
declare
  ready_limit integer;
  pending_count integer;
  ready_count integer;
begin
  select case when t.registry_key = 'wedding-issue' then 23 when t.registry_key in ('all-of-us','contact-sheet') then 20 when t.registry_key in ('wedding-gazette','after-hours', 'kalyani','scribbled-with-love', 'the-terrace', 'mazha', 'temple-vows', 'nayanakavya') then 12 else 5 end
  into ready_limit
  from public.invitations i
  join public.templates t on i.template_id = t.id
  where i.id = p_draft and i.owner_id = p_owner and (i.status='draft' or yugma_private.can_edit_publication(p_owner,p_draft,null))
    and t.draft_eligible
  for update of i;
  if not found then return 'missing'; end if;

  select count(*) into ready_count from public.assets a where a.invitation_id = p_draft;
  select count(*) into pending_count from public.draft_media_uploads u
    where u.invitation_id = p_draft and u.expires_at > clock_timestamp()
      and not exists (select 1 from public.assets a where a.id = u.id);
  if ready_count + pending_count >= ready_limit or pending_count >= 3 or
    (select count(*) from public.draft_media_uploads u
      where u.invitation_id = p_draft and u.created_at > clock_timestamp() - interval '1 hour') >= greatest(20, ready_limit)
  then return 'quota'; end if;

  insert into public.draft_media_uploads (id, invitation_id, owner_id, input_type, input_size)
    values (p_id, p_draft, p_owner, p_type, p_size);
  return 'reserved';
end
$$;

create or replace function public.register_draft_media(
  p_owner uuid, p_draft uuid, p_id uuid, p_width integer, p_height integer, p_size integer
) returns boolean language plpgsql set search_path = '' as $$
begin
  perform 1 from public.invitations i
    join public.templates t on i.template_id = t.id
    where i.id = p_draft and i.owner_id = p_owner and (i.status='draft' or yugma_private.can_edit_publication(p_owner,p_draft,null))
      and t.draft_eligible
    for update of i;
  if not found then return false; end if;
  if exists (select 1 from public.assets a where a.id = p_id and a.invitation_id = p_draft and a.owner_id = p_owner)
    then return true; end if;
  if p_width not between 1 and 2400 or p_height not between 1 and 2400 or p_size not between 1 and 5242880
    then return false; end if;
  if not exists (select 1 from public.draft_media_uploads u
    where u.invitation_id = p_draft and u.owner_id = p_owner and u.id = p_id
      and u.expires_at > clock_timestamp())
    then return false; end if;

  insert into public.assets (id, invitation_id, owner_id, object_key, media_type, width, height, size_bytes)
    values (p_id, p_draft, p_owner, 'draft-media/' || p_draft::text || '/' || p_id::text,
      'image/webp', p_width, p_height, p_size);
  return true;
end
$$;

create or replace function public.reserve_invitation_music(p_owner uuid,p_draft uuid,p_track uuid,p_size integer)
returns text language plpgsql set search_path='' as $$
begin
  perform 1 from public.invitations i join public.templates t on t.id=i.template_id
  where i.id=p_draft and i.owner_id=p_owner and (i.status='draft' or yugma_private.can_edit_publication(p_owner,p_draft,null)) and t.draft_eligible
    and (i.wedding_expires_at is null or i.wedding_expires_at>now()) for update of i;
  if not found or public.wedding_locked(p_draft) then return 'missing'; end if;
  if (select count(*) from yugma_private.invitation_music where draft_id=p_draft
      and (ready or created_at>now()-interval '10 minutes')) >= 5 then return 'quota'; end if;
  insert into yugma_private.invitation_music(track_id,draft_id,owner_id,size_bytes)
  values(p_track,p_draft,p_owner,p_size);
  return 'reserved';
end;
$$;

create or replace function public.finish_invitation_music(p_owner uuid,p_draft uuid,p_track uuid)
returns boolean language plpgsql set search_path='' as $$
begin
  perform 1 from public.invitations i where i.id=p_draft and i.owner_id=p_owner
    and (i.status='draft' or yugma_private.can_edit_publication(p_owner,p_draft,null)) and (i.wedding_expires_at is null or i.wedding_expires_at>now()) for update;
  if not found or public.wedding_locked(p_draft) then return false; end if;
  update yugma_private.invitation_music set ready=true where track_id=p_track
    and owner_id=p_owner and draft_id=p_draft and created_at>now()-interval '10 minutes';
  return found;
end;
$$;
