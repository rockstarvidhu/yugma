import {
  BaptismDemo,
  BaptismPreviewEditor,
} from "@/templates/baptism/BaptismDemo";
import { BAPTISM_NAME } from "@/templates/baptism/content";

export const metadata = { title: BAPTISM_NAME + " baptism invitation demo" };
export default async function Demo({
  searchParams,
}: PageProps<"/demo/baptism">) {
  if ((await searchParams).personalize === "1") return <BaptismPreviewEditor />;
  return <BaptismDemo />;
}
