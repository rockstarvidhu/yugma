"use client";

export function CatalogueSort({
  value,
  prices,
}: {
  value: string;
  prices: boolean;
}) {
  return (
    <select
      id="template-sort"
      name="sort"
      defaultValue={value}
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
    >
      <option value="">Featured</option>
      <option value="name">Name A–Z</option>
      {prices && <option value="price">Lowest listed price</option>}
    </select>
  );
}
