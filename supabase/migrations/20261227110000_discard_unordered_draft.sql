-- User-initiated removal only. Serialize with saves, order creation and publication.
create function yugma_private.discard_unordered_draft(p_owner uuid, p_id uuid, p_version integer)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.invitations
    where id=p_id and owner_id=p_owner and status='draft' and version=p_version
      and published_at is null and share_slug is null and test_publication_title is null
    for update;
  if not found then return false; end if;
  if exists (select from public.orders where invitation_id=p_id)
    or exists (select from public.invitation_test_rsvps where invitation_id=p_id)
    then return false;
  end if;

  -- Reuse the retryable storage sweep. No preservation notice is sent.
  insert into yugma_private.wedding_jobs(invitation_id,purged_at)
    values(p_id,statement_timestamp())
    on conflict(invitation_id) do update set purged_at=excluded.purged_at,
      next_attempt=null,swept_at=null;
  delete from public.draft_media_uploads where invitation_id=p_id;
  delete from public.assets where invitation_id=p_id;
  delete from public.invitations where id=p_id and owner_id=p_owner and status='draft' and version=p_version;
  if not found then raise exception 'Draft changed'; end if;
  return true;
end;
$$;
revoke all on function yugma_private.discard_unordered_draft(uuid,uuid,integer) from public,anon,authenticated;
grant execute on function yugma_private.discard_unordered_draft(uuid,uuid,integer) to service_role;

create function public.discard_unordered_draft(p_owner uuid, p_id uuid, p_version integer)
returns boolean language sql security invoker set search_path = '' as $$
  select yugma_private.discard_unordered_draft(p_owner,p_id,p_version);
$$;
revoke all on function public.discard_unordered_draft(uuid,uuid,integer) from public,anon,authenticated;
grant execute on function public.discard_unordered_draft(uuid,uuid,integer) to service_role;
