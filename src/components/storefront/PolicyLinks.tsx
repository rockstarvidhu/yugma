import Link from "next/link";

export const policyLinks = [
  { href: "/policies/privacy", label: "Privacy" },
  { href: "/policies/terms", label: "Terms" },
  { href: "/policies/delivery-refunds", label: "Delivery and refunds" },
];

export function PolicyLinks() {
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
      </ul>
    </nav>
  );
}
