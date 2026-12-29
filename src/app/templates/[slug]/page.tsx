import { siteMetadataBase } from "@/lib/site-metadata";
import { readAccountHeader } from "@/lib/account/store";
import { FavouriteButton } from "@/components/storefront/FavouriteButton";
import { notFound } from "next/navigation";
import { BrowseLink } from "@/components/storefront/BrowseLink";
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
import "@/components/storefront/v4.css";
import "@/components/storefront/v4-final.css";

const themes: Record<string, string> = {
  mazha: "Kerala monsoon",
  noor: "Nikah",
  "scribbled-with-love": "scrapbook",
  "the-long-way": "Goa road trip",
  "the-terrace": "garden",
  "under-the-same-sky": "moonlit",
  "temple-vows": "temple",
  nayanakavya: "portrait",
  kalyani: "illustrated",
  "vow-in-velvet": "photo booth",
  "wedding-gazette": "newspaper",
  "wedding-issue": "magazine",
  "contact-sheet": "film strip",
  "after-hours": "evening",
  "all-of-us": "photo album",
};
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
  const title =
    item.name +
    " – " +
    (themes[item.templateId] ?? "digital") +
    " wedding invitation";
  const description =
    "Preview " +
    item.name +
    " and personalise your digital invitation. " +
    item.description;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      images: [{ ...item.preview, url: item.preview.src }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [item.preview.src],
    },
  };
}
export default async function TemplatePage({
  params,
}: PageProps<"/templates/[slug]">) {
  const original = await listing(params);
  const [prices, drafts, account] = await Promise.all([
    readCheckoutPrices().catch((): Record<string, number> => ({})),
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
  const related = all
    .filter(({ templateId }) => templateId !== item.templateId)
    .slice(0, 3);

  const origin = siteMetadataBase();
  const crumb = {
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Templates",
        item: new URL("/templates", origin).href,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: item.name,
        item: new URL("/templates/" + item.templateId, origin).href,
      },
    ],
  };
  const url = new URL("/templates/" + item.templateId, origin).href;
  const service = {
    "@type": "Service",
    serviceType: "Digital wedding invitation",
    name: item.name,
    description: item.description,
    image: new URL(item.preview.src, origin).href,
    url,
    provider: { "@id": "https://www.yugma.co.in/#organization" },
    // The storefront may show a fallback launch price when checkout is off.
    offers:
      checkoutMode() === "live" &&
      item.amount !== undefined &&
      prices[item.templateId] === item.amount
        ? {
            "@type": "Offer",
            priceCurrency: "INR",
            price: (item.amount / 100).toFixed(2),
            url,
          }
        : undefined,
  };
  const editHref = personaliseHref(item, Boolean(account));
  return (
    <div className="yugma-v4 ux-functional">
      <ProductTransition />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@graph": [crumb, service],
          }).replace(/</g, "\\u003c"),
        }}
      />
      <a href="#main" className="yv4-skip">
        Skip to content
      </a>
      <StorefrontHeader
        current="Templates"
        account={account}
        returnTo={`/templates/${item.templateId}`}
      />
      <main id="main" className="yv4-wrap yv4-product">
        <nav className="yv4-breadcrumbs" aria-label="Breadcrumb">
          <BrowseLink href="/templates#catalogue-results">Templates</BrowseLink>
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
              <BrowseLink
                className="yv4-button yv4-button--solid"
                href={item.demoUrl}
              >
                <V4Icon name="play" size={17} /> Live Demo
              </BrowseLink>
              {editHref && (
                <BrowseLink
                  href={editHref}
                  className="yv4-button yv4-button--outline"
                >
                  Personalise <V4Icon name="external" size={16} />
                </BrowseLink>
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
      <V4Footer publicPath={"/templates/" + item.templateId} />
    </div>
  );
}
