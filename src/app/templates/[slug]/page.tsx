import { readAccountHeader } from "@/lib/account/store";
import { FavouriteButton } from "@/components/storefront/FavouriteButton";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ProductTransition } from "@/components/storefront/ProductTransition";
import { StorefrontHeader } from "@/components/storefront/StorefrontHeader";
import { V4Card } from "@/components/storefront/V4Card";
import { V4Footer } from "@/components/storefront/V4Footer";
import { V4Icon } from "@/components/storefront/V4Icon";
import { V4ProductPreview } from "@/components/storefront/V4ProductPreview";
import {
  catalogueItems,
  formatListingPrice,
  personaliseHref,
} from "@/components/storefront/v4-catalogue";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import { readCheckoutPrices } from "@/lib/checkout/catalogue";
import { checkoutMode } from "@/lib/checkout/mode";
import { readDraftTemplateKeys } from "@/lib/drafts/eligibility";
import {
  BAPTISM_CATALOGUE_HREF,
  BAPTISM_ID,
} from "@/templates/baptism/content";
import "@/components/storefront/v4.css";
import "@/components/storefront/v4-final.css";

async function listing(params: PageProps<"/templates/[slug]">["params"]) {
  const { slug } = await params;
  const item = getStorefrontCatalogue().find(
    (item) => item.templateId === slug,
  );
  if (!item) notFound();
  return item;
}
export async function generateMetadata({
  params,
}: PageProps<"/templates/[slug]">) {
  const item = await listing(params);
  const url = `/templates/${item.templateId}`;
  return {
    title: item.name,
    description: item.description,
    alternates: { canonical: url },
    openGraph: {
      title: item.name,
      description: item.description,
      url,
      type: "website",
      images: [{ ...item.preview, url: item.preview.src }],
    },
    twitter: {
      card: "summary_large_image",
      title: item.name,
      description: item.description,
      images: [item.preview.src],
    },
  };
}
export default async function TemplatePage({
  params,
}: PageProps<"/templates/[slug]">) {
  const original = await listing(params);
  const [prices, drafts, account] = await Promise.all([
    readCheckoutPrices().catch(() => ({})),
    readDraftTemplateKeys().catch(() => []),
    readAccountHeader(),
  ]);
  const all = catalogueItems(getStorefrontCatalogue(), prices, drafts, {
    test: checkoutMode() === "test",
    showLaunchPrices: true,
  });
  const item = all.find(
    ({ templateId }) => templateId === original.templateId,
  )!;
  const baptism = item.templateId === BAPTISM_ID;
  const related = all
    .filter(
      (candidate) =>
        candidate.templateId !== item.templateId &&
        candidate.themes.some((theme) => item.themes.includes(theme)),
    )
    .slice(0, 3);

  const editHref = personaliseHref(item, Boolean(account));
  return (
    <div className="yugma-v4 ux-functional">
      <ProductTransition />
      <a href="#main" className="yv4-skip">
        Skip to content
      </a>
      <StorefrontHeader
        current={baptism ? "Baptism" : "Templates"}
        account={account}
        returnTo={`/templates/${item.templateId}`}
      />
      <main id="main" className="yv4-wrap yv4-product">
        <nav className="yv4-breadcrumbs" aria-label="Breadcrumb">
          {/* A document navigation opts in to a shared artwork transition when supported. */}
          <a
            href={
              baptism ? BAPTISM_CATALOGUE_HREF : "/templates#catalogue-results"
            }
          >
            {baptism ? "Baptism" : "Templates"}
          </a>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{item.name}</span>
        </nav>
        <section className="yv4-product-grid" aria-labelledby="product-heading">
          <V4ProductPreview id={item.templateId} preview={item.preview} />
          <div className="yv4-product-details">
            <p className="yv4-eyebrow">{item.paletteLabel}</p>
            <div className="ux-product-name">
              <h1 id="product-heading">{item.name}</h1>
              {(account?.collectionsAvailable ?? true) && (
                <FavouriteButton
                  templateKey={item.templateId}
                  name={item.name}
                  saved={account?.wishlist.includes(item.templateId)}
                  returnTo={`/templates/${item.templateId}`}
                />
              )}
            </div>
            <p className="yv4-product-description">{item.description}</p>
            {item.amount !== undefined ? (
              <p className="yv4-product-price">
                <strong>{formatListingPrice(item.amount)}</strong>
              </p>
            ) : (
              <p className="yv4-product-status">Demo available</p>
            )}
            {item.amount !== undefined && item.testPrice && (
              <p className="yv4-test-price-note">
                One-time test payment. No money is charged.
              </p>
            )}
            <div className="yv4-product-actions">
              <Link
                className="yv4-button yv4-button--solid"
                href={item.demoUrl}
                prefetch={false}
              >
                <V4Icon name="play" size={17} /> Live Demo
              </Link>
              {editHref && (
                <Link
                  href={editHref}
                  className="yv4-button yv4-button--outline"
                  prefetch={false}
                >
                  Personalise <V4Icon name="external" size={16} />
                </Link>
              )}
            </div>
            <details open>
              <summary>What’s included</summary>
              <ul className="yv4-product-features">
                {item.features.map(([title, description]) => (
                  <li key={title}>
                    <V4Icon name="check" size={17} />
                    <div>
                      <strong>{title}</strong>
                      <p>{description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </details>
            <details>
              <summary>Editing and sharing</summary>
              <p>
                {item.studio
                  ? "You can start a private draft in Studio."
                  : item.personalizeUrl
                    ? "Try supported edits with your details in the demo."
                    : "Explore a fictional sample in the live demo."}{" "}
                The invitation is an interactive web experience. Checkout and
                publication are available only where enabled for this design.
              </p>
            </details>
          </div>
        </section>
        {related.length > 0 && (
          <section
            className="yv4-related yv4-section"
            aria-labelledby="related-heading"
          >
            <h2 id="related-heading">Related templates</h2>
            <ul className="yv4-catalogue-cards" role="list">
              {related.map((next) => (
                <li key={next.templateId}>
                  <V4Card
                    item={next}
                    variant="related"
                    saved={account?.wishlist.includes(next.templateId)}
                    canSave={account?.collectionsAvailable ?? true}
                    signedIn={Boolean(account)}
                    returnTo={`/templates/${item.templateId}`}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      <V4Footer />
    </div>
  );
}
