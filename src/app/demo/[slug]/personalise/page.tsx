import { requireStudioUser } from "@/lib/auth/server";
import { notFound } from "next/navigation";
import { catalogueRegistry } from "@/templates/catalogue";
import { SampleEditor } from "./SampleEditor";

export const metadata = {
  title: "Personalise your invitation",
  description:
    "Try your own names, wedding details and photographs in the invitation editor.",
  robots: { index: false, follow: false },
};
export default async function PersonalisePage({
  params,
}: PageProps<"/demo/[slug]/personalise">) {
  const { slug } = await params;
  const listing = catalogueRegistry.get(slug)?.listing;
  if (
    !listing ||
    listing.personalizeUrl !== `/demo/${slug}/personalise#preview-editor`
  )
    notFound();
  await requireStudioUser("/create/" + slug);
  return <SampleEditor key={slug} slug={slug} title={listing.name} />;
}
