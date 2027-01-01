import { withDemoFamily } from "@/templates/demo-family";
import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { AfterHours } from "@/templates/after-hours/AfterHours";
import {
  hoursListing,
  hoursDemo,
  hoursMusic,
} from "@/templates/after-hours/content";
export const metadata = {
  title: hoursListing.name,
  description: hoursListing.description,
  robots: { index: false, follow: false },
};
export default function HoursDemo() {
  return (
    <>
      <DemoWatermark />
      <AfterHours
        invitation={withDemoFamily(
          hoursDemo,
          "D/o Maya & Sunil",
          "S/o Tara & Arvind",
        )}
        gestureSoundtrack={hoursMusic}
        demo
      />
    </>
  );
}
