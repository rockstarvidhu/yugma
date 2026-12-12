import type { ReactNode } from "react";
import Link from "next/link";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { getStorefrontCatalogue } from "@/lib/storefront-catalogue";
import { TemplateCover } from "@/components/storefront/TemplateCover";
import "@/components/storefront/v4.css";
import "@/components/storefront/v4-final.css";

export function AuthFrame({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  const covers = getStorefrontCatalogue().filter(({ templateId }) =>
    ["mazha", "noor", "scribbled-with-love"].includes(templateId),
  );
  return (
    <main className="yugma-v4 ux-functional ux-auth">
      <aside className="ux-auth-art" aria-hidden="true">
        <BrandLogo tone="sand" variant="emblem" decorative />
        <BrandLogo tone="sand" decorative />
        <p>
          Cinematic wedding invitations,
          <br /> thoughtfully crafted for your story.
        </p>
        <div className="ux-auth-covers">
          {covers.map(({ templateId, preview }) => (
            <div key={templateId}>
              <TemplateCover id={templateId} preview={preview} sizes="180px" />
            </div>
          ))}
        </div>
      </aside>
      <div className="ux-auth-body">
        <Link className="ux-auth-home" href="/" aria-label="YUGMA home">
          <BrandLogo decorative />
        </Link>
        <h1>{title}</h1>
        <p>{intro}</p>
        {children}
      </div>
    </main>
  );
}
