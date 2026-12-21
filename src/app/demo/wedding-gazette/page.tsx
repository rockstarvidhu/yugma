import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { WeddingGazette } from "@/templates/wedding-gazette/WeddingGazette";
import {
  gazetteListing,
  gazetteDemo,
} from "@/templates/wedding-gazette/content";
export const metadata = {
  title: gazetteListing.name,
  description: gazetteListing.description,
  robots: { index: false, follow: false },
};
export default function GazetteDemo() {
  return (
    <>
      <DemoWatermark />
      <WeddingGazette invitation={gazetteDemo} demo />
    </>
  );
}
