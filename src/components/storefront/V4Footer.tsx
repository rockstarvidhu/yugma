import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { PolicyLinks } from "./PolicyLinks";

export function V4Footer({
  publicPath = "/templates",
  supportEmail,
  tagline = "Digital wedding invitations for the story only you can tell.",
}: {
  publicPath?: string;
  supportEmail?: string;
  tagline?: string;
}) {
  return (
    <footer id="contact" className="yv4-footer">
      <div className="yv4-wrap">
        <div className="yv4-footer-main">
          <div>
            <BrandLogo
              tone="sand"
              href="/"
              label="YUGMA home"
              className="yv4-brand"
            />
            <p>{tagline}</p>
          </div>
          <nav aria-label="Explore YUGMA">
            <Link href="/templates">Templates</Link>
            <Link href="/studio">Studio</Link>
            <Link href="/#how-it-works">How it works</Link>
          </nav>
          <nav aria-label="Contact YUGMA">
            <Link href="/support">Help and contact</Link>
            {supportEmail &&
              /^[^\s@?&#]+@[^\s@?&#]+\.[^\s@?&#]+$/.test(supportEmail) && (
                <a href={`mailto:${supportEmail}`}>{supportEmail}</a>
              )}
          </nav>
        </div>
        <div className="yv4-footer-bottom">
          <span>YUGMA</span>
          <PolicyLinks publicPath={publicPath} />
        </div>
      </div>
    </footer>
  );
}
