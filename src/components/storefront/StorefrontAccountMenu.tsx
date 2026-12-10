"use client";

import Link from "next/link";
import { useRef } from "react";
import { signOut } from "@/app/studio/actions";
import { V4Icon } from "./V4Icon";

export function StorefrontAccountMenu() {
  const menu = useRef<HTMLDetailsElement>(null);

  function close() {
    if (menu.current) menu.current.open = false;
  }

  return (
    <details
      ref={menu}
      className="yv4-account-menu"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && event.currentTarget.open) {
          event.preventDefault();
          close();
          event.currentTarget.querySelector("summary")?.focus();
        }
      }}
    >
      <summary className="yv4-header-icon" aria-label="Account">
        <V4Icon name="account" />
      </summary>
      <div className="yv4-account-links">
        <Link href="/account" onClick={close}>
          Settings
        </Link>
        <Link href="/studio" onClick={close}>
          My Studio
        </Link>
        <Link href="/support" onClick={close}>
          Help and support
        </Link>
        <form action={signOut}>
          <button type="submit">Sign out</button>
        </form>
      </div>
    </details>
  );
}
