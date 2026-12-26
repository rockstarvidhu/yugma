import { FavouriteButton } from "@/components/storefront/FavouriteButton";
import { TemplateCover } from "./TemplateCover";
import { BrowseLink } from "@/components/storefront/BrowseLink";
import { V4Icon } from "./V4Icon";
import {
  formatListingPrice,
  personaliseHref,
  type CatalogueItem,
} from "./v4-catalogue";

// Keep the longer listing copy for product details and other card variants.
const catalogueDescriptions: Readonly<Partial<Record<string, string>>> = {
  mazha: "A love story wrapped in Kerala’s monsoon and misty backwaters.",
  "all-of-us": "A moving wedding album filled with photographs and memories.",
  "under-the-same-sky": "Your initials written in stars above a moonlit lake.",
  nayanakavya:
    "Your story begins with two portraits, eyes meeting across the page.",
  "the-long-way": "A red convertible and a sunset drive along the Goan coast.",
  kalyani: "Velvet curtains part to reveal jasmine and a painted arch.",
  noor: "Arabic lettering glows against a backdrop of gold and glass.",
  "wedding-issue": "A wedding magazine with the two of you on the cover.",
  "scribbled-with-love":
    "A scrapbook of handwritten notes, sketches and photographs.",
  "vow-in-velvet":
    "A brass photobooth prints a strip of your favourite moments.",
  "temple-vows": "Peacocks, jasmine and brass lamps frame your wedding vows.",
  "after-hours": "A black-tie wedding in photos, from first look to last song.",
  "wedding-gazette":
    "Your love story makes the front page of a wedding newspaper.",
  "the-terrace": "An ivory and olive save-the-date with music and a countdown.",
  "contact-sheet":
    "Swipe through a roll of 35mm film to find your initials in photos.",
  baptism: "A baptism keepsake with turning pages and family portraits.",
};

export function V4Card({
  item,
  variant = "catalogue",
  saved,
  returnTo = "/templates",
  canSave = true,
  signedIn = false,
}: {
  item: CatalogueItem;
  variant?: "catalogue" | "featured" | "related" | "wishlist";
  saved?: boolean;
  returnTo?: string;
  canSave?: boolean;
  signedIn?: boolean;
}) {
  const href = "/templates/" + item.templateId;
  const editHref = personaliseHref(item, signedIn);
  return (
    <article
      className={`yv4-card ux-card yv4-card--${variant}`}
      data-availability={item.availability}
    >
      <div className="yv4-card-media">
        <BrowseLink
          className="yv4-card-cover"
          href={href}
          aria-label={`Explore ${item.name}`}
          style={
            variant === "catalogue"
              ? { viewTransitionName: "invitation-" + item.templateId }
              : undefined
          }
        >
          <TemplateCover
            id={item.templateId}
            preview={item.preview}
            useListingArt={variant !== "featured"}
            sizes="(max-width:680px) 44vw, (max-width:1200px) 28vw, 340px"
          />
        </BrowseLink>
        {variant === "catalogue" && (
          <BrowseLink
            className="yv4-card-play"
            href={item.demoUrl}

            aria-label={`Live demo for ${item.name}`}
          >
            <V4Icon name="play" size={19} />
          </BrowseLink>
        )}
        {canSave && (
          <FavouriteButton
            templateKey={item.templateId}
            name={item.name}
            saved={saved}
            returnTo={returnTo}
          />
        )}
      </div>
      <div className="yv4-card-copy">
        <h3>
          <BrowseLink href={href}>{item.name}</BrowseLink>
        </h3>
        <p className="yv4-card-description">
          {variant === "catalogue"
            ? (catalogueDescriptions[item.templateId] ?? item.description)
            : item.templateId === "mazha"
              ? "Kerala backwaters, an illustrated monsoon and an open umbrella."
              : item.description}
        </p>
        {item.amount !== undefined ? (
          <p className="yv4-price">
            <strong>{formatListingPrice(item.amount)}</strong>{" "}
            {variant === "catalogue" && item.comparison && (
              <span className="price-comparison">
                <span className="sr-only">Compared with </span>
                <s>{formatListingPrice(item.comparison.reference)}</s>
                <span className="price-saving">
                  {item.comparison.percent}% OFF
                </span>
              </span>
            )}
            {item.testPrice && (
              <>
                {" "}
                <small>in Test Mode</small>
              </>
            )}
          </p>
        ) : (
          <p className="yv4-card-status">Demo available</p>
        )}
        <div className="yv4-card-actions">
          <BrowseLink className="yv4-button" href={item.demoUrl}>
            {variant === "catalogue" && <V4Icon name="play" size={15} />}
            Live Demo
            {variant !== "catalogue" && <V4Icon name="external" size={15} />}
          </BrowseLink>
          {editHref && (
            <BrowseLink
              className="yv4-button yv4-button--solid"
              href={editHref}
            >
              {variant === "featured" && item.studio
                ? "Create This"
                : "Personalise"}{" "}
              <V4Icon name="external" size={15} />
            </BrowseLink>
          )}
        </div>
      </div>
    </article>
  );
}
