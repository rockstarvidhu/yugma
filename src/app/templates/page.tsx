import { CatalogueSort } from "@/components/storefront/CatalogueSort";
import { readAccountHeader } from "@/lib/account/store";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { ProductTransition } from "@/components/storefront/ProductTransition";
import { StorefrontHeader } from "@/components/storefront/StorefrontHeader";
import { V4Card } from "@/components/storefront/V4Card";
import { V4Footer } from "@/components/storefront/V4Footer";
import { V4Icon } from "@/components/storefront/V4Icon";
import {
  catalogueDefaults,
  catalogueHref,
  catalogueItems,
  filterCatalogue,
  readCatalogueQuery,
  type CatalogueItem,
  type CatalogueQuery,
} from "@/components/storefront/v4-catalogue";
import { readCheckoutPrices } from "@/lib/checkout/catalogue";
import { checkoutMode } from "@/lib/checkout/mode";
import { readDraftTemplateKeys } from "@/lib/drafts/eligibility";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import "@/components/storefront/v4.css";
import "@/components/storefront/v4-final.css";
import "./catalogue-reference.css";

const title = "Wedding invitation templates";
const description =
  "Distinctive designs for weddings and the celebrations around them.";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/templates" },
  openGraph: {
    title,
    description,
    url: "/templates",
    type: "website",
    images: [
      {
        url: "/brand/yugma-og-brand.png",
        width: 1200,
        height: 630,
        alt: "YUGMA wedding invitations",
      },
    ],
  },
};
const action = "/templates#catalogue-results";
const unique = (values: string[]) => [...new Set(values.filter(Boolean))];

function CarryQuery({
  query,
  except,
}: {
  query: CatalogueQuery;
  except: (keyof CatalogueQuery)[];
}) {
  return Object.entries(query).map(([key, value]) =>
    !except.includes(key as keyof CatalogueQuery) && value ? (
      <input type="hidden" key={key} name={key} value={value} />
    ) : null,
  );
}
function Filters({
  items,
  query,
  mobile,
}: {
  items: CatalogueItem[];
  query: CatalogueQuery;
  mobile?: boolean;
}) {
  const groups = [
    {
      param: "theme",
      label: "Themes",
      values: unique(items.flatMap((item) => item.themes)),
      match: (item: CatalogueItem, value: string) =>
        item.themes.includes(value),
      open: true,
    },
    {
      param: "style",
      label: "Styles",
      values: unique(items.map((item) => item.style)),
      match: (item: CatalogueItem, value: string) => item.style === value,
      open: true,
    },
    {
      param: "language",
      label: "Language",
      values: unique(items.flatMap((item) => item.languages)).sort(),
      match: (item: CatalogueItem, value: string) =>
        item.languages.includes(value),
      open: Boolean(query.language),
    },
  ] as const;
  return (
    <Form
      action={action}
      className="yv4-filters"
      aria-label={mobile ? "Mobile filters" : "Filter templates"}
    >
      <CarryQuery
        query={query}
        except={["theme", "style", "language", "price"]}
      />
      {groups.map(({ param, label, values, match, open }) => (
        <details key={param} open={open}>
          <summary>{label}</summary>
          <fieldset aria-label={label}>
            <label>
              <input
                name={param}
                type="radio"
                value=""
                defaultChecked={!query[param]}
              />
              All {label.toLowerCase()} ({items.length})
            </label>
            {values.map((value) => (
              <label key={value}>
                <input
                  name={param}
                  type="radio"
                  value={value}
                  defaultChecked={query[param] === value}
                />
                {value} ({items.filter((item) => match(item, value)).length})
              </label>
            ))}
          </fieldset>
        </details>
      ))}
      <details open={Boolean(query.price)}>
        <summary>Price range</summary>
        {items.some((item) => item.amount !== undefined) ? (
          <fieldset aria-label="Price range">
            {[
              ["", "All templates"],
              ["priced", "Listed price"],
              ["demo", "Demo availability"],
            ].map(([value, label]) => (
              <label key={label}>
                <input
                  name="price"
                  type="radio"
                  value={value}
                  defaultChecked={query.price === value}
                />
                {label}
              </label>
            ))}
          </fieldset>
        ) : (
          <p className="yv4-price-empty">
            Price filters appear when prices are listed.
          </p>
        )}
      </details>
      <button className="yv4-button yv4-button--solid" type="submit">
        <V4Icon name="filters" size={19} /> Apply filters
      </button>
      {(query.theme || query.style || query.language || query.price) && (
        <Link className="yv4-text-link" href={catalogueHref(catalogueDefaults)}>
          Clear all
        </Link>
      )}
    </Form>
  );
}
// Optional server configuration: template IDs mapped to regular prices in paise.
function regularPrices() {
  const prices = new Map<string, number>();
  const raw = process.env.YUGMA_REGULAR_PRICES_PAISE;
  if (!raw) return prices;
  try {
    const data: unknown = JSON.parse(raw);
    if (data && typeof data === "object" && !Array.isArray(data)) {
      for (const [id, price] of Object.entries(data)) {
        if (Number.isSafeInteger(price) && price >= 100) prices.set(id, price);
      }
    }
  } catch {
    // Ignore invalid configuration so the catalogue remains available.
  }
  return prices;
}

export const dynamic = "force-dynamic";
export default async function TemplatesPage({
  searchParams,
}: PageProps<"/templates">) {
  const [prices, drafts, account] = await Promise.all([
    readCheckoutPrices().catch(() => ({})),
    readDraftTemplateKeys().catch(() => []),
    readAccountHeader(),
  ]);
  const previewDiscounts = process.env.VERCEL_ENV === "preview";
  const collection = catalogueItems(getStorefrontCatalogue(), prices, drafts, {
    test: checkoutMode() === "test",
    showLaunchPrices: true,
    previewDiscounts,
    regularPrices: regularPrices(),
  });
  const query = readCatalogueQuery(await searchParams, collection);
  const items = filterCatalogue(collection, query);
  const themes = unique(collection.flatMap((item) => item.themes));
  return (
    <div className="yugma-v4 ux-functional ux-catalogue-page">
      <ProductTransition />
      <a href="#main" className="yv4-skip">
        Skip to content
      </a>
      <StorefrontHeader
        current="Templates"
        account={account}
        returnTo={catalogueHref(query)}
      />
      <main id="main" className="yv4-wrap yv4-section yv4-catalogue">
        <div className="yv4-section-heading yv4-catalogue-title">
          <div>
            <p className="yv4-eyebrow">Templates</p>
            <h1>Explore templates</h1>
            <p>{description}</p>
            {previewDiscounts && (
              <p className="price-preview-note">
                Design preview only · Crossed-out prices and discounts are
                examples.
              </p>
            )}
          </div>
          <Form key={query.q} action={action} className="yv4-search">
            <V4Icon name="search" size={18} />
            <label htmlFor="template-search" className="sr-only">
              Search templates
            </label>
            <input
              type="search"
              id="template-search"
              name="q"
              defaultValue={query.q}
              placeholder="Search templates…"
              maxLength={120}
            />
            <CarryQuery query={query} except={["q"]} />
            <button aria-label="Search" type="submit">
              <V4Icon name="arrow" size={18} />
            </button>
          </Form>
        </div>
        <div className="yv4-catalogue-grid">
          <aside className="yv4-catalogue-rail" aria-label="Template filters">
            <Filters
              key={catalogueHref(query)}
              items={collection}
              query={query}
            />
          </aside>
          <section id="catalogue-results" aria-labelledby="catalogue-count">
            <details key={catalogueHref(query)} className="yv4-mobile-filters">
              <summary>
                Filters
                {(query.style ||
                  query.theme ||
                  query.language ||
                  query.price) &&
                  " · Active"}
              </summary>
              <Filters items={collection} query={query} mobile />
            </details>
            <div className="yv4-catalogue-controls">
              <h2 className="yv4-result-count" id="catalogue-count">
                {items.length} {items.length === 1 ? "template" : "templates"}
                {query.q && <> for “{query.q}”</>}
              </h2>
              <nav aria-label="Template themes" className="yv4-pills">
                {["", ...themes].map((theme) => (
                  <Link
                    key={theme}
                    href={catalogueHref({ ...query, theme })}
                    aria-current={query.theme === theme ? "true" : undefined}
                  >
                    {theme || "All Templates"}
                  </Link>
                ))}
              </nav>
              <Form action={action} className="yv4-sort">
                <label htmlFor="template-sort" className="sr-only">
                  Sort templates
                </label>
                <CatalogueSort
                  key={query.sort}
                  value={query.sort}
                  prices={collection.some((item) => item.amount !== undefined)}
                />
                <CarryQuery query={query} except={["sort"]} />
                <noscript>
                  <button
                    type="submit"
                    className="yv4-button yv4-button--outline"
                  >
                    Apply sort
                  </button>
                </noscript>
              </Form>
            </div>
            {items.length ? (
              <ul className="yv4-catalogue-cards" role="list">
                {items.map((item) => (
                  <li key={item.templateId}>
                    <V4Card
                      item={item}
                      saved={account?.wishlist.includes(item.templateId)}
                      canSave={account?.collectionsAvailable ?? true}
                      signedIn={Boolean(account)}
                      returnTo={catalogueHref(query)}
                    />
                  </li>
                ))}
              </ul>
            ) : (
              <div className="yv4-empty">
                <h3>No invitations found</h3>
                <p>Try another search or clear the filters.</p>
                <Link
                  className="yv4-button yv4-button--outline"
                  href={catalogueHref(catalogueDefaults)}
                >
                  Clear search and filters
                </Link>
              </div>
            )}
          </section>
        </div>
      </main>
      <V4Footer />
    </div>
  );
}
