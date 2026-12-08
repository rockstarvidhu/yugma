import { notFound } from "next/navigation";
import { noorPreviewEnabled } from "@/lib/noor-preview";
import { OpticsLab } from "@/templates/noor/OpticsLab";

export const dynamic = "force-dynamic";

export default function NoorOpticsLab() {
  if (!noorPreviewEnabled()) notFound();
  return <OpticsLab />;
}
