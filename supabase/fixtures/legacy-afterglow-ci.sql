-- Disposable CI only. Existing payment and backup regression suites seed
-- fixtures through the old checkout slot. V4 retirement is verified before
-- this helper establishes the pre-retirement test conditions.
update public.templates set draft_eligible = true, status = 'active'
where registry_key = 'afterglow';
