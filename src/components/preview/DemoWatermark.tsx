import "./demo-watermark.css";

/** Preview-only attribution. Never mount this in the published renderer. */
export function DemoWatermark({
  mode = "sample",
}: {
  mode?: "sample" | "personalized";
}) {
  return (
    <aside className="yugma-demo-watermark" aria-label="Demo preview">
      <span className="sr-only">
        YUGMA • DEMO —{" "}
        {mode === "personalized" ? "Personalized preview" : "Sample invitation"}
      </span>
      <span className="yugma-demo-art" aria-hidden="true">
        <span>© YUGMA · No copying or AI replication</span>
      </span>
    </aside>
  );
}
