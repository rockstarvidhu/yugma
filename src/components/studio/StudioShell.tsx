import type { ReactNode } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { AccountMenu } from "@/components/account/AccountMenu";
import type { AccountHeaderData } from "@/lib/account/model";
import { Container } from "@/components/ui/Container";
import "@/components/storefront/v4.css";
import "@/components/storefront/v4-final.css";
import "./studio.css";

export function StudioShell({
  title,
  children,
  back,
  editor = false,
  account,
}: {
  title: string;
  children: ReactNode;
  back?: ReactNode;
  editor?: boolean;
  account?: AccountHeaderData;
}) {
  return (
    <main
      className={`yugma-brand yugma-v4 ux-functional studio-shell ${editor ? "ux-visual-studio" : ""}`}
    >
      <Container className="studio-container">
        <header className="studio-header">
          <BrandLogo
            tone="sand"
            href="/"
            label="YUGMA home"
            className="studio-brand"
          />
          {back}
          {editor && <h1 className="studio-heading">{title}</h1>}
          {account && <AccountMenu account={account} />}
        </header>
        {!editor && <h1 className="font-editorial studio-heading">{title}</h1>}
        {children}
      </Container>
    </main>
  );
}

export function StudioUnavailable({ children }: { children: ReactNode }) {
  return (
    <StudioShell title="Private Studio">
      <p role="alert">{children}</p>
      <Link className="studio-link" href="/studio" prefetch={false}>
        Back to Studio
      </Link>
    </StudioShell>
  );
}
