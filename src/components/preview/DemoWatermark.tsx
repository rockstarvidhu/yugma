"use client";

import "./demo-watermark.css";

const rows = Array.from({ length: 3 }, (_, index) => index);
const stamps = Array.from({ length: 5 }, (_, index) => index);

// Framed invitations have independent documents, including when rendered
// inside a phone portal. Only style the invitation frames in this preview.
function hideFrameScrollbars(mark: HTMLElement | null) {
  if (!mark) return;
  const doc = mark.ownerDocument;
  const selector =
    'iframe[src$="/frame.html"], iframe[src^="/the-long-way/index.html"]';
  const styleSelector = "style[data-preview-scrollbars]";
  function apply(frame: HTMLIFrameElement) {
    const child = frame.contentDocument;
    if (!child?.head || child.head.querySelector(styleSelector)) return;
    const style = child.createElement("style");
    style.dataset.previewScrollbars = "";
    style.textContent =
      "html{scrollbar-width:none}html::-webkit-scrollbar{display:none}";
    child.head.append(style);
  }
  function onLoad(event: Event) {
    const target = event.target as Element | null;
    if (target?.matches?.(selector)) apply(target as HTMLIFrameElement);
  }
  doc.querySelectorAll<HTMLIFrameElement>(selector).forEach(apply);
  doc.addEventListener("load", onLoad, true);
  return () => {
    doc.removeEventListener("load", onLoad, true);
    doc.querySelectorAll<HTMLIFrameElement>(selector).forEach((frame) => {
      frame.contentDocument?.head?.querySelector(styleSelector)?.remove();
    });
  };
}

/** Preview-only attribution. Never mount this in the published renderer. */
export function DemoWatermark({
  mode = "sample",
}: {
  mode?: "sample" | "personalized";
}) {
  return (
    <aside
      ref={hideFrameScrollbars}
      className="yugma-demo-watermark"
      aria-label="Demo preview"
    >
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
