-- Preserve publication, entitlement, expiry and owner opt-in checks.
create or replace function public.checkout_rsvp_is_open(p_slug text, p_mode text)
returns boolean language sql stable set search_path = '' as $$
  select exists (
    select 1 from public.get_checkout_publication(p_slug, p_mode) p
    join public.invitations i on i.share_slug = p_slug
    where p.registry_key in ('noor','kalyani','scribbled-with-love','mazha','nayanakavya','all-of-us','contact-sheet','wedding-issue','under-the-same-sky','after-hours','wedding-gazette','vow-in-velvet','the-terrace','temple-vows','baptism','the-long-way')
      and i.data#>'{rsvp,enabled}' = 'true'::jsonb
  );
$$;
