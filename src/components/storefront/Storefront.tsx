import type { AccountHeaderData } from "@/lib/account/model";
import Link from "next/link";
import Image from "next/image";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { StorefrontHeader } from "./StorefrontHeader";
import { StorefrontExperience } from "./StorefrontExperience";
import { ProductTransition } from "./ProductTransition";
import { HowItWorksVideo } from "./HowItWorksVideo";
import { PolicyLinks } from "./PolicyLinks";
import { V4Hero } from "./V4Hero";
import { V4Icon } from "./V4Icon";
import { TemplateCover } from "./TemplateCover";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import {
  BAPTISM_CATALOGUE_HREF,
  BAPTISM_ID,
} from "@/templates/baptism/content";
import "./v4.css";
import "./v4-final.css";
import "./homepage.css";

const gallery = [
  { id: "mazha", caption: "A love story wrapped in Kerala’s monsoon." },
  { id: "noor", caption: "Arabic typography and luminous glass." },
  {
    id: "scribbled-with-love",
    caption: "Handwritten notes and a scrapbook of your story.",
  },
] as const;

const steps = [
  ["Find your invitation", "Discover a design that feels like you."],
  [
    "Make it yours",
    "Make it personal with your own names, details and memories.",
  ],
  [
    "Invite your people",
    "When your invitation is ready, share it with the people you love.",
  ],
] as const;

const artDirectory = "/images/storefront/v4/home/";

const questions = [
  [
    "What is a YUGMA digital invitation?",
    "It's an invitation guests can visit from their browser. Depending on the design, it can include your story, photographs, ceremony times and directions.",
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

function HomepageProcess({
  designs,
}: {
  designs: ReturnType<typeof getStorefrontCatalogue>;
}) {
  const mazha = designs.find((item) => item.templateId === "mazha");
  const cover = mazha && (
    <TemplateCover
      id={mazha.templateId}
      preview={mazha.preview}
      sizes="180px"
    />
  );
  return (
    <section
      className="yv4-scene hp-process"
      id="how-it-works"
      aria-labelledby="how-title"
      data-home-scene
      data-idle=""
    >
      <div className="yv4-wrap hp-process-grid">
        <div>
          <p className="yv4-eyebrow">How it works</p>
          <h2 id="how-title">
            From your story to <em>their screens.</em>
          </h2>
          <p>
            Try your details in supported demos. Private drafts and publishing
            depend on the design.
          </p>
        </div>
        <div className="hp-process-stages">
          <svg
            className="hp-connector"
            viewBox="0 0 720 160"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              pathLength="1"
              d="M 0 119 C 107 30 196 30 299 91 S 542 141 720 45"
            />
          </svg>
          <ol className="hp-process-steps">
            {steps.map(([name, copy], index) => (
              <li key={name}>
                <div
                  className="hp-illustration"
                  aria-hidden="true"
                  data-step={index}
                >
                  {index === 0 ? (
                    <div className="hp-mini-covers">
                      {designs
                        .filter((item) => item.templateId !== "mazha")
                        .map((item) => (
                          <div key={item.templateId}>
                            <TemplateCover
                              id={item.templateId}
                              preview={item.preview}
                              sizes="120px"
                            />
                          </div>
                        ))}
                      <span>{cover}</span>
                    </div>
                  ) : index === 1 ? (
                    <div className="hp-mini-studio">
                      <span className="hp-mini-bar">YUGMA Studio</span>
                      <span className="hp-mini-menu">
                        <b>Couple details</b>
                        <span>Invitation content</span>
                        <span>Celebrations</span>
                        <span>Venue details</span>
                      </span>
                      <div className="hp-mini-preview">
                        {cover}
                        <span className="hp-preview-names">
                          Ananya &amp; Ishaan
                        </span>
                      </div>
                      <div className="hp-mini-fields">
                        Couple details
                        <span>
                          Partner 1<b className="hp-personalised">Ananya</b>
                        </span>
                        <span>
                          Partner 2<b className="hp-personalised">Ishaan</b>
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="hp-mini-share">
                      <div className="hp-mini-phone">
                        {cover}
                        <span>Ananya &amp; Ishaan</span>
                      </div>
                      <span className="hp-link-chip">
                        <V4Icon name="share" size={15} /> Invitation link
                      </span>
                    </div>
                  )}
                </div>
                <h3>{name}</h3>
                <p>{copy}</p>
              </li>
            ))}
          </ol>
          <div className="hp-process-video">
            <HowItWorksVideo />
          </div>
        </div>
      </div>
    </section>
  );
}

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
          <p>For the stories worth celebrating.</p>
        </div>
        <div className="hp-footer-links">
          <nav aria-label="Discover">
            <p>Discover</p>
            <Link href="/templates">Templates</Link>
            <Link href={BAPTISM_CATALOGUE_HREF}>Baptism</Link>
            <a href="#how-it-works">How it works</a>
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
          <PolicyLinks />
        </div>
      </div>
    </footer>
  );
}

export function Storefront({ account }: { account?: AccountHeaderData }) {
  const items = getStorefrontCatalogue();
  const baptism = items.find((item) => item.templateId === BAPTISM_ID);
  const featured = gallery.flatMap(({ id, caption }) => {
    const item = items.find((design) => design.templateId === id);
    return item ? [{ item, caption }] : [];
  });
  const designs = ["mazha", "scribbled-with-love", "noor"].flatMap((id) => {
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
            <ul className="hp-collection" role="list">
              {featured.map(({ item, caption }) => (
                <li key={item.templateId}>
                  <Link
                    href={"/templates/" + item.templateId}
                    className="hp-tile"
                  >
                    <div className="hp-tile-art">
                      {item.templateId === "noor" ? (
                        <Image
                          src={artDirectory + "noor-collection-landscape.webp"}
                          alt=""
                          width={1200}
                          height={1024}
                          sizes="(max-width: 620px) 90vw, 30vw"
                        />
                      ) : (
                        <TemplateCover
                          id={item.templateId}
                          preview={item.preview}
                          sizes="(max-width: 620px) 90vw, 30vw"
                        />
                      )}
                    </div>
                    <div className="hp-tile-caption">
                      <div>
                        <h3>{item.name}</h3>
                        <p>{caption}</p>
                      </div>
                      <span>
                        <V4Icon name="external" size={17} />
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              className="yv4-button yv4-button--outline hp-collection-link"
              href="/templates"
            >
              Explore the collection <V4Icon name="arrow" size={16} />
            </Link>
          </div>
        </section>
        {baptism && (
          <section
            className="hp-baptism"
            id="baptism"
            aria-labelledby="baptism-heading"
          >
            <div className="yv4-wrap">
              <div>
                <h2 id="baptism-heading">Baptism</h2>
                <h3>{baptism.name}</h3>
                <p>{baptism.description}</p>
                <Link
                  className="yv4-button yv4-button--outline"
                  href={BAPTISM_CATALOGUE_HREF}
                >
                  Explore Baptism templates <V4Icon name="arrow" size={16} />
                </Link>
              </div>
              <Link
                className="hp-baptism-cover"
                href={`/templates/${baptism.templateId}`}
                aria-label={`Explore ${baptism.name}`}
              >
                <TemplateCover
                  id={baptism.templateId}
                  preview={baptism.preview}
                  sizes="(max-width: 680px) 85vw, 340px"
                />
              </Link>
            </div>
          </section>
        )}
        <HomepageProcess designs={featured.map(({ item }) => item)} />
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
