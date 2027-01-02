import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { AllOfUs } from "@/templates/all-of-us/AllOfUs";
import { albumListing, albumDemo } from "@/templates/all-of-us/content";
export const metadata = {
  title: albumListing.name,
  description: albumListing.description,
  robots: { index: false, follow: false },
};
export default function AlbumDemo() {
  return (
    <>
      <DemoWatermark />
      <AllOfUs
        invitation={{
          ...albumDemo,
          weddingStory: {
            partnerOne: "S/o Meera & Rajan",
            partnerTwo: "D/o Lakshmi & Hari",
          },
        }}
        demo
      />
    </>
  );
}
