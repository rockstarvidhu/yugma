import { AccountMenu } from "@/components/account/AccountMenu";
import type { AccountHeaderData } from "@/lib/account/model";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { BAPTISM_CATALOGUE_HREF } from "@/templates/baptism/content";

export function StorefrontHeader({
  current,
  account,
  returnTo = "/",
}: {
  current?: "Templates" | "Baptism";
  account?: AccountHeaderData;
  returnTo?: string;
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
          <Link
            href={BAPTISM_CATALOGUE_HREF}
            aria-current={current === "Baptism" ? "page" : undefined}
          >
            Baptism
          </Link>
          {account ? (
            <AccountMenu account={account} />
          ) : (
            <Link
              href={`/sign-in?next=${encodeURIComponent(returnTo)}`}
              prefetch={false}
            >
              Sign In
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
