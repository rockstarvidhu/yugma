import type { ReactNode } from "react";
import { TemplateCover } from "@/components/storefront/TemplateCover";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { catalogueRegistry } from "@/templates/catalogue";
import type { Draft } from "@/lib/drafts/contract";

const stamp = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "UTC",
});

export function InvitationSummary({
  draft,
  title,
  templateKey,
  status,
  actions,
  children,
}: {
  draft?: Draft | null;
  title?: string;
  templateKey?: string;
  status: string;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const key = draft?.templateKey ?? templateKey;
  const design = key ? catalogueRegistry.get(key)?.listing : undefined;
  const names =
    draft &&
    [draft.data.couple?.partnerOne, draft.data.couple?.partnerTwo]
      .filter(Boolean)
      .join(" & ");
  const name =
    design?.name ??
    (key === "afterglow"
      ? "Afterglow"
      : key === "heirloom"
        ? "Heirloom"
        : "Invitation");
  return (
    <article
      data-live={status === "Published"}
      className="ux-panel ux-invitation-summary"
    >
      <div className="ux-summary-art">
        {design ? (
          <TemplateCover
            id={design.templateId}
            preview={design.preview}
            sizes="112px"
          />
        ) : (
          <BrandLogo tone="sand" variant="emblem" decorative />
        )}
      </div>
      <div className="ux-summary-info">
        <span className="ux-status-badge">{status}</span>
        <h2>{names || title || "Untitled invitation"}</h2>
        <p>
          {name}
          {draft && (
            <>
              {" "}
              ·{" "}
              <time dateTime={draft.updatedAt}>
                Updated {stamp.format(new Date(draft.updatedAt))} UTC
              </time>
            </>
          )}
        </p>
        {children}
        {actions && <div className="ux-row-actions">{actions}</div>}
      </div>
    </article>
  );
}
