begin;

insert into auth.users(id) values
  ('f1000000-0000-4000-8000-000000000001'),
  ('f1000000-0000-4000-8000-000000000002');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"f1000000-0000-4000-8000-000000000001","role":"authenticated"}', true);

insert into public.template_favourites(owner_id, template_key)
values ('f1000000-0000-4000-8000-000000000001', 'noor')
on conflict (owner_id, template_key) do nothing;
insert into public.template_favourites(owner_id, template_key)
values ('f1000000-0000-4000-8000-000000000001', 'noor')
on conflict (owner_id, template_key) do nothing;

do $$ begin
  if (select count(*) from public.template_favourites) <> 1 then
    raise exception 'Owner could not save their favourite exactly once';
  end if;
end $$;

select set_config('request.jwt.claims', '{"sub":"f1000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
do $$ begin
  if exists (select 1 from public.template_favourites) then
    raise exception 'Another account can read the favourite';
  end if;
  delete from public.template_favourites where template_key = 'noor';
  if found then raise exception 'Another account deleted the favourite'; end if;

  begin
    insert into public.template_favourites(owner_id, template_key)
      values ('f1000000-0000-4000-8000-000000000001', 'mazha');
    raise exception 'Another account added a favourite for the owner';
  exception when insufficient_privilege then null;
  end;
end $$;

select set_config('request.jwt.claims', '{"sub":"f1000000-0000-4000-8000-000000000001","role":"authenticated","is_anonymous":true}', true);
do $$ begin
  if exists (select 1 from public.template_favourites) then
    raise exception 'An anonymous session can read favourites';
  end if;
end $$;

select set_config('request.jwt.claims', '{"sub":"f1000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
do $$ begin
  delete from public.template_favourites where template_key = 'noor';
  if not found then raise exception 'Owner could not remove the favourite'; end if;
end $$;

set local role anon;
do $$ begin
  if has_table_privilege('public.template_favourites', 'SELECT') then
    raise exception 'Anonymous role has access to favourites';
  end if;
end $$;

rollback;
