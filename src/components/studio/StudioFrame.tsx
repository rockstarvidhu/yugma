import type { ReactNode } from "react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { Container } from "@/components/ui/Container";
import "@/components/storefront/v4.css";
import "@/components/storefront/v4-final.css";
import "./studio.css";
import "./editing.css";

export function StudioFrame({
  title,
  id,
  children,
  back,
  editor = false,
  accountMenu,
}: {
  title: string;
  id?: string;
  children: ReactNode;
  back?: ReactNode;
  editor?: boolean;
  accountMenu?: ReactNode;
}) {
  return (
    <main
      id={id}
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
          {editor ? <div className="studio-header-start">{back}</div> : back}
          {editor && <h1 className="studio-heading">{title}</h1>}
          {accountMenu}
        </header>
        {!editor && <h1 className="font-editorial studio-heading">{title}</h1>}
        {children}
      </Container>
    </main>
  );
}
