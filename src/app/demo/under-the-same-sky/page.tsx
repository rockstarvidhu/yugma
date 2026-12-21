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
      <UnderTheSameSky invitation={skyDemo} gestureSoundtrack={skyMusic} demo />
    </>
  );
}
