-- One public code. Each row represents one of the fifteen available orders.
alter table yugma_private.january_promos
  drop constraint january_promos_digest_key,
  drop constraint january_promos_slot_check,
  add constraint january_promos_slot_check check (slot between 1 and 15);

create or replace function public.january_promo_order(
  p_owner_id uuid, p_invitation_id uuid, p_mode text, p_digest text,
  p_expected integer, p_quote boolean
) returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  price integer;
  design uuid;
  token uuid := gen_random_uuid();
  new_order uuid;
  deadline timestamptz;
  selected_slot smallint;
begin
  if p_quote is null or p_mode is null or p_mode not in ('live','test') then return null; end if;
  -- Serialize against regular checkout, draft changes and competing reservations.
  if not p_quote then
    perform 1 from public.invitations i where i.id=p_invitation_id
      and i.owner_id=p_owner_id and i.status='draft' for update;
    if not found then return null; end if;
    -- Wait for competing claims in slot order. A rolled-back slot remains available.
    select c.slot,c.expires_at into selected_slot,deadline
    from yugma_private.january_promos c where c.payment_mode=p_mode
      and c.digest=p_digest and c.order_id is null and c.expires_at>clock_timestamp()
    order by c.slot limit 1 for update;
  else
    select max(c.expires_at) into deadline from yugma_private.january_promos c
    where c.payment_mode=p_mode and c.digest=p_digest and c.order_id is null;
  end if;
  if deadline is null or clock_timestamp() >= deadline or exists (
    select from yugma_private.january_promos c where c.payment_mode=p_mode and c.owner_id=p_owner_id
  ) then return null; end if;

  select t.price_in_paise,t.id into price,design
    from public.invitations i join public.templates t on t.id=i.template_id
    where i.id=p_invitation_id and i.owner_id=p_owner_id and i.status='draft'
      and i.locks_at > clock_timestamp() and t.draft_eligible and t.status='active'
      and t.registry_key <> 'baptism' and t.currency='INR' and t.price_in_paise >= 200;
  if price is null or price is distinct from p_expected or exists (
    select from public.orders o where o.invitation_id=p_invitation_id and starts_with(o.status,'test_')
  ) then return null; end if;
  if p_quote then
    return jsonb_build_object('original',price,'amount',price/2);
  end if;
  insert into public.orders (invitation_id, owner_id, template_id, amount_paise,
    promo_original_paise, currency, status, payment_mode, reservation_token, reservation_expires_at)
    values (p_invitation_id,p_owner_id,design,price/2,price,'INR','test_reserving',
      p_mode,token,clock_timestamp()+interval '45 seconds')
    returning id into new_order;
  update yugma_private.january_promos c set order_id=new_order,owner_id=p_owner_id,
    claimed_at=clock_timestamp() where c.digest=p_digest and c.payment_mode=p_mode
    and c.slot=selected_slot and c.order_id is null and clock_timestamp() < c.expires_at;
  if not found then raise exception 'Campaign reservation unavailable' using errcode='P0002'; end if;
  return jsonb_build_object('id',new_order,'amount_paise',price/2,'currency','INR',
    'reservation_token',token,'recovering',false);
exception when unique_violation or no_data_found then
  -- Roll back the insert if another checkout won the same customer or code.
  return null;
end;
$$;
revoke all on function public.january_promo_order(uuid,uuid,text,text,integer,boolean) from public,anon,authenticated;
grant execute on function public.january_promo_order(uuid,uuid,text,text,integer,boolean) to service_role;
