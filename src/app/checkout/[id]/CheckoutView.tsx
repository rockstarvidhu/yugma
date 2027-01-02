import { PaymentTotal } from "./PaymentTotal";
import { PaymentSteps, PaymentHeading, PaymentProvider } from "./PaymentStage";
import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { V4Icon } from "@/components/storefront/V4Icon";
import type { Draft } from "@/lib/drafts/contract";
import type { CheckoutState } from "@/lib/checkout/contract";
import type { StorefrontTemplate } from "@/templates/storefront-listing";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import { indiaDay, weddingIndex, retentionMessage } from "@/lib/wedding";
import "./checkout.css";

const shades: Record<string, string> = {
  "all-of-us": "#531523",
  mazha: "#294f41",
  noor: "#163f46",
  "scribbled-with-love": "#644637",
  "temple-vows": "#752d20",
  baptism: "#40596a",
};
function display(date: Date) {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function deadlines(day: string) {
  const start = new Date(day + "T00:00:00Z");
  const y = start.getUTCFullYear(),
    m = start.getUTCMonth(),
    d = start.getUTCDate();
  const last = new Date(Date.UTC(y, m + 4, 0)).getUTCDate();
  return {
    lock: display(new Date(Date.UTC(y, m, d + 4))),
    expiry: display(new Date(Date.UTC(y, m + 3, Math.min(d, last)))),
  };
}

export function CheckoutView({
  draft,
  template,
  email,
  state,
  total,
  eligiblePrice,
  original,
  live,
  policies,
  children,
  previewable,
}: {
  draft: Draft;
  template?: StorefrontTemplate;
  email?: string;
  state: CheckoutState;
  total: string;
  eligiblePrice?: number;
  original?: number;
  live: boolean;
  policies: ReactNode;
  children: ReactNode;
  previewable: boolean;
}) {
  const { data, id, templateKey: key } = draft;
  const baptism = key === "baptism";
  const names = baptism
    ? [data.babyName]
    : [data.couple?.partnerOne, data.couple?.partnerTwo].filter(Boolean);
  const title = names.join(" & ") || template?.name || "Invitation";
  const events = data.events ?? [];
  const start = events[baptism ? 0 : weddingIndex(key, data)]?.startsAt;
  const date = start ? new Date(start) : undefined;
  const day = date?.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: data.timeZone || "Asia/Kolkata",
  });
  const dates = date && !baptism ? deadlines(indiaDay(date)) : null;
  const asset = [
    data.coverImage,
    ...(data.gallery ?? []),
    ...Object.values(data.scribbled?.photos ?? {}),
    ...Object.values(data.entreNous?.photos ?? {}),
  ]
    .map((photo) => privatePhotoId(photo?.src))
    .find(Boolean);
  const src = asset ? draftMediaPath(id, asset) : template?.preview.src;
  const studio = "/studio/" + id;

  const active = ["pending", "ready", "failed"].includes(state);
  const features = template?.features.map(([label]) => label).slice(0, 3) ?? [];
  return (
    <PaymentProvider state={state} key={state}>
      <header>
        <BrandLogo
          href="/"
          tone="sand"
          label="Yugma home"
          className="yc-logo"
        />
        <PaymentSteps />
        <div className="yc-secure">
          <svg
            width="17"
            height="17"
            viewBox="0 0 24 24"
            stroke="currentColor"
            fill="none"
            strokeWidth="1.6"
            aria-hidden="true"
          >
            <rect x="5" y="10" width="14" height="11" rx="2" />
            <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" />
          </svg>
          {live ? "Secure checkout" : "Test checkout"}
        </div>
      </header>
      <div className="yc-wrap">
        <PaymentHeading />
        <div className="yc-grid">
          <section>
            <div
              className="yc-cover"
              style={{ backgroundColor: shades[key] ?? "#183b2c" }}
            >
              <div>
                <p>{baptism ? "Baptism" : "Wedding"} invitation</p>
                <h2>
                  {names.length === 2 ? (
                    <>
                      {names[0]} <em>&amp;</em>
                      <br />
                      {names[1]}
                    </>
                  ) : (
                    title
                  )}
                </h2>
                {day && <p>{day}</p>}
                {previewable && active && (
                  <Link prefetch={false} href={studio + "?preview=1"}>
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path d="M1 12Q12 -4 23 12Q12 28 1 12Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                    Preview invitation
                  </Link>
                )}
              </div>
              {src && (
                <Image
                  unoptimized={!!asset || template?.preview.unoptimized}
                  src={src}
                  alt=""
                  width={320}
                  height={480}
                  sizes="(max-width:760px) 33vw, 210px"
                />
              )}
            </div>
            <div className="yc-row yc-details">
              <h2>Invitation details</h2>
              <Link prefetch={false} href={studio}>
                <V4Icon name="edit" size={16} />
                Edit details
              </Link>
            </div>
            <dl>
              <div>
                <dt>
                  <V4Icon name="heart" size={17} />
                  {baptism ? "Child" : "Couple"}
                </dt>
                <dd>{title}</dd>
              </div>
              <div>
                <dt>
                  <V4Icon name="calendar" size={17} />
                  Ceremony
                </dt>
                <dd>
                  {day ?? "To be added"}
                  {events.length > 1 && " · " + events.length + " events"}
                </dd>
              </div>
              <div>
                <dt>
                  <V4Icon name="receipt" size={17} />
                  Receipt email
                </dt>
                <dd>{email || "Signed-in account"}</dd>
              </div>
            </dl>
          </section>
          <section className="yc-summary" aria-labelledby="yc-summary">
            <h2 id="yc-summary">Order summary</h2>
            <div className="yc-row yc-product">
              {template && (
                <Image
                  src={template.preview.src}
                  unoptimized={template.preview.unoptimized}
                  width={50}
                  height={66}
                  alt=""
                />
              )}
              <div>
                <strong>{template?.name ?? "Existing invitation"}</strong>
                <p>Digital {baptism ? "baptism" : "wedding"} invitation</p>
              </div>
              <b>
                {original
                  ? new Intl.NumberFormat("en-IN", {
                      style: "currency",
                      currency: "INR",
                      minimumFractionDigits: original % 100 ? 2 : 0,
                    }).format(original / 100)
                  : total}
              </b>
            </div>
            {features.length > 0 && (
              <ul>
                {features.map((label) => (
                  <li key={label}>
                    <V4Icon name="check" size={16} />
                    {label}
                  </li>
                ))}
              </ul>
            )}
            <PaymentTotal
              key={id + ":" + total + ":" + state}
              draftId={id}
              eligiblePrice={eligiblePrice}
              original={original}
              total={total}
              live={live}
            >
              {children}
            </PaymentTotal>
            {live && (
              <>
                <p className="yc-provider">
                  Payments powered by <b>Razorpay</b> · Receipt emailed after
                  verification
                </p>
                <div className="yc-terms">
                  {dates ? (
                    <>
                      <div className="yc-row">
                        Editing closes<b>{dates.lock} · 12 am IST</b>
                      </div>
                      <div className="yc-row">
                        Link expires, invitation, photos &amp; RSVPs deleted
                        <b>{dates.expiry} · 12 am IST</b>
                      </div>
                    </>
                  ) : (
                    <p>
                      {baptism
                        ? "Your guest link remains open through the day three months after the ceremony."
                        : retentionMessage}
                    </p>
                  )}
                  <p>Purchases are final for a change of mind.</p>
                </div>
              </>
            )}
            {policies}
          </section>
        </div>
      </div>
    </PaymentProvider>
  );
}
