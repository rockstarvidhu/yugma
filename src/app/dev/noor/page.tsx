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
export default async function NoorPreview({
  searchParams,
}: PageProps<"/dev/noor">) {
  if (!noorPreviewEnabled()) notFound();
  const mode = (await searchParams).motion;
  return (
    <div className="noor-preview">
      <DemoWatermark />
      <main>
        <NoorInvitation
          invitation={noorSample}
          demoPhotos={noorDemoPhotos}
          lightweightMotion={mode === "lightweight"}
          cinematic={mode !== "v2"}
        />
      </main>
    </div>
  );
}
