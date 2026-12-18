import { LongWay, longWayListing } from "@/templates/the-long-way/LongWay";

export const metadata = {
  title: longWayListing.name,
  description: longWayListing.description,
  robots: { index: false, follow: false },
};
export default async function LongWayDemo({
  searchParams,
}: PageProps<"/demo/the-long-way">) {
  return <LongWay personalize={(await searchParams).personalize === "1"} />;
}
