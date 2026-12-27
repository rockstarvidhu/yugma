"use client";

import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { CoverPhotoSource } from "@/lib/cover-photo";
import { createPortal } from "react-dom";
import { InvitationDevice } from "@/components/preview/InvitationDevice";
import { DemoWatermark } from "@/components/preview/DemoWatermark";

import {
  followSection,
  PhoneSectionProvider,
  PhonePhoto,
} from "./phoneNavigation";
const subscribe = () => () => {};
const supportsFrame = () => typeof ResizeObserver !== "undefined";

export function GuestDevicePreview({
  title,
  templateKey,
  section = "couple",
  scene,
  navigation,
  photo,
  children,
}: {
  title: string;
  templateKey?: string;
  section?: string;
  scene?: string;
  navigation?: number;
  photo?: CoverPhotoSource;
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
  const src = photo?.src;
  useEffect(() => {
    if (target && src)
      return followSection(target, templateKey ?? "", section, scene, src);
    if (target && templateKey)
      return followSection(target, templateKey, section, scene);
  }, [target, templateKey, section, scene, navigation, src]);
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
      {target &&
        createPortal(
          <PhoneSectionProvider
            key={templateKey === "baptism" ? section : undefined}
            value={section}
          >
            <PhonePhoto.Provider value={src}>{content}</PhonePhoto.Provider>
          </PhoneSectionProvider>,
          target,
        )}
    </div>
  );
}
