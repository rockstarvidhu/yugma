import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import {
  reviewArtBase,
  storefrontPhotoReviewEnabled,
} from "@/lib/home-hero-assets";
import { HomepageHeroSequence } from "./HomepageHeroSequence";
import { SignatureMarquee, StorefrontExperience } from "./StorefrontExperience";
import {
  InvitationCollection,
  type CollectionEntry,
} from "./InvitationCollection";
import { StorefrontHeader } from "./StorefrontHeader";
import "./storefront.css";

const concepts = ["Heritage", "Serenity"].map((name) => ({
  id: name.toLowerCase(),
  name,
  preview: {
    src: reviewArtBase + "/" + name.toLowerCase() + "-art.svg",
    alt: "",
    width: 360,
    height: 510,
  },
}));
export function Storefront({
  photographic = storefrontPhotoReviewEnabled(),
  signedIn = false,
  supportEmail,
}: {
  photographic?: boolean;
  signedIn?: boolean;
  supportEmail?: string;
} = {}) {
  const designs = getStorefrontCatalogue();
  const entries: CollectionEntry[] = designs.map((item) => ({
    id: item.templateId,
    name: item.name,
    preview: item.preview,
    detail: "/templates/" + item.templateId,
  }));
  if (photographic && entries.length)
    entries.push(
      ...concepts.filter(
        (concept) => !entries.some((entry) => entry.id === concept.id),
      ),
    );
  return (
    <StorefrontExperience review={photographic}>
      <StorefrontHeader signedIn={signedIn} />
      <main>
        <HomepageHeroSequence photographic={photographic} />
        <section
          className="home-purpose"
          id="statement"
          aria-labelledby="purpose-heading"
          tabIndex={-1}
        >
          {photographic && (
            <picture className="purpose-art">
              <source
                media="(max-width: 680px)"
                srcSet={reviewArtBase + "/arch-portrait.webp"}
              />
              <img
                alt=""
                src={reviewArtBase + "/story-right.webp"}
                width={1448}
                height={1086}
                loading="lazy"
              />
            </picture>
          )}
          <div data-reveal>
            <p className="eyebrow">Our purpose</p>
            <h2 id="purpose-heading">
              <span>
                <span>Wedding invitations</span>
              </span>{" "}
              <span>
                <span>
                  that feel <em>personal,</em>
                </span>
              </span>{" "}
              <span>
                <span>
                  cinematic and <em>yours.</em>
                </span>
              </span>
            </h2>
            <span className="editorial-rule" />
            <p className="purpose-description">
              Thoughtfully designed digital invitations for modern celebrations,
              rooted in timeless emotion.
            </p>
          </div>
        </section>
        <InvitationCollection entries={entries} />
      </main>
      <footer className="home-footer" id="contact">
        <div className="footer-information">
          <div>
            <BrandLogo
              tone="sand"
              href="/"
              label="YUGMA home"
              className="footer-wordmark"
            />
          </div>
          <div id="how-it-works">
            <h2>How it works</h2>
            <p>
              Explore a sample, try your details, then preview your invitation.
            </p>
          </div>
          <nav aria-label="Footer navigation">
            <h2>Explore</h2>
            <Link href="/templates">Invitation catalogue</Link>
            <Link href="/studio" prefetch={false}>
              Private Studio
            </Link>
          </nav>
          <div>
            <h2>Invitation help</h2>
            {supportEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail) ? (
              <a href={"mailto:" + supportEmail}>{supportEmail}</a>
            ) : (
              <p>
                For invitation changes, open your saved draft in{" "}
                <Link href="/studio" prefetch={false}>
                  Studio
                </Link>
                . Guests can contact their wedding hosts.
              </p>
            )}
          </div>
        </div>
        <SignatureMarquee />
      </footer>
    </StorefrontExperience>
  );
}
