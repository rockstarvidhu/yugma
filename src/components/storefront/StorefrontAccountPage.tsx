import type { ReactNode } from "react";
import { StorefrontHeader } from "./StorefrontHeader";
import { V4Footer } from "./V4Footer";
import "./v4.css";
import "./v4-final.css";

export function StorefrontAccountPage({
  title,
  current,
  children,
}: {
  title: string;
  current?: "Favourites" | "Cart";
  children: ReactNode;
}) {
  return (
    <div className="yugma-v4">
      <a href="#main" className="yv4-skip">
        Skip to content
      </a>
      <StorefrontHeader current={current} signedIn />
      <main id="main" className="yv4-wrap yv4-section yv4-account-page">
        <div className="yv4-section-heading">
          <h1>{title}</h1>
        </div>
        {children}
      </main>
      <V4Footer />
    </div>
  );
}
