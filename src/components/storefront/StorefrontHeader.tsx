import { BrandLogo } from "@/components/brand/BrandLogo";
export function StorefrontHeader({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="home-header">
      <BrandLogo
        href="/"
        label="YUGMA home"
        variant="emblem"
        tone="sand"
        className="home-header-brandmark"
      />
      <nav className="home-desktop-nav" aria-label="Main navigation">
        <a href="#templates">Templates</a>
        <a href={signedIn ? "/studio" : "/sign-in"}>
          {signedIn ? "Studio" : "Sign in"}
        </a>
      </nav>
    </header>
  );
}
