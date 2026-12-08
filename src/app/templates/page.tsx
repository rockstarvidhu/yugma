import type { Metadata } from "next";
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
  studioAccess,
  type CatalogueQuery,
} from "@/components/storefront/v4-catalogue";
import { readCheckoutPrices } from "@/lib/checkout/catalogue";
import { checkoutMode } from "@/lib/checkout/mode";
import { readDraftTemplateKeys } from "@/lib/drafts/eligibility";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import "@/components/storefront/v4.css";

const title = "Wedding invitation templates";
const description =
  "Explore YUGMA’s digital wedding invitations. View a sample and preview it with your own details.";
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

function Filters({
  styles,
  query,
  mobile = false,
}: {
  styles: string[];
  query: CatalogueQuery;
  mobile?: boolean;
}) {
  return (
    <form
      action="/templates#catalogue-results"
      className="yv4-filters"
      aria-label={mobile ? "Mobile filters" : "Filter templates"}
    >
      <input type="hidden" name="q" value={query.q} />
      <input type="hidden" name="sort" value={query.sort} />
      <fieldset>
        <legend>Style</legend>
        {[["", "All styles"], ...styles.map((style) => [style, style])].map(
          ([value, label]) => (
            <label key={label}>
              <input
                type="radio"
                name="style"
                value={value}
                defaultChecked={query.style === value}
              />
              {label}
            </label>
          ),
        )}
      </fieldset>
      <fieldset>
        <legend>Availability</legend>
        {[["", "All invitations"], ...studioAccess].map(([value, label]) => (
          <label key={label}>
            <input
              type="radio"
              name="access"
              value={value}
              defaultChecked={query.access === value}
            />
            {label}
          </label>
        ))}
      </fieldset>
      <button type="submit" className="yv4-button yv4-button--solid">
        Apply filters
      </button>
      <Link className="yv4-text-link" href={catalogueHref(catalogueDefaults)}>
        Clear all
      </Link>
    </form>
  );
}
export const dynamic = "force-dynamic";
export default async function TemplatesPage(
  { searchParams }: Pick<PageProps<"/templates">, "searchParams"> = {
    searchParams: Promise.resolve({}),
  },
) {
  const [prices, drafts] = await Promise.all([
    readCheckoutPrices().catch(() => ({})),
    readDraftTemplateKeys().catch(() => []),
  ]);
  const collection = catalogueItems(
    getStorefrontCatalogue(),
    prices,
    drafts,
    checkoutMode() === "test",
  );
  const styles = [
    ...new Set(collection.map(({ style }) => style).filter(Boolean)),
  ].sort();
  const query = readCatalogueQuery(await searchParams, styles);
  const items = filterCatalogue(collection, query);
  return (
    <div className="yugma-v4">
      <ProductTransition />
      <a href="#main" className="yv4-skip">
        Skip to content
      </a>
      <StorefrontHeader current="Templates" />
      <main id="main" className="yv4-wrap yv4-section yv4-catalogue">
        <div className="yv4-section-heading yv4-catalogue-title">
          <div>
            <p className="yv4-eyebrow">Templates</p>
            <h1>Explore our invitation collection.</h1>
            <p>Find the perfect invitation for your celebration.</p>
          </div>
          <form action="/templates#catalogue-results" className="yv4-search">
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
            <input type="hidden" name="style" value={query.style} />
            <input type="hidden" name="access" value={query.access} />
            <input type="hidden" name="sort" value={query.sort} />
            <button aria-label="Search" type="submit">
              <V4Icon name="arrow" size={18} />
            </button>
          </form>
        </div>
        <div className="yv4-catalogue-grid">
          <aside className="yv4-catalogue-rail">
            <h2>Filters</h2>
            <Filters styles={styles} query={query} />
          </aside>
          <section id="catalogue-results" aria-labelledby="catalogue-count">
            <details className="yv4-mobile-filters">
              <summary>
                Filters{(query.style || query.access) && " · Active"}
              </summary>
              <Filters styles={styles} query={query} mobile />
            </details>
            <div className="yv4-catalogue-controls">
              <nav aria-label="Template styles" className="yv4-pills">
                {["", ...styles].map((style) => (
                  <a
                    key={style}
                    href={catalogueHref({ ...query, style })}
                    aria-current={query.style === style ? "true" : undefined}
                  >
                    {style || "All"}
                  </a>
                ))}
              </nav>
              <form action="/templates#catalogue-results" className="yv4-sort">
                <label htmlFor="template-sort" className="sr-only">
                  Sort templates
                </label>
                <select
                  id="template-sort"
                  name="sort"
                  defaultValue={query.sort}
                >
                  <option value="">Featured</option>
                  <option value="name">Name A–Z</option>
                  <option value="price">Lowest listed price</option>
                </select>
                <input type="hidden" name="q" value={query.q} />
                <input type="hidden" name="style" value={query.style} />
                <input type="hidden" name="access" value={query.access} />
                <button
                  type="submit"
                  className="yv4-button yv4-button--outline"
                >
                  Sort
                </button>
              </form>
            </div>
            <h2 className="yv4-result-count" id="catalogue-count">
              {items.length} {items.length === 1 ? "template" : "templates"}
              {query.q && <> for “{query.q}”</>}
            </h2>
            {items.length ? (
              <ul className="yv4-catalogue-cards" role="list">
                {items.map((item) => (
                  <li
                    key={item.templateId}
                    data-availability={item.availability}
                  >
                    <V4Card item={item} />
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
