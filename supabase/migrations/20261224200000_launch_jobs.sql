-- Catch up first attempts even after a long outage. Ambiguous attempts older than
-- 23 hours are held for operator reconciliation, never resent under a new key.
create or replace function public.claim_wedding_notice(p_only uuid default null)
returns table(token uuid, recipient text, deletion_day date, slug text)
language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
  select i.id into target from public.invitations i
    join auth.users u on u.id=i.owner_id and u.email_confirmed_at is not null and u.email is not null
    left join yugma_private.wedding_jobs j on j.invitation_id=i.id
    where (p_only is null or i.id=p_only)
      and i.locks_at <= statement_timestamp()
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


-- Limit work per invocation. Oldest check first prevents starvation.
create function public.claim_launch_reconciliation()
returns table(owner_id uuid,gateway_order_id text)
language sql security definer set search_path='' as $$
  with due as (
    select o.id from public.orders o
    where o.payment_mode='live' and o.gateway_order_id is not null
      and o.status in ('test_created','test_processing','test_failed','test_verified')
      and (o.status='test_processing' or o.created_at >= statement_timestamp()-interval '7 days'
           or (o.status='test_verified' and o.test_entitlement in ('active','unconfirmed','suspended')
             and o.verified_at>=statement_timestamp()-interval '100 days'))
      and (o.test_reconciled_at is null or o.test_reconciled_at <= statement_timestamp()-
        case when o.status='test_verified' and o.test_entitlement='active' then interval '12 hours'
        else interval '15 minutes' end)
    order by o.test_reconciled_at nulls first,o.created_at limit 5 for update skip locked
  )
  update public.orders as o set test_reconciled_at=statement_timestamp()
    from due where o.id=due.id returning o.owner_id,o.gateway_order_id;
$$;
revoke all on function public.claim_launch_reconciliation() from public,anon,authenticated;
grant execute on function public.claim_launch_reconciliation() to service_role;
alter table yugma_private.wedding_jobs enable row level security;
create function public.launch_job_backlog()
returns jsonb language sql stable security definer set search_path='' as $$
  select jsonb_build_object(
    'receipts',(select count(*) from yugma_private.payment_receipts
      where sent_at is null and (first_attempt_at<now()-interval '30 minutes' or next_attempt_at<now()-interval '30 minutes')),
    'preservations',(select count(*) from public.invitations i left join yugma_private.wedding_jobs j on j.invitation_id=i.id
      where i.status='published' and i.locks_at<now()-interval '30 minutes' and i.wedding_expires_at>now()
        and j.sent_at is null and exists(select from public.orders o where o.invitation_id=i.id and o.payment_mode='live'
          and o.status='test_verified' and o.test_entitlement='active')),
    'expired',(select count(*) from public.invitations where wedding_on is not null and wedding_expires_at<now()-interval '30 minutes'),
    'media',(select count(*) from yugma_private.wedding_jobs where swept_at is null and purged_at<now()-interval '30 minutes'),
    'payments',(select count(*) from public.orders where payment_mode='live' and status in ('test_processing','test_reserving')
      and created_at<now()-interval '1 hour')
  );
$$;
revoke all on function public.launch_job_backlog() from public,anon,authenticated;
grant execute on function public.launch_job_backlog() to service_role;
