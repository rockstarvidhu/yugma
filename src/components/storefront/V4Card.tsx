import Image from "next/image";
import Link from "next/link";
import { V4Icon } from "./V4Icon";
import { formatListingPrice, type CatalogueItem } from "./v4-catalogue";

export function V4Card({
  item,
  variant = "catalogue",
}: {
  item: CatalogueItem;
  variant?: "catalogue" | "featured" | "related";
}) {
  const href = "/templates/" + item.templateId;
  const editHref = item.studio
    ? "/create/" + item.templateId
    : item.personalizeUrl;
  return (
    <article
      className={`yv4-card yv4-card--${variant}`}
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
          <Image
            {...item.preview}
            alt={item.preview.alt}
            sizes={
              variant === "featured"
                ? "(max-width: 680px) 44vw, (max-width: 1024px) 30vw, 420px"
                : "(max-width: 680px) 42vw, 230px"
            }
          />
        </a>
        <Link
          href={item.demoUrl}
          prefetch={false}
          className="yv4-card-play"
          aria-label={`Play ${item.name} demo`}
        >
          <V4Icon name="play" size={16} />
        </Link>
      </div>
      <div className="yv4-card-copy">
        <h3>
          <a href={href}>{item.name}</a>
        </h3>
        <p className="yv4-card-description">
          {variant === "featured"
            ? item.paletteLabel
            : item.style || item.paletteLabel}
        </p>
        {item.amount !== undefined ? (
          <p className="yv4-price">
            <strong>{formatListingPrice(item.amount)} one-time</strong>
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
        {variant !== "related" && (
          <div className="yv4-card-actions">
            <Link className="yv4-button" href={item.demoUrl} prefetch={false}>
              {item.demoLabel ?? "Try Demo"}{" "}
              <V4Icon name="external" size={15} />
            </Link>
            {editHref && (
              <Link
                className="yv4-button yv4-button--solid"
                href={editHref}
                prefetch={false}
              >
                Edit Invitation <V4Icon name="external" size={15} />
              </Link>
            )}
          </div>
        )}
        {variant === "catalogue" && item.heirloomSampleUrl && (
          <Link className="yv4-text-link" href={item.heirloomSampleUrl}>
            Heirloom sample
          </Link>
        )}
      </div>
    </article>
  );
}
