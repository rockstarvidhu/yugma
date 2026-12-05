-- Register the design for private drafts. Checkout pricing is managed separately.
insert into public.templates (slug, registry_key, status, draft_eligible)
values ('temple-vows', 'temple-vows', 'demo', true)
on conflict (registry_key) do nothing;
