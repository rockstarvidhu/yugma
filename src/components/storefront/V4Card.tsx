import { FavouriteButton } from "@/components/storefront/FavouriteButton";
import { TemplateCover } from "./TemplateCover";
import Link from "next/link";
import { V4Icon } from "./V4Icon";
import {
  formatListingPrice,
  personaliseHref,
  type CatalogueItem,
} from "./v4-catalogue";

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
        <a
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
        </a>
        {variant === "catalogue" && (
          <Link
            className="yv4-card-play"
            href={item.demoUrl}
            prefetch={false}
            aria-label={`Live demo for ${item.name}`}
          >
            <V4Icon name="play" size={19} />
          </Link>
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
          <a href={href}>{item.name}</a>
        </h3>
        <p className="yv4-card-description">
          {variant === "catalogue" && item.templateId === "mazha"
            ? "A Kerala monsoon wedding invitation inspired by rain, lush backwaters and the beauty of togetherness."
            : variant === "catalogue" && item.templateId === "noor"
              ? "Luminous glass, Arabic typography and a celebration of togetherness."
              : variant === "catalogue" &&
                  item.templateId === "scribbled-with-love"
                ? "An illustrated opening, handwritten notes and a scrapbook of your story."
                : item.templateId === "mazha"
                  ? "Kerala backwaters, an illustrated monsoon and an open umbrella."
                  : item.description}
        </p>
        {item.amount !== undefined ? (
          <p className="yv4-price">
            <strong>{formatListingPrice(item.amount)}</strong>{" "}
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
          <Link className="yv4-button" href={item.demoUrl} prefetch={false}>
            {variant === "catalogue" && <V4Icon name="play" size={15} />}
            Live Demo
            {variant !== "catalogue" && <V4Icon name="external" size={15} />}
          </Link>
          {editHref && (
            <Link
              className="yv4-button yv4-button--solid"
              href={editHref}
              prefetch={false}
            >
              {variant === "featured" && item.studio
                ? "Create This"
                : "Personalise"}{" "}
              <V4Icon name="external" size={15} />
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
