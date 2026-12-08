import { studioTemplateVisible } from "@/lib/mazha-preview";
import { templateRegistry } from "@/templates/registry";
import type { StorefrontTemplate } from "@/templates/storefront-listing";

export type CatalogueItem = StorefrontTemplate & {
  amount?: number;
  testPrice: boolean;
  studio: boolean;
  style: string;
  themes: string[];
  languages: string[];
};

const editorialOrder = ["mazha", "noor", "scribbled-with-love", "nayanakavya"];
const styles: Record<string, string> = {
  mazha: "Illustrated",
  noor: "Cinematic",
  "scribbled-with-love": "Scrapbook",
  "temple-vows": "Illustrated",
  nayanakavya: "Cinematic",
  "the-terrace": "Photographic",
  "vow-in-velvet": "Scrapbook",
};

export function catalogueItems(
  listings: StorefrontTemplate[],
  prices: Record<string, number> = {},
  drafts: string[] = [],
  test = false,
): CatalogueItem[] {
  const order = (id: string) =>
    editorialOrder.includes(id)
      ? editorialOrder.indexOf(id)
      : editorialOrder.length;
  return listings
    .slice()
    .sort((a, b) => order(a.templateId) - order(b.templateId))
    .map((item) => {
      const design = templateRegistry.get(item.templateId);
      return {
        ...item,
        amount:
          item.price &&
          Number.isSafeInteger(prices[item.templateId]) &&
          prices[item.templateId] >= 100
            ? prices[item.templateId]
            : undefined,
        testPrice: test,
        studio: Boolean(
          design &&
          studioTemplateVisible(design) &&
          drafts.includes(item.templateId),
        ),
        style: styles[item.templateId] ?? "",
        themes: item.templateId === "noor" ? ["Wedding", "Nikah"] : ["Wedding"],
        languages: [
          "English",
          ...(item.templateId === "noor"
            ? ["Arabic"]
            : item.templateId === "mazha"
              ? ["Malayalam"]
              : []),
        ],
      };
    });
}

export type CatalogueQuery = {
  q: string;
  style: string;
  theme: string;
  language: string;
  price: string;
  sort: string;
};
export const catalogueDefaults: CatalogueQuery = {
  q: "",
  style: "",
  theme: "",
  language: "",
  price: "",
  sort: "",
};
export function readCatalogueQuery(
  params: Record<string, string | string[] | undefined>,
  items: CatalogueItem[],
): CatalogueQuery {
  const valid = (input: unknown, options: string[]) =>
    typeof input === "string" && options.includes(input) ? input : "";
  return {
    q: typeof params.q === "string" ? params.q.trim().slice(0, 120) : "",
    style: valid(
      params.style,
      items.map((i) => i.style),
    ),
    theme: valid(
      params.theme,
      items.flatMap((i) => i.themes),
    ),
    language: valid(
      params.language,
      items.flatMap((i) => i.languages),
    ),
    price: items.some((i) => i.amount !== undefined)
      ? valid(params.price, ["priced", "demo"])
      : "",
    sort: valid(params.sort, ["name", "price"]),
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
      ...item.languages,
      ...item.themes,
    ]
      .join(" ")
      .toLocaleLowerCase("en");
    return (
      terms.every((term) => searchable.includes(term)) &&
      (!query.style || query.style === item.style) &&
      (!query.theme || item.themes.includes(query.theme)) &&
      (!query.language || item.languages.includes(query.language)) &&
      (query.price !== "priced" || item.amount !== undefined) &&
      (query.price !== "demo" || item.amount === undefined)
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
