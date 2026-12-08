import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";

export function StorefrontHeader({ current }: { current?: "Templates" }) {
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
          <Link href="/templates" aria-current={current ? "page" : undefined}>
            Templates
          </Link>
          <Link href="/sign-in" prefetch={false}>
            Sign In
          </Link>
        </nav>
      </div>
    </header>
  );
}
