import { withDemoFamily } from "@/templates/demo-family";
import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { WeddingIssue } from "@/templates/wedding-issue/WeddingIssue";
import { issueListing, issueDemo } from "@/templates/wedding-issue/content";
export const metadata = {
  title: issueListing.name,
  description: issueListing.description,
  robots: { index: false, follow: false },
};
export default function IssueDemo() {
  return (
    <>
      <DemoWatermark />
      <WeddingIssue
        invitation={withDemoFamily(
          issueDemo,
          "D/o Sara & Aamir",
          "S/o Ritu & Ajay",
        )}
        demo
      />
    </>
  );
}
