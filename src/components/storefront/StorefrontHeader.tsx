import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { StorefrontAccountMenu } from "./StorefrontAccountMenu";
import { V4Icon } from "./V4Icon";

export function StorefrontHeader({
  current,
  signedIn = false,
}: {
  current?: "Templates" | "Favourites" | "Cart";
  signedIn?: boolean;
}) {
  return (
    <header className="yv4-header">
      <div className="yv4-wrap yv4-header-inner">
        <Link className="yv4-brand-lockup" href="/" aria-label="YUGMA home">
          <BrandLogo
            decorative
            tone="sand"
            className="yv4-brand-symbol"
            variant="emblem"
          />
          <BrandLogo decorative tone="sand" className="yv4-brand" />
        </Link>
        <nav className="yv4-header-nav" aria-label="Main navigation">
          <Link
            href="/templates"
            aria-current={current === "Templates" ? "page" : undefined}
          >
            Templates
          </Link>
          {signedIn ? (
            <div className="yv4-account-controls">
              <Link
                href="/favourites"
                className="yv4-header-icon"
                aria-label="Favourites"
                aria-current={current === "Favourites" ? "page" : undefined}
                prefetch={false}
              >
                <V4Icon name="heart" />
              </Link>
              <Link
                href="/cart"
                className="yv4-header-icon"
                aria-label="Cart"
                aria-current={current === "Cart" ? "page" : undefined}
                prefetch={false}
              >
                <V4Icon name="bag" />
              </Link>
              <StorefrontAccountMenu />
            </div>
          ) : (
            <Link href="/sign-in" prefetch={false}>
              Sign In
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
