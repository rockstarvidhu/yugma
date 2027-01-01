import { withDemoFamily } from "@/templates/demo-family";
import { DemoWatermark } from "@/components/preview/DemoWatermark";
import type { InvitationTemplateProps } from "@/templates/types";
import { MazhaInvitation } from "./MazhaInvitation";
import { mazhaKeepsake, mazhaSamplePhotos } from "./sample";

export function MazhaSamplePreview({
  gestureSoundtrack,
}: Pick<InvitationTemplateProps, "gestureSoundtrack">) {
  return (
    <div className="mazha-demo-surface">
      <DemoWatermark />
      <MazhaInvitation
        invitation={withDemoFamily(
          mazhaKeepsake,
          "D/o Indira & Madhavan",
          "S/o Sarala & Krishnan",
        )}
        demoPhotos={mazhaSamplePhotos}
        gestureSoundtrack={gestureSoundtrack}
      />
    </div>
  );
}
