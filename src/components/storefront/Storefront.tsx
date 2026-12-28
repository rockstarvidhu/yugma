import type { AccountHeaderData } from "@/lib/account/model";
import Link from "next/link";
import Image from "next/image";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { StorefrontHeader } from "./StorefrontHeader";
import { StorefrontExperience } from "./StorefrontExperience";
import { ProductTransition } from "./ProductTransition";
import { Signature, HomepageProcess } from "./HomepageShowcase";
import { PolicyLinks } from "./PolicyLinks";
import { V4Hero } from "./V4Hero";
import { V4Icon } from "./V4Icon";

import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import "./v4.css";
import "./v4-final.css";
import "./homepage.css";

const gallery = [
  {
    id: "under-the-same-sky",
    caption: "Your initials in the stars above a moonlit lake.",
  },
  { id: "all-of-us", caption: "A wedding album made from your photographs." },
  { id: "kalyani", caption: "Velvet curtains part to reveal a painted arch." },
  { id: "mazha", caption: "A love story wrapped in Kerala’s monsoon." },
  {
    id: "nayanakavya",
    caption: "A pair of portraits, told through your eyes.",
  },
  { id: "the-long-way", caption: "A sunset drive along the Goan coast." },
] as const;

const artDirectory = "/images/storefront/v4/home/";

const questions = [
  [
    "What is a Yugma invitation?",
    "It’s a wedding website you share with a link. Guests can see your celebration details, find the venue and explore your story on their phone or computer.",
  ],
  [
    "How much does an invitation cost?",
    "Each design has a one-time price. You’ll find it beside the template and see the total again before you pay.",
  ],
  [
    "Can I personalise it before purchasing?",
    "Yes. Choose Personalise on a template to try your names and wedding details. You can preview your invitation before paying.",
  ],
  [
    "Can I add my own photographs and music?",
    "Choose a design with photo slots to add your pictures. Some designs also include music. Open the live demo to hear the soundtrack and see where your photographs will appear.",
  ],
  [
    "Can I include multiple ceremonies?",
    "Yes, on designs with multiple events. Add the time and venue for each celebration in the editor and preview the schedule before you publish.",
  ],
  [
    "How do I share my invitation on WhatsApp?",
    "After payment, publish your invitation in Studio. Copy the guest link and paste it into a WhatsApp message. Anyone with the link can open and forward it.",
  ],
  [
    "Can I make changes after publishing?",
    "Review your dates, times and venue before you publish. If something changes once your invitation is live, contact Yugma support with your order reference.",
  ],
  [
    "How long will my invitation stay online?",
    "Your guest link stays open through the end of the day three calendar months after your wedding date, in your invitation’s time zone.",
  ],
  [
    "Do my guests need to download an app?",
    "No. Guests tap your link and the invitation opens in their browser.",
  ],
  [
    "Can guests RSVP?",
    "Selected designs include an RSVP form. Check the template’s features before choosing it. Use the published link to collect replies from guests.",
  ],
] as const;

function HomepageFooter({ signedIn }: { signedIn: boolean }) {
  return (
    <footer
      className="yv4-scene hp-footer"
      id="contact"
      data-home-scene
      data-idle=""
    >
      <picture className="hp-pond">
        <source
          media="(max-width: 620px)"
          srcSet={artDirectory + "pond-mobile-crop.webp"}
        />
        <Image
          src={artDirectory + "pond-composite-clean.webp"}
          width={1672}
          height={941}
          alt=""
          sizes="100vw"
        />
      </picture>
      <div className="hp-pond-light" aria-hidden="true" />
      <div className="hp-pond-water" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="yv4-wrap hp-footer-content">
        <div className="hp-footer-brand">
          <BrandLogo
            variant="emblem"
            tone="sand"
            decorative
            className="hp-emblem"
          />
          <BrandLogo
            tone="sand"
            href="/"
            label="YUGMA home"
            className="hp-wordmark"
          />
          <p>The joy of letting them know.</p>
          <Link className="yv4-button hp-explore" href="/templates">
            Explore Invitations <V4Icon name="external" size={17} />
          </Link>
        </div>
        <div className="hp-footer-links">
          <nav aria-label="Discover">
            <p>Discover</p>
            <Link href="/templates">Templates</Link>
            <a href="#how-it-works">How it works</a>
            <a
              href="https://www.instagram.com/by.yugma/"
              aria-label="Yugma on Instagram"
            >
              <svg
                width="21"
                height="21"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                aria-hidden="true"
              >
                <rect x="3" y="3" width="18" height="18" rx="5" />
                <circle cx="12" cy="12" r="4.25" />
                <circle cx="17.5" cy="6.5" r=".6" />
              </svg>
            </a>
          </nav>
          <nav aria-label="Help and account">
            <p>Support</p>
            <Link href="/support">Contact us</Link>
            <a href="#faq">FAQs</a>
            <Link href={signedIn ? "/account" : "/sign-in?next=%2Faccount"}>
              My account
            </Link>
          </nav>
        </div>
        <div className="hp-footer-bottom">
          <span>© YUGMA</span>
          <PolicyLinks publicPath="/" />
        </div>
      </div>
    </footer>
  );
}

export function Storefront({ account }: { account?: AccountHeaderData }) {
  const items = getStorefrontCatalogue();
  const featured = gallery.flatMap(({ id, caption }) => {
    const item = items.find((design) => design.templateId === id);
    return item ? [{ item, caption }] : [];
  });
  const designs = ["mazha", "the-long-way", "nayanakavya"].flatMap((id) => {
    const design = featured.find(({ item }) => item.templateId === id)?.item;
    return design
      ? [
          {
            id,
            name: design.name,
            preview: design.preview,
            href: "/templates/" + id,
          },
        ]
      : [];
  });
  return (
    <StorefrontExperience>
      <ProductTransition />
      <noscript>
        <style>{`
          .yv4-hero .yv4-atmosphere::before, .yv4-hero .yv4-atmosphere::after,
          .yv4-hero .yv4-hero-word, .yv4-hero .yv4-hero-copy > p { animation: none; }
          .yv4-hero-progress, .yv4-hero-controls { visibility: hidden; }
          .hp-process-video { display: none; }
        `}</style>
      </noscript>
      <a href="#main" className="yv4-skip">
        Skip to content
      </a>
      <StorefrontHeader account={account} />
      <main id="main">
        <V4Hero designs={designs} />
        <section
          className="yv4-scene hp-signature"
          id="templates"
          aria-labelledby="explore-heading"
          data-home-scene
          data-idle=""
        >
          <div className="yv4-wrap">
            <div className="hp-collection-heading">
              <p className="yv4-eyebrow">Signature Collection</p>
              <h2 id="explore-heading">
                Different stories. <em>Different worlds.</em>
              </h2>
              <p>
                A curated collection of wedding invitations, each with its own
                atmosphere.
              </p>
            </div>
            <Signature
              cards={featured.map(({ item, caption }) => ({
                id: item.templateId,
                name: item.name,
                preview: item.preview,
                caption,
              }))}
            />
            <Link
              className="yv4-button yv4-button--outline hp-collection-link"
              href="/templates"
            >
              Explore the collection <V4Icon name="arrow" size={16} />
            </Link>
          </div>
        </section>
        <HomepageProcess />
        <section
          className="yv4-faq yv4-scene hp-faq"
          id="faq"
          aria-labelledby="faq-title"
          data-home-scene
          data-idle=""
        >
          <div className="yv4-wrap hp-faq-grid">
            <div>
              <p className="yv4-eyebrow">FAQ</p>
              <h2 id="faq-title">
                A few things you might <em>wonder.</em>
              </h2>
              <p className="hp-faq-intro">
                Still have questions? We’re here to help.
              </p>
              <Link className="yv4-text-link" href="/support">
                Get in touch <V4Icon name="external" size={14} />
              </Link>
            </div>
            <div className="hp-questions">
              {questions.map(([question, answer]) => (
                <details key={question}>
                  <summary>{question}</summary>
                  <p>{answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
      <HomepageFooter signedIn={Boolean(account)} />
    </StorefrontExperience>
  );
}
