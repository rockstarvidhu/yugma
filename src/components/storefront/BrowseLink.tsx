"use client";

import Link, { useLinkStatus } from "next/link";
import { useRef, useState, useEffect, type ComponentProps } from "react";

function Pending() {
  const { pending } = useLinkStatus();
  return pending ? (
    <span className="yv4-pending sr-only" role="status">
      Loading…
    </span>
  ) : null;
}

// Warm on intent, without fetching an entire grid of demos or private draft routes.
export function BrowseLink({
  href,
  children,
  prefetch,
  onNavigate,
  onMouseEnter,
  onFocus,
  onTouchStart,
  ...props
}: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const [intent, setIntent] = useState(false);
  const opening = useRef(false);
  const warmed = useRef(false);
  const createsDraft = href.startsWith("/create/");
  function warm() {
    if (createsDraft) {
      // Fetch only the action module. Never invoke it before the actual click.
      if (warmed.current) return;
      warmed.current = true;
      void import("@/app/create/open").catch(() => {
        warmed.current = false;
      });
    } else if (prefetch == null && !intent) setIntent(true);
  }
  useEffect(() => {
    if (!href.startsWith("/create/")) return;
    const reset = () => {
      opening.current = false;
    };
    window.addEventListener("pageshow", reset);
    return () => {
      opening.current = false;
      window.removeEventListener("pageshow", reset);
    };
  }, [href]);
  return (
    <Link
      {...props}
      href={href}
      onNavigate={(event) => {
        const match = /^\/create\/([a-z0-9-]+)(\?new=1)?$/.exec(href);
        if (!match || onNavigate) {
          onNavigate?.(event);
          return;
        }
        event.preventDefault();
        if (opening.current) return;
        opening.current = true;
        const from = window.location.href;
        void import("@/app/create/open")
          .then(({ openInvitation }) =>
            openInvitation(match[1], Boolean(match[2])),
          )
          .catch(() => ({ status: 0 }))
          .then((result) => {
            if (!opening.current || window.location.href !== from) {
              opening.current = false;
              return;
            }
            if ("id" in result) window.location.assign("/studio/" + result.id);
            else if (result.status === 401)
              window.location.assign(
                "/sign-in?next=" + encodeURIComponent("/create/" + match[1]),
              );
            else
              window.location.assign(
                "/create/" +
                  match[1] +
                  "?openError=" +
                  result.status +
                  (match[2] ? "&new=1" : ""),
              );
          });
      }}
      prefetch={!createsDraft && (prefetch ?? intent)}
      onMouseEnter={(e) => {
        warm();
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        warm();
        onFocus?.(e);
      }}
      onTouchStart={(e) => {
        warm();
        onTouchStart?.(e);
      }}
    >
      {children}
      <Pending />
    </Link>
  );
}
