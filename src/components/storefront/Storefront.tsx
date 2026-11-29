import { ProductTransition } from "./ProductTransition";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import {
  storefrontArtBase,
  storefrontPhotographyEnabled,
} from "@/lib/home-hero-assets";
import { HomepageHeroSequence } from "./HomepageHeroSequence";
import { CrossingRibbons } from "./CrossingRibbons";
import { KineticText } from "./KineticText";
import { StorefrontExperience } from "./StorefrontExperience";
import {
  InvitationCollection,
  type CollectionEntry,
} from "./InvitationCollection";
import { StorefrontHeader } from "./StorefrontHeader";
import { PolicyLinks } from "./PolicyLinks";
import "./storefront.css";

const concepts = ["Heritage", "Serenity"].map((name) => ({
  id: name.toLowerCase(),
  name,
  preview: {
    src: storefrontArtBase + "/" + name.toLowerCase() + "-art.svg",
    alt: "",
    width: 360,
    height: 510,
  },
}));
export function Storefront({
  photographic = storefrontPhotographyEnabled(),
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
      <ProductTransition />
      <StorefrontHeader signedIn={signedIn} />
      <main>
        <div className="chapter-sequence">
          <div className="scene-landscape scene-hands" aria-hidden="true">
            {" "}
            {photographic && (
              <picture className="home-hero-art">
                <source
                  media="(min-aspect-ratio: 1/1)"
                  srcSet={storefrontArtBase + "/hero-wide.webp"}
                  width={1672}
                  height={941}
                />
                <img
                  src={storefrontArtBase + "/hero-portrait.webp"}
                  alt=""
                  width={941}
                  height={1672}
                  loading="eager"
                  fetchPriority="high"
                />
              </picture>
            )}
          </div>
          <div
            className="scene-landscape scene-architecture"
            aria-hidden="true"
          >
            {" "}
            {photographic && (
              <picture className="purpose-art">
                <source
                  media="(max-width: 680px)"
                  srcSet={storefrontArtBase + "/arch-portrait.webp"}
                />
                <img
                  alt=""
                  src={storefrontArtBase + "/story-right.webp"}
                  width={1448}
                  height={1086}
                  loading="lazy"
                />
              </picture>
            )}
          </div>
          <div className="scene-landscape scene-garden" aria-hidden="true">
            <div className="collection-light" />
            <div className="collection-flowers" />
          </div>
          <HomepageHeroSequence />
          <section
            className="home-purpose"
            id="statement"
            aria-labelledby="purpose-heading"
            tabIndex={-1}
          >
            <div data-reveal>
              <p className="eyebrow">Our purpose</p>
              <h2 id="purpose-heading">
                <KineticText
                  text="Wedding invitations that feel personal, cinematic and yours."
                  emphasis={["personal,", "yours."]}
                />
              </h2>
              <span className="editorial-rule" />
              <p className="purpose-description">
                Thoughtfully designed digital invitations for modern
                celebrations, rooted in timeless emotion.
              </p>
            </div>
          </section>
          <InvitationCollection entries={entries} />
        </div>
        <CrossingRibbons />
        <section
          className="journey-guide"
          id="how-it-works"
          aria-labelledby="guide-title"
        >
          <p className="eyebrow">How it works</p>
          <h2 id="guide-title">
            <KineticText text="From your story to their screens." />
          </h2>
          <ol>
            {[
              [
                "Find your invitation.",
                "Choose a design that feels like the two of you.",
              ],
              [
                "Make it yours.",
                "Add your names, photographs and the details of your celebration.",
              ],
              [
                "Share your moment.",
                "Publish your invitation after purchase and share it with the people you love.",
              ],
            ].map(([title, copy], index) => (
              <li key={title}>
                <span aria-hidden="true">0{index + 1}</span>
                <h3>{title}</h3>
                <p>{copy}</p>
              </li>
            ))}
          </ol>
          <small>
            Public purchases haven’t opened yet. You can explore the demo today.
          </small>
        </section>
      </main>
      <footer className="home-footer" id="contact">
        <div className="footer-information">
          <nav aria-labelledby="explore-title">
            <h2 id="explore-title">Explore</h2>
            <p>
              Every celebration has a character of its own. Find an invitation
              that reflects yours.
            </p>
            <a href="#templates">Invitation collection</a>
            <a href="#statement">Our purpose</a>
            <Link href="/studio" prefetch={false}>
              Your invitations
            </Link>
          </nav>
          <div>
            <h2>Invitation Help</h2>
            <p>
              A little help with the details, so you can focus on the
              celebration.
            </p>
            {supportEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail) ? (
              <a href={"mailto:" + supportEmail}>Contact us</a>
            ) : (
              <p>For guest questions, contact your wedding hosts.</p>
            )}
            {process.env.CHECKOUT_STAGING_POLICIES === "true" && (
              <Link href="/checkout/information">
                Payment &amp; refund information
              </Link>
            )}
            <PolicyLinks />
          </div>
        </div>
        <div className="brand-closing">
          <BrandLogo
            tone="sand"
            variant="emblem"
            decorative
            className="closing-mark"
          />
          <p>Two lives. One journey.</p>
          <small>© {new Date().getFullYear()} YUGMA</small>
        </div>
      </footer>
    </StorefrontExperience>
  );
}
