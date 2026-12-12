import type { ReactNode } from "react";
import Link from "next/link";
import { AccountMenu } from "@/components/account/AccountMenu";
import type { AccountHeaderData } from "@/lib/account/model";

import { StudioFrame } from "./StudioFrame";

export function StudioShell({
  account,
  ...frame
}: {
  title: string;
  children: ReactNode;
  back?: ReactNode;
  editor?: boolean;
  account?: AccountHeaderData;
}) {
  return (
    <StudioFrame
      {...frame}
      accountMenu={account && <AccountMenu account={account} />}
    />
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
