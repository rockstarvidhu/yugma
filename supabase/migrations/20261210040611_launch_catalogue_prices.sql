-- Pricing for new orders. Existing orders keep their recorded amounts.
update public.templates as template
set price_in_paise = prices.amount
from (values
  ('mazha', 169900),
  ('noor', 169900),
  ('scribbled-with-love', 169900),
  ('vow-in-velvet', 129900),
  ('the-terrace', 129900),
  ('temple-vows', 129900),
  ('nayanakavya', 129900)
) as prices(registry_key, amount)
where template.registry_key = prices.registry_key
  and template.price_in_paise is distinct from prices.amount;
