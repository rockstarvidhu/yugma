import { AnalyticsChoice } from "./AnalyticsChoice";
import Link from "next/link";

export const policyLinks = [
  { href: "/policies/privacy", label: "Privacy" },
  { href: "/policies/terms", label: "Terms" },
  { href: "/policies/delivery-refunds", label: "Delivery and refunds" },
];

export function PolicyLinks({ publicPath }: { publicPath?: string }) {
  return (
    <nav aria-label="Support and policies">
      <ul className="flex flex-wrap gap-x-5 text-sm">
        <li>
          <Link className="underline underline-offset-4" href="/support">
            Support
          </Link>
        </li>
        {policyLinks.map(({ href, label }) => (
          <li key={href}>
            <Link className="underline underline-offset-4" href={href}>
              {label}
            </Link>
          </li>
        ))}
        {publicPath &&
          process.env.VERCEL_ENV === "production" &&
          process.env.SITE_URL === "https://www.yugma.co.in" && (
            <li>
              <AnalyticsChoice path={publicPath} />
            </li>
          )}
      </ul>
    </nav>
  );
}
