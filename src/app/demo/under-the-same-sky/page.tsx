import { withDemoFamily } from "@/templates/demo-family";
import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { UnderTheSameSky } from "@/templates/under-the-same-sky/UnderTheSameSky";
import {
  skyListing,
  skyDemo,
  skyMusic,
} from "@/templates/under-the-same-sky/content";
export const metadata = {
  title: skyListing.name,
  description: skyListing.description,
  robots: { index: false, follow: false },
};
export default function SkyDemo() {
  return (
    <>
      <DemoWatermark />
      <UnderTheSameSky
        invitation={withDemoFamily(
          skyDemo,
          "D/o Radha & Kumar",
          "S/o Anu & Rajesh",
        )}
        gestureSoundtrack={skyMusic}
        demo
      />
    </>
  );
}
