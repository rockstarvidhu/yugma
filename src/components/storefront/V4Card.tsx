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
  mazha: "Monsoon rain over Kerala’s backwaters.",
  "all-of-us": "Your photos in a moving wedding album.",
  "under-the-same-sky": "Your initials in a sky full of stars.",
  nayanakavya: "Two portraits, one shared glance.",
  "the-long-way": "A sunset drive along the Goan coast.",
  kalyani: "Velvet curtains open on a jasmine arch.",
  noor: "Arabic calligraphy in golden light.",
  "wedding-issue": "A magazine with you on the cover.",
  "scribbled-with-love": "A scrapbook of photos and love notes.",
  "vow-in-velvet": "A vintage photo booth prints your story.",
  "temple-vows": "Peacocks, jasmine and brass lamps.",
  "after-hours": "Black-tie portraits after dark.",
  "wedding-gazette": "Your love story makes the front page.",
  "the-terrace": "An ivory and olive wedding countdown.",
  "contact-sheet": "Your favourite moments on 35mm film.",
  baptism: "A baptism album with family portraits.",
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
