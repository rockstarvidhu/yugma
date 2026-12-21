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
      <WeddingIssue invitation={issueDemo} demo />
    </>
  );
}
