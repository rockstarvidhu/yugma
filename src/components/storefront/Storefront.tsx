import { HowItWorksVideo } from "./HowItWorksVideo";
import type { AccountHeaderData } from "@/lib/account/model";
import Link from "next/link";
import { StorefrontHeader } from "./StorefrontHeader";
import { StorefrontExperience } from "./StorefrontExperience";
import { ProductTransition } from "./ProductTransition";
import { V4Card } from "./V4Card";
import { V4Footer } from "./V4Footer";
import { V4Hero } from "./V4Hero";
import { V4Icon } from "./V4Icon";
import { catalogueItems } from "./v4-catalogue";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import "./v4.css";
import "./v4-final.css";

const steps = [
  [
    "layers",
    "Choose a design",
    "Explore the collection and open a real sample invitation.",
  ],
  [
    "edit",
    "Add your details",
    "Try personalising a demo or start a private draft where available.",
  ],
  [
    "share",
    "Share with your guests",
    "Publish and send a link when your design supports publishing.",
  ],
] as const;

const questions = [
  [
    "What is a YUGMA digital invitation?",
    "It’s a wedding website guests can visit from their browser. Depending on the design, it can include your story, photographs, ceremony times and directions.",
  ],
  [
    "How do I personalise an invitation?",
    "Some demos let you try your details immediately. Where private drafts are available, sign in to Studio to edit and save your invitation.",
  ],
  [
    "How do I share it with guests?",
    "Once your design is eligible and your invitation is published, you can copy its link from Studio and share it directly.",
  ],
  [
    "Can guests RSVP?",
    "RSVP availability depends on the design and its release status. A sample RSVP is a rehearsal and the invitation indicates when responses are saved.",
  ],
  [
    "Can I make changes after publishing?",
    "Check the editing and sharing information for your design. Contact support if you need help changing an invitation that guests already have.",
  ],
  [
    "Do invitations support music?",
    "Some designs offer music controls. Guests can choose when to play and pause the music, and some designs open in silence.",
  ],
  [
    "How does pricing work?",
    "When checkout is available, the current price appears on the product page and again before payment. Test Mode prices are for testing.",
  ],
] as const;

export function Storefront({
  account,
  supportEmail,
  prices,
  drafts,
  test,
}: {
  account?: AccountHeaderData;
  supportEmail?: string;
  prices?: Record<string, number>;
  drafts?: string[];
  test?: boolean;
}) {
  const items = catalogueItems(getStorefrontCatalogue(), prices, drafts, {
    test,
  });
  const featured = ["mazha", "noor", "scribbled-with-love"].flatMap((id) =>
    items.filter((item) => item.templateId === id),
  );
  const designs = [featured[0], featured[2], featured[1]]
    .filter(Boolean)
    .map((item) => ({
      id: item.templateId,
      name: item.name,
      preview: item.preview,
      href: "/templates/" + item.templateId,
    }));
  return (
    <StorefrontExperience>
      <ProductTransition />
      <noscript>
        <style>{`
      .yv4-hero .yv4-atmosphere::before, .yv4-hero .yv4-atmosphere::after, .yv4-hero .yv4-hero-word { animation: none; }
      .yv4-hero-progress, .yv4-hero-controls { visibility: hidden; }
    `}</style>
      </noscript>
      <a href="#main" className="yv4-skip">
        Skip to content
      </a>
      <StorefrontHeader account={account} />
      <main id="main">
        <V4Hero designs={designs} />
        <section
          className="yv4-signature yv4-scene"
          id="templates"
          aria-labelledby="explore-heading"
        >
          <div className="yv4-wrap yv4-section">
            <div className="yv4-section-heading">
              <div>
                <h2 id="explore-heading">Signature Collection</h2>
              </div>
            </div>
            <ul className="yv4-featured-grid" role="list">
              {featured.map((item) => (
                <li key={item.templateId}>
                  <V4Card
                    item={item}
                    variant="featured"
                    saved={account?.wishlist.includes(item.templateId)}
                    canSave={account?.collectionsAvailable ?? true}
                    signedIn={Boolean(account)}
                    returnTo="/"
                  />
                </li>
              ))}
            </ul>
            <Link
              className="yv4-button yv4-button--outline yv4-all-templates"
              href="/templates"
            >
              View All Templates <V4Icon name="arrow" size={18} />
            </Link>
          </div>
        </section>
        <section
          className="yv4-how yv4-scene"
          id="how-it-works"
          aria-labelledby="how-title"
        >
          <div className="yv4-wrap yv4-section" id="statement">
            <h2 id="how-title">How it works</h2>
            <ol>
              {steps.map(([icon, name, copy]) => (
                <li key={name}>
                  <span className="yv4-step-icon">
                    <V4Icon name={icon} size={24} />
                  </span>
                  <div>
                    <h3>{name}</h3>
                    <p>{copy}</p>
                  </div>
                </li>
              ))}
            </ol>
            <HowItWorksVideo />
          </div>
        </section>
        <section
          className="yv4-faq yv4-scene"
          id="faq"
          aria-labelledby="faq-title"
        >
          <div className="yv4-wrap yv4-section">
            <h2 id="faq-title">Frequently asked questions</h2>
            <div>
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
      <V4Footer supportEmail={supportEmail} />
    </StorefrontExperience>
  );
}
