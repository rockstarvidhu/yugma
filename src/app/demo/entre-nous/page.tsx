import { redirect } from "next/navigation";
import { entreNousListing } from "@/templates/entre-nous/content";

export default async function EntreNousRedirect({
  searchParams,
}: PageProps<"/demo/entre-nous">) {
  redirect(
    (await searchParams).personalize === "1"
      ? entreNousListing.personalizeUrl
      : entreNousListing.demoUrl,
  );
}
