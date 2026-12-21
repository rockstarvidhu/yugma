"use client";

import Link, { useLinkStatus } from "next/link";
import { useState, type ComponentProps } from "react";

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
  onMouseEnter,
  onFocus,
  onTouchStart,
  ...props
}: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  const [intent, setIntent] = useState(false);
  return (
    <Link
      {...props}
      href={href}
      prefetch={!href.startsWith("/create/") && (prefetch ?? intent)}
      onMouseEnter={(e) => {
        setIntent(true);
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        setIntent(true);
        onFocus?.(e);
      }}
      onTouchStart={(e) => {
        setIntent(true);
        onTouchStart?.(e);
      }}
    >
      {children}
      <Pending />
    </Link>
  );
}
