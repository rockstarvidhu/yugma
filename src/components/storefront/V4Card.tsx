import { TemplateCover } from "./TemplateCover";
import Link from "next/link";
import { V4Icon } from "./V4Icon";
import { formatListingPrice, type CatalogueItem } from "./v4-catalogue";
import { FavouriteButton } from "./FavouriteButton";

export function V4Card({
  item,
  variant = "catalogue",
  favourite,
}: {
  item: CatalogueItem;
  variant?: "catalogue" | "featured" | "related";
  favourite?: boolean;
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
          <TemplateCover
            id={item.templateId}
            preview={item.preview}
            sizes="(max-width:680px) 44vw, 180px"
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
        {favourite !== undefined && (
          <FavouriteButton
            templateId={item.templateId}
            name={item.name}
            saved={favourite}
          />
        )}
      </div>
      <div className="yv4-card-copy">
        <h3>
          <a href={href}>{item.name}</a>
        </h3>
        <p className="yv4-card-description">{item.description}</p>
        {item.amount !== undefined ? (
          <p className="yv4-price">{formatListingPrice(item.amount)}</p>
        ) : (
          <p className="yv4-card-status">Demo available</p>
        )}
        {variant !== "related" && (
          <div className="yv4-card-actions">
            <Link className="yv4-button" href={item.demoUrl} prefetch={false}>
              Live Demo <V4Icon name="external" size={15} />
            </Link>
            {editHref && (
              <Link
                className="yv4-button yv4-button--solid"
                href={editHref}
                prefetch={false}
              >
                {item.studio ? "Create This" : "Personalise"}{" "}
                <V4Icon name="external" size={15} />
              </Link>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
