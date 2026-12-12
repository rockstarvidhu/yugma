import type { ReactNode } from "react";
import Link from "next/link";
import { signOut } from "@/app/studio/actions";
import { StorefrontHeader } from "@/components/storefront/StorefrontHeader";
import { V4Icon } from "@/components/storefront/V4Icon";
import { accountLinks } from "@/lib/account/paths";
import { readAccountHeader } from "@/lib/account/store";
import "@/components/storefront/v4.css";
import "@/components/storefront/v4-final.css";

export async function AccountShell({
  title,
  description,
  current,
  action,
  children,
}: {
  title: string;
  description?: string;
  current: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  const account = await readAccountHeader();
  return (
    <div className="yugma-v4 ux-functional ux-account">
      <a href="#account-main" className="yv4-skip">
        Skip to content
      </a>
      <StorefrontHeader account={account} />
      <div className="ux-account-grid">
        <nav className="ux-account-sidebar" aria-label="Account workspace">
          {accountLinks.map(({ href, label, icon }) => (
            <Link
              key={href}
              href={href}
              aria-current={href === current ? "page" : undefined}
              prefetch={false}
            >
              <V4Icon name={icon} size={18} />
              {label}
            </Link>
          ))}
          <form action={signOut}>
            <button type="submit">
              <V4Icon name="exit" size={18} />
              Sign out
            </button>
          </form>
        </nav>
        <main id="account-main" className="ux-account-main">
          <header className="ux-page-heading">
            <div>
              <h1>{title}</h1>
              {description && <p>{description}</p>}
            </div>
            {action}
          </header>
          {children}
        </main>
      </div>
    </div>
  );
}
