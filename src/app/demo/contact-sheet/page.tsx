import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { ContactSheet } from "@/templates/contact-sheet/ContactSheet";
import { sheetListing, sheetDemo } from "@/templates/contact-sheet/content";
export const metadata = {
  title: sheetListing.name,
  description: sheetListing.description,
  robots: { index: false, follow: false },
};
export default function SheetDemo() {
  return (
    <>
      <DemoWatermark />
      <ContactSheet
        invitation={{
          ...sheetDemo,
          weddingStory: {
            partnerOne: "D/o Mira & Raj Mehta, Gulmohar House, Jaipur",
            partnerTwo: "S/o Asha & Vivek Shah, Ashoka House, Udaipur",
          },
        }}
        demo
      />
    </>
  );
}
