import { notFound } from "next/navigation";
import { templateRegistry } from "@/templates/registry";
import { SampleEditor } from "./SampleEditor";

export const metadata = {
  title: "Personalise your invitation",
  robots: { index: false, follow: false },
};
export default async function PersonalisePage({
  params,
}: PageProps<"/demo/[slug]/personalise">) {
  const { slug } = await params;
  const listing = templateRegistry.get(slug)?.listing;
  if (
    !listing ||
    listing.personalizeUrl !== `/demo/${slug}/personalise#preview-editor`
  )
    notFound();
  return <SampleEditor key={slug} slug={slug} title={listing.name} />;
}
