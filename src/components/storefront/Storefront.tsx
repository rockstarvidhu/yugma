import Link from "next/link";
import { StorefrontHeader } from "./StorefrontHeader";
import { ProductTransition } from "./ProductTransition";
import { V4Card } from "./V4Card";
import { V4Footer } from "./V4Footer";
import { V4Hero, type HeroDesign } from "./V4Hero";
import { V4Icon } from "./V4Icon";
import { V4StudioRehearsal } from "./V4StudioRehearsal";
import { catalogueItems } from "./v4-catalogue";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import "./v4.css";

const features = [
  ["users", "Guest responses", "Rehearse RSVP on supported designs."],
  ["calendar", "Multiple events", "Make room for every celebration."],
  ["photo", "Photo galleries", "Share photographs on supported designs."],
  ["pin", "Venue directions", "Help guests find their way."],
  [
    "share",
    "Easy sharing",
    "Send your invitation by link when publishing is available.",
  ],
] as const;

const steps = [
  [
    "layers",
    "Choose a template",
    "Explore designs and open a real sample invitation.",
  ],
  [
    "edit",
    "Make it yours",
    "Try your details in a demo or edit a private Studio draft where available.",
  ],
  [
    "share",
    "Share with your guests",
    "Review your invitation before sharing. Publishing availability varies by design.",
  ],
] as const;

export function Storefront({
  signedIn = false,
  supportEmail,
  prices,
  drafts,
  test,
  reviewNoor = false,
}: {
  signedIn?: boolean;
  supportEmail?: string;
  prices?: Record<string, number>;
  drafts?: string[];
  test?: boolean;
  reviewNoor?: boolean;
}) {
  const items = catalogueItems(getStorefrontCatalogue(), prices, drafts, test);
  const featured = ["mazha", "scribbled-with-love", "afterglow"].flatMap((id) =>
    items.filter((item) => item.templateId === id),
  );
  const designs: HeroDesign[] = featured.map((item) => ({
    name: item.name,
    preview: item.preview,
    href: "/templates/" + item.templateId,
  }));
  if (reviewNoor && designs.length === 3)
    designs[2] = {
      name: "Noor (local preview)",
      href: "/dev/noor",
      preview: {
        src: "/templates/noor/films/hero-mobile.webp",
        width: 720,
        height: 1280,
      },
    };

  return (
    <div className="yugma-v4">
      <ProductTransition />
      <noscript>
        <style>{`
        .yv4-hero .yv4-atmosphere::before, .yv4-hero .yv4-atmosphere::after, .yv4-hero .yv4-hero-word { animation: none; }
        .yv4-hero-progress, .yv4-hero-controls, .yv4-rehearsal-editor label, .yv4-rehearsal-editor button { visibility: hidden; }
      `}</style>
      </noscript>
      <a href="#main" className="yv4-skip">
        Skip to content
      </a>
      <StorefrontHeader signedIn={signedIn} />
      <main id="main">
        <V4Hero designs={designs} />
        <section
          className="yv4-wrap yv4-section yv4-home-catalogue"
          id="templates"
          aria-labelledby="explore-heading"
        >
          <div className="yv4-section-heading">
            <div>
              <p className="yv4-eyebrow">Explore Templates</p>
              <h2 id="explore-heading">Find a world that feels like you.</h2>
              <p>Find the perfect invitation for your celebration.</p>
            </div>
            <div className="yv4-discovery">
              <form
                action="/templates#catalogue-results"
                className="yv4-search"
              >
                <V4Icon name="search" size={18} />
                <label htmlFor="home-template-search" className="sr-only">
                  Search templates
                </label>
                <input
                  type="search"
                  id="home-template-search"
                  name="q"
                  placeholder="Search templates…"
                  maxLength={120}
                />
                <button aria-label="Search" type="submit">
                  <V4Icon name="arrow" size={18} />
                </button>
              </form>
              <div className="yv4-pills">
                <Link href="/templates" aria-current="true">
                  All
                </Link>
                <Link href="/templates?style=Illustrated#catalogue-results">
                  Illustrated
                </Link>
                <Link href="/templates?style=Photographic#catalogue-results">
                  Photographic
                </Link>
              </div>
            </div>
          </div>
          <ul className="yv4-featured-grid" role="list">
            {featured.map((item) => (
              <li key={item.templateId}>
                <V4Card item={item} variant="featured" />
              </li>
            ))}
          </ul>
          <Link
            className="yv4-button yv4-button--outline yv4-all-templates"
            href="/templates"
          >
            View All Templates <V4Icon name="arrow" size={18} />
          </Link>
        </section>
        <section
          className="yv4-studio-feature"
          id="about"
          aria-labelledby="studio-feature-heading"
        >
          <div className="yv4-wrap yv4-section yv4-studio-grid">
            <div>
              <p className="yv4-eyebrow">YUGMA Studio</p>
              <h2 id="studio-feature-heading">Make it yours.</h2>
              <p>
                Bring your names, photographs and wedding details together. See
                how your invitation looks as you work.
              </p>
              <Link href="/studio" className="yv4-button yv4-button--solid">
                Open Studio <V4Icon name="external" size={16} />
              </Link>
            </div>
            <V4StudioRehearsal />
          </div>
        </section>
        <section
          className="yv4-wrap yv4-features"
          id="statement"
          aria-labelledby="features-heading"
        >
          <div>
            <p className="yv4-eyebrow">More than an invitation</p>
            <h2 id="features-heading">
              Everything you need for your celebration.
            </h2>
          </div>
          <ul role="list">
            {features.map(([icon, name, copy]) => (
              <li key={name}>
                <V4Icon name={icon} size={26} />
                <h3>{name}</h3>
                <p>{copy}</p>
              </li>
            ))}
          </ul>
        </section>
        <section
          className="yv4-how"
          id="how-it-works"
          aria-labelledby="how-title"
        >
          <div className="yv4-wrap yv4-section">
            <div>
              <p className="yv4-eyebrow">How it works</p>
              <h2 id="how-title">Create in 3 simple steps.</h2>
            </div>
            <ol>
              {steps.map(([icon, name, copy], index) => (
                <li key={name}>
                  <span className="yv4-step-icon">
                    <V4Icon name={icon} size={23} />
                  </span>
                  <div>
                    <p className="yv4-eyebrow">Step {index + 1}</p>
                    <h3>{name}</h3>
                    <p>{copy}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>
      <V4Footer supportEmail={supportEmail} />
    </div>
  );
}
