import { withDemoFamily } from "@/templates/demo-family";
import type { Metadata } from "next";
import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { NoorInvitation } from "@/templates/noor/NoorInvitation";
import { noorDemoPhotos, noorSample } from "@/templates/noor/sample";

export const metadata: Metadata = {
  title: "Noor wedding invitation demo",
  description:
    "Explore the fictional Noor invitation through nine scenes of living light.",
  robots: { index: false, follow: false },
};

export default function NoorDemo() {
  return (
    <div className="noor-preview">
      <DemoWatermark />
      <main>
        <NoorInvitation
          invitation={withDemoFamily(
            noorSample,
            "S/o Farah & Sameer",
            "D/o Mariam & Imran",
          )}
          demoPhotos={noorDemoPhotos}
        />
      </main>
    </div>
  );
}
