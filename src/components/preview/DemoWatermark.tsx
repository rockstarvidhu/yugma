import "./demo-watermark.css";

const rows = Array.from({ length: 3 }, (_, index) => index);
const stamps = Array.from({ length: 4 }, (_, index) => index);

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
      <span className="yugma-demo-art">
        <span className="yugma-demo-grid" aria-hidden="true">
          {rows.map((row) => (
            <span key={row} className="yugma-demo-row">
              {stamps.map((stamp) => (
                <span key={stamp} className="yugma-demo-stamp" />
              ))}
            </span>
          ))}
        </span>
        <span className="yugma-demo-notice">
          © YUGMA. Strictly prohibited: copying, AI replication and unauthorized
          distribution.
        </span>
      </span>
    </aside>
  );
}
