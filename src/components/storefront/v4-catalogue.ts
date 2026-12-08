import { studioTemplateVisible } from "@/lib/mazha-preview";
import { templateRegistry } from "@/templates/registry";
import type { StorefrontTemplate } from "@/templates/storefront-listing";

export type CatalogueItem = StorefrontTemplate & {
  amount?: number;
  testPrice: boolean;
  studio: boolean;
  style: string;
};

const styleById: Record<string, string> = {
  mazha: "Illustrated",
  "scribbled-with-love": "Illustrated",
  "temple-vows": "Illustrated",
  afterglow: "Photographic",
  nayanakavya: "Photographic",
  "the-terrace": "Photographic",
  "vow-in-velvet": "Scrapbook",
};

export function catalogueItems(
  listings: StorefrontTemplate[],
  prices: Record<string, number> = {},
  drafts: string[] = [],
  test = false,
): CatalogueItem[] {
  return listings.map((item) => {
    const design = templateRegistry.get(item.templateId);
    return {
      ...item,
      amount:
        item.price &&
        Number.isSafeInteger(prices[item.templateId]) &&
        prices[item.templateId] > 0
          ? prices[item.templateId]
          : undefined,
      testPrice: test,
      studio: Boolean(
        design &&
        studioTemplateVisible(design) &&
        drafts.includes(item.templateId),
      ),
      style: styleById[item.templateId] ?? "",
    };
  });
}

export type CatalogueQuery = {
  q: string;
  style: string;
  access: string;
  sort: string;
};
export const catalogueDefaults: CatalogueQuery = {
  q: "",
  style: "",
  access: "",
  sort: "",
};
export const studioAccess = [
  ["personalise", "Try your details"],
  ["studio", "Available in Studio"],
] as const;

export function readCatalogueQuery(
  params: Record<string, string | string[] | undefined>,
  styles: string[],
): CatalogueQuery {
  return {
    q: typeof params.q === "string" ? params.q.trim().slice(0, 120) : "",
    style:
      typeof params.style === "string" && styles.includes(params.style)
        ? params.style
        : "",
    access: studioAccess.some(([key]) => key === params.access)
      ? String(params.access)
      : "",
    sort: params.sort === "name" || params.sort === "price" ? params.sort : "",
  };
}

export function filterCatalogue(items: CatalogueItem[], query: CatalogueQuery) {
  const terms = query.q.toLocaleLowerCase("en").split(/\s+/).filter(Boolean);
  const matches = items.filter((item) => {
    const searchable = [
      item.name,
      item.description,
      item.style,
      item.paletteLabel,
    ]
      .join(" ")
      .toLocaleLowerCase("en");
    return (
      terms.every((term) => searchable.includes(term)) &&
      (!query.style || query.style === item.style) &&
      (query.access !== "personalise" || item.personalizeUrl) &&
      (query.access !== "studio" || item.studio)
    );
  });
  if (query.sort === "name")
    matches.sort((a, b) => a.name.localeCompare(b.name, "en"));
  if (query.sort === "price")
    matches.sort(
      (a, b) =>
        (a.amount ?? Infinity) - (b.amount ?? Infinity) ||
        a.name.localeCompare(b.name, "en"),
    );
  return matches;
}

export function catalogueHref(query: CatalogueQuery) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query))
    if (value) params.set(key, value);
  return params.size
    ? `/templates?${params}#catalogue-results`
    : "/templates#catalogue-results";
}

export function formatListingPrice(amount: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: amount % 100 ? 2 : 0,
  }).format(amount / 100);
}
