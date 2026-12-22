"use client";

import {
  useCallback,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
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
  const [target, setTarget] = useState<HTMLElement>();
  // about:blank can fire load before React attaches the ref. Mount into
  // the current document immediately and reconnect if the browser replaces it.
  const attachFrame = useCallback((frame: HTMLIFrameElement | null) => {
    if (!frame) return;
    let mountedBody: HTMLElement | undefined;
    function mount() {
      const doc = frame?.contentDocument;
      if (!doc?.body || doc.body === mountedBody) return;
      doc.documentElement.lang = document.documentElement.lang;
      doc.documentElement.className = document.documentElement.className;
      doc.body.className = document.body.className;
      doc.head.replaceChildren(
        ...Array.from(
          document.head.querySelectorAll('style,link[rel="stylesheet"]'),
          (node) => node.cloneNode(true),
        ),
      );
      mountedBody = doc.body;
      setTarget(doc.body);
    }
    frame.addEventListener("load", mount);
    mount();
    return () => frame.removeEventListener("load", mount);
  }, []);
  const content = (
    <div id="guest-invitation" className="guest-device-content" tabIndex={-1}>
      <DemoWatermark mode="personalized" />
      {children}
    </div>
  );
  const ready = useSyncExternalStore(subscribe, supportsFrame, () => false);
  if (!ready) return content;
  return (
    <div className="ux-guest-phone-stage">
      <InvitationDevice
        device="phone"
        src="about:blank"
        title={title + " mobile preview"}
        frameRef={attachFrame}
      />
      {target && createPortal(content, target)}
    </div>
  );
}
