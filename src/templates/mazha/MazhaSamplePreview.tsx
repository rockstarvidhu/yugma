import { DemoWatermark } from "@/components/preview/DemoWatermark";
import type { InvitationTemplateProps } from "@/templates/types";
import { MazhaInvitation } from "./MazhaInvitation";
import { mazhaSample, mazhaSamplePhotos } from "./sample";

export function MazhaSamplePreview({
  gestureSoundtrack,
}: Pick<InvitationTemplateProps, "gestureSoundtrack">) {
  return (
    <div className="mazha-demo-surface">
      <DemoWatermark />
      <MazhaInvitation
        invitation={mazhaSample}
        demoPhotos={mazhaSamplePhotos}
        gestureSoundtrack={gestureSoundtrack}
      />
    </div>
  );
}
