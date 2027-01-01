import { withDemoFamily } from "@/templates/demo-family";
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
        invitation={withDemoFamily(
          sheetDemo,
          "D/o Anita & Vikram",
          "S/o Lata & Anand",
        )}
        demo
      />
    </>
  );
}
