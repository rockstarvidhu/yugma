import { ProductTransition } from "@/components/storefront/ProductTransition";
import { PolicyLinks } from "@/components/storefront/PolicyLinks";
import { KineticText } from "@/components/storefront/KineticText";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import { readCheckoutPrices } from "@/lib/checkout/catalogue";
import { checkoutMode } from "@/lib/checkout/mode";
import { readDraftTemplateKeys } from "@/lib/drafts/eligibility";
import "@/components/storefront/storefront.css";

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
      images: [
        {
          url: item.preview.src,
          width: item.preview.width,
          height: item.preview.height,
          alt: item.preview.alt,
        },
      ],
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
  const item = await listing(params);
  const studioAvailable = (
    await readDraftTemplateKeys().catch((): string[] => [])
  ).includes(item.templateId);
  const reviewPrices: Record<string, number> = await readCheckoutPrices().catch(
    () => ({}),
  );
  return (
    <div className="home-editorial product-page">
      <ProductTransition />
      <header>
        <BrandLogo href="/" label="YUGMA home" className="product-brand" />
        {/* A document navigation lets the browser carry the cover back into the collection. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/#templates">Back to collection</a>
      </header>
      <main>
        <section
          className="home-product"
          id={"design-" + item.templateId}
          aria-labelledby={"heading-" + item.templateId}
        >
          <div className="product-art">
            <Image
              className="product-cover"
              style={{ viewTransitionName: "invitation-" + item.templateId }}
              {...item.preview}
              alt={item.preview.alt}
              sizes="(max-width:680px) 58vw, 24vw"
              loading="eager"
              unoptimized
            />
          </div>
          <div className="product-main" data-reveal>
            <p className="eyebrow">Signature invitation</p>
            <h1 id={"heading-" + item.templateId}>
              <KineticText text={item.name} />
            </h1>
            <p>
              <KineticText text={item.description} delay={160} />
            </p>
            <span className="editorial-rule" />
            {item.price &&
            Number.isSafeInteger(reviewPrices[item.templateId]) ? (
              <>
                <p className="product-availability">
                  {new Intl.NumberFormat("en-IN", {
                    style: "currency",
                    currency: item.price.currency,
                    maximumFractionDigits: 2,
                    minimumFractionDigits: 0,
                  }).format(reviewPrices[item.templateId] / 100)}
                </p>
                <small>
                  {checkoutMode() === "live"
                    ? "One-time payment"
                    : "One-time test payment. No money is charged."}
                </small>
              </>
            ) : (
              <>
                <p className="product-availability">Demo available</p>
                <small>Public purchases haven’t opened yet.</small>
              </>
            )}
          </div>
          <ul className="product-features">
            {item.features.map(([name, text], i) => (
              <li key={name}>
                <svg
                  width="23"
                  height="23"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.15"
                  aria-hidden="true"
                >
                  {i === 0 ? (
                    <>
                      <rect x="2.5" y="4" width="19" height="15" rx="1" />
                      <path d="m3 17 6-6 4 3 3-3 5 5" />
                      <circle cx="16" cy="8.5" r="1.3" />
                    </>
                  ) : i === 1 ? (
                    <>
                      <rect x="3" y="5" width="18" height="16" rx="1.5" />
                      <path d="M7 2v6m10-6v6M3 10h18m-14 4h3m3 0h3" />
                    </>
                  ) : (
                    <>
                      <path d="M19.5 10c0 5-7.5 12-7.5 12S4.5 15 4.5 10a7.5 7.5 0 0 1 15 0Z" />
                      <circle cx="12" cy="10" r="2.6" />
                    </>
                  )}
                </svg>
                <div>
                  <strong>{name}</strong>
                  <p>{text}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="home-actions product-actions">
            <Link className="home-button forest" href={item.demoUrl}>
              {item.demoLabel ?? "View Demo"}
            </Link>
            {item.personalizeUrl && (
              <Link
                className="home-button outline"
                href={
                  studioAvailable
                    ? "/create/" + item.templateId
                    : item.personalizeUrl
                }
              >
                {studioAvailable ? "Edit Invitation" : "Try Your Details"}
              </Link>
            )}
          </div>
        </section>
      </main>
      <footer>
        <PolicyLinks />
        {process.env.CHECKOUT_STAGING_POLICIES === "true" && (
          <Link href="/checkout/information">Payment information</Link>
        )}
      </footer>
    </div>
  );
}
