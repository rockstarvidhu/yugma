import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { V4Icon } from "./V4Icon";

const links = [
  ["Templates", "/templates"],
  ["Studio", "/studio"],
  ["Pricing", "/templates#catalogue-results"],
  ["About", "/#about"],
  ["Help", "/support"],
] as const;

export function StorefrontHeader({
  signedIn = false,
  current,
}: {
  signedIn?: boolean;
  current?: "Templates" | "Studio";
}) {
  const navigation = links.map(([label, href]) => (
    <Link
      key={label}
      href={href}
      aria-current={current === label ? "page" : undefined}
      prefetch={false}
    >
      {label}
    </Link>
  ));
  return (
    <header className="yv4-header">
      <div className="yv4-wrap yv4-header-inner">
        <BrandLogo
          href="/"
          label="YUGMA home"
          tone="sand"
          className="yv4-brand"
        />
        <nav className="yv4-desktop-nav" aria-label="Main navigation">
          <div>{navigation}</div>
          <div>
            <Link
              className="yv4-nav-search"
              href="/templates#template-search"
              aria-label="Search templates"
            >
              <V4Icon name="search" size={19} />
            </Link>
            <Link href={signedIn ? "/studio" : "/sign-in"} prefetch={false}>
              {signedIn ? "Your invitations" : "Sign in"}
            </Link>
            <Link className="yv4-button yv4-button--ivory" href="/templates">
              Get Started <V4Icon name="external" size={15} />
            </Link>
          </div>
        </nav>
        <details className="yv4-mobile-nav">
          <summary aria-label="Menu">
            <V4Icon name="menu" size={27} />
          </summary>
          <nav aria-label="Mobile navigation">
            {navigation}
            <Link href={signedIn ? "/studio" : "/sign-in"} prefetch={false}>
              {signedIn ? "Your invitations" : "Sign in"}
            </Link>
            <Link href="/templates" className="yv4-button yv4-button--ivory">
              Get Started <V4Icon name="external" size={15} />
            </Link>
          </nav>
        </details>
      </div>
    </header>
  );
}
