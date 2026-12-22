"use client";

import { useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { InvitationDevice } from "@/components/preview/InvitationDevice";
import { DemoWatermark } from "@/components/preview/DemoWatermark";

const subscribe = () => () => {};
const supportsFrame = () => typeof ResizeObserver !== "undefined";

export function GuestDevicePreview({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const frame = useRef<HTMLIFrameElement>(null);

  const [target, setTarget] = useState<HTMLElement>();
  const content = (
    <div id="guest-invitation" className="guest-device-content" tabIndex={-1}>
      <DemoWatermark mode="personalized" />
      {children}
    </div>
  );
  // Mount the frame after hydration so its load event can attach the portal.
  const ready = useSyncExternalStore(subscribe, supportsFrame, () => false);
  if (!ready) return content;
  return (
    <>
      <div className="ux-guest-phone-stage">
        <InvitationDevice
          device="phone"
          src="about:blank"
          title={title + " mobile preview"}
          frameRef={frame}
          onLoad={() => {
            const doc = frame.current?.contentDocument;
            if (!doc) return;
            doc.documentElement.lang = document.documentElement.lang;
            doc.documentElement.className = document.documentElement.className;
            doc.body.className = document.body.className;
            doc.head.replaceChildren(
              ...Array.from(
                document.head.querySelectorAll('style,link[rel="stylesheet"]'),
                (node) => node.cloneNode(true),
              ),
            );
            setTarget(doc.body);
          }}
        />
        {target && createPortal(content, target)}
      </div>
    </>
  );
}
