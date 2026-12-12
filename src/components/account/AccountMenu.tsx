"use client";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { signOut } from "@/app/studio/actions";
import { V4Icon } from "@/components/storefront/V4Icon";
import type { AccountHeaderData } from "@/lib/account/model";
import { accountLinks } from "@/lib/account/paths";

export function AccountMenu({ account }: { account: AccountHeaderData }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target))
        setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);
  return (
    <div
      className="ux-account-nav"
      ref={root}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <Link
        aria-label={`Wishlist (${account.wishlist.length} saved)`}
        href="/favourites"
        prefetch={false}
      >
        <V4Icon name="heart" size={19} />
      </Link>
      <Link
        aria-label={
          account.cartCount === undefined
            ? "My cart"
            : `My cart (${account.cartCount})`
        }
        href="/cart"
        prefetch={false}
      >
        <V4Icon name="bag" size={19} />
        {Boolean(account.cartCount) && (
          <span className="ux-count" aria-hidden="true">
            {account.cartCount}
          </span>
        )}
      </Link>
      <button
        type="button"
        className="ux-avatar"
        aria-label="Account menu"
        aria-expanded={open}
        aria-controls={id}
        ref={trigger}
        onClick={() => setOpen((value) => !value)}
      >
        {account.initials}
      </button>
      <div className="ux-account-popover" id={id} hidden={!open}>
        <div className="ux-account-identity">
          <span className="ux-avatar" aria-hidden="true">
            {account.initials}
          </span>
          <div>
            <strong>{account.name}</strong>
            {account.email && <small>{account.email}</small>}
          </div>
        </div>
        {accountLinks.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            prefetch={false}
            onClick={() => setOpen(false)}
          >
            <V4Icon name={item.icon} size={17} />
            {item.label}
          </Link>
        ))}
        <form action={signOut}>
          <button type="submit">
            <V4Icon name="exit" size={17} /> Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
