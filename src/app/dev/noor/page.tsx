import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { noorPreviewEnabled } from "@/lib/noor-preview";
import { NoorInvitation } from "@/templates/noor/NoorInvitation";
import { noorDemoPhotos, noorSample } from "@/templates/noor/sample";
export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Noor · YUGMA private design preview",
  robots: { index: false, follow: false },
};
export default function NoorPreview() {
  if (!noorPreviewEnabled()) notFound();
  return (
    <div className="noor-preview">
      <DemoWatermark />
      <main>
        <NoorInvitation invitation={noorSample} demoPhotos={noorDemoPhotos} />
      </main>
    </div>
  );
}
