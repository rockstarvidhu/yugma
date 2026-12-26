import { studioTemplateVisible } from "@/lib/mazha-preview";
import { catalogueRegistry } from "@/templates/catalogue";
import type { StorefrontTemplate } from "@/templates/storefront-listing";
import { BAPTISM_ID } from "@/templates/baptism/content";

export type CatalogueItem = StorefrontTemplate & {
  amount?: number;
  comparison?: { reference: number; percent: number };
  testPrice: boolean;
  studio: boolean;
  style: string;
  themes: string[];
  languages: string[];
};

export function personaliseHref(item: CatalogueItem, signedIn = false) {
  if (!signedIn && item.personalizeUrl) return item.personalizeUrl;
  return item.studio ? `/create/${item.templateId}` : item.personalizeUrl;
}

const editorialOrder = ["mazha", "noor", "scribbled-with-love", "nayanakavya"];
const launchPrices: Readonly<Record<string, number | undefined>> = {
  kalyani: 129900,
  [BAPTISM_ID]: 129900,
  "all-of-us": 169900,
  "wedding-gazette": 149900,
  "after-hours": 149900,
  "under-the-same-sky": 179900,
  "wedding-issue": 149900,
  "contact-sheet": 149900,
  mazha: 169900,
  "the-long-way": 129900,
  noor: 169900,
  "scribbled-with-love": 169900,
  nayanakavya: 129900,
  "vow-in-velvet": 129900,
  "the-terrace": 129900,
  "temple-vows": 129900,
};
const styles: Record<string, string> = {
  kalyani: "Illustrated",
  [BAPTISM_ID]: "Scrapbook",
  "all-of-us": "Photographic",
  "wedding-gazette": "Photographic",
  "after-hours": "Photographic",
  "under-the-same-sky": "Illustrated",
  "wedding-issue": "Photographic",
  "contact-sheet": "Photographic",
  mazha: "Illustrated",
  "the-long-way": "Illustrated",
  noor: "Cinematic",
  "scribbled-with-love": "Scrapbook",
  "temple-vows": "Illustrated",
  nayanakavya: "Cinematic",
  "the-terrace": "Photographic",
  "vow-in-velvet": "Scrapbook",
};

// Display-only examples in a labelled design preview. Amounts are in paise.
const samplePrices = new Map([
  [129900, 199900],
  [149900, 249900],
  [169900, 269900],
  [179900, 299900],
]);

function comparison(amount: number | undefined, reference: number | undefined) {
  if (!amount || !reference || amount >= reference) return;
  const percent = Math.floor(((reference - amount) * 100) / reference);
  return percent > 0 ? { reference, percent } : undefined;
}

export function catalogueItems(
  listings: StorefrontTemplate[],
  prices: Record<string, number> = {},
  drafts: string[] = [],
  {
    test = false,
    showLaunchPrices = false,
    previewDiscounts = false,
    regularPrices = new Map<string, number>(),
  } = {},
): CatalogueItem[] {
  const order = (id: string) =>
    editorialOrder.includes(id)
      ? editorialOrder.indexOf(id)
      : editorialOrder.length;
  return listings
    .slice()
    .sort((a, b) => order(a.templateId) - order(b.templateId))
    .map((item) => {
      const design = catalogueRegistry.get(item.templateId);
      const launchAmount = showLaunchPrices
        ? launchPrices[item.templateId]
        : undefined;
      const checkoutAmount = prices[item.templateId];
      const hasCheckoutPrice = Boolean(
        (item.price || launchAmount !== undefined) &&
        Number.isSafeInteger(checkoutAmount) &&
        checkoutAmount >= 100,
      );
      const amount = hasCheckoutPrice ? checkoutAmount : launchAmount;
      // Regular prices are display-only and fixed per design, independent of checkout.
      const regular = regularPrices.get(item.templateId);
      const reference =
        previewDiscounts && amount !== undefined
          ? samplePrices.get(amount)
          : hasCheckoutPrice && test
            ? undefined
            : (regular ?? (hasCheckoutPrice ? launchAmount : undefined));
      return {
        ...item,
        amount,
        comparison: comparison(amount, reference),
        testPrice: hasCheckoutPrice && test,
        studio: Boolean(
          design &&
          studioTemplateVisible(design) &&
          drafts.includes(item.templateId),
        ),
        style: styles[item.templateId] ?? "",
        themes:
          item.templateId === BAPTISM_ID
            ? ["Baptism"]
            : item.templateId === "noor"
              ? ["Wedding", "Nikah"]
              : ["Wedding"],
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
// Only the catalogue grid uses this order. Preserve related designs and filter order.
const featuredRank = new Map(
  [
    "mazha",
    "all-of-us",
    "under-the-same-sky",
    "nayanakavya",
    "the-long-way",
    "kalyani",
    "noor",
    "wedding-issue",
    "scribbled-with-love",
    "vow-in-velvet",
    "temple-vows",
    "after-hours",
    "wedding-gazette",
    "the-terrace",
    "contact-sheet",
    BAPTISM_ID,
  ].map((id, index) => [id, index]),
);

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
  if (!query.sort)
    matches.sort(
      (a, b) =>
        (featuredRank.get(a.templateId) ?? featuredRank.size) -
        (featuredRank.get(b.templateId) ?? featuredRank.size),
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
