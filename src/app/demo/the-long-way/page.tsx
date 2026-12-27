import { requireStudioUser } from "@/lib/auth/server";
import { SampleEditor } from "../[slug]/personalise/SampleEditor";
import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { LongWay, longWayListing } from "@/templates/the-long-way/LongWay";

export const metadata = {
  title: longWayListing.name,
  description: longWayListing.description,
  robots: { index: false, follow: false },
};
export default async function LongWayDemo({
  searchParams,
}: PageProps<"/demo/the-long-way">) {
  const personalize = (await searchParams).personalize === "1";
  if (personalize) {
    await requireStudioUser("/create/" + longWayListing.templateId);
    return (
      <SampleEditor
        slug={longWayListing.templateId}
        title={longWayListing.name}
      />
    );
  }
  return (
    <>
      <DemoWatermark />
      <LongWay />
    </>
  );
}
