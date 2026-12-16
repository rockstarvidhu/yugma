import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { InvitationRenderer } from "@/invitations/renderer/InvitationRenderer";
import { VAATHIL_ID } from "@/lib/invitation-schema";
import { vaathilSample } from "@/templates/vaathil/content";

export const metadata = { title: "Vaathil housewarming invitation demo" };

export default function VaathilDemoPage() {
  return (
    <>
      <DemoWatermark mode="sample" />
      <InvitationRenderer templateId={VAATHIL_ID} invitation={vaathilSample} />
    </>
  );
}
