import { isStorefrontTemplate } from "@/lib/storefront-catalogue";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { notFound } from "next/navigation";
import { StudioUnavailable } from "@/components/studio/StudioShell";
import { getServerAuth, requireStudioUser } from "@/lib/auth/server";
import { canCreatePrivateDraft } from "@/lib/auth/service";
import { findLatestOwnedDraft } from "@/lib/drafts/store";
import { studioTemplateVisible } from "@/lib/mazha-preview";
import { catalogueRegistry } from "@/templates/catalogue";
import { CreateInvitation } from "./CreateInvitation";

export const metadata: Metadata = {
  title: "Create an invitation",
  description:
    "Start a private wedding invitation with your chosen YUGMA design.",
  robots: { index: false, follow: false },
};

export default async function CreatePage({
  params,
  searchParams,
}: PageProps<"/create/[template]">) {
  const { template } = await params;
  const design = catalogueRegistry.get(template);
  if (
    !isStorefrontTemplate(template) ||
    !design ||
    !studioTemplateVisible(design)
  )
    notFound();
  const user = await requireStudioUser(`/create/${template}`);
  const client = await getServerAuth();
  if (!client || !canCreatePrivateDraft())
    return (
      <StudioUnavailable>
        Draft creation is currently unavailable. Please try again later.
      </StudioUnavailable>
    );
  const { data, error } = await client
    .from("templates")
    .select("id,draft_eligible")
    .eq("registry_key", template)
    .maybeSingle();
  if (error)
    return (
      <StudioUnavailable>
        We couldn’t check template availability. Please try again.
      </StudioUnavailable>
    );
  if (data?.draft_eligible !== true)
    return (
      <StudioUnavailable>
        This design is currently unavailable for private drafts.
      </StudioUnavailable>
    );
  const recent = await findLatestOwnedDraft(
    { client, ownerId: user.id },
    data.id,
  );
  if (recent && (await searchParams).new !== "1") redirect("/studio/" + recent);
  const name = design.draftOnlyName ?? design.listing?.name ?? "an invitation";

  const { openError } = await searchParams;
  return (
    <CreateInvitation
      key={template}
      templateKey={template}
      name={name}
      initialError={
        openError === undefined ? undefined : openError === "422" ? 422 : 0
      }
    />
  );
}
