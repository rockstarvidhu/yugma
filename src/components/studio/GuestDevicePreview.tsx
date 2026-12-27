"use client";

import {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import type { CoverPhotoSource } from "@/lib/cover-photo";
import { photoScale } from "@/lib/photo-framing";
import { createPortal } from "react-dom";
import { InvitationDevice } from "@/components/preview/InvitationDevice";
import { DemoWatermark } from "@/components/preview/DemoWatermark";

import { followSection, PhoneSectionProvider } from "./phoneNavigation";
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
  const [isolated, setIsolated] = useState<string>();
  const src = photo?.src;
  useEffect(() => {
    if (target && src)
      return followSection(
        target,
        templateKey ?? "",
        section,
        undefined,
        src,
        setIsolated,
      );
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
            {content}
            {photo && isolated === src && (
              <div
                style={{
                  position: "fixed",
                  inset: 0,
                  zIndex: 10000,
                  background: "#eee8db",
                  display: "grid",
                  placeItems: "center",
                  padding: "8%",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    aspectRatio: "4/5",
                    overflow: "hidden",
                    boxShadow: "0 12px 36px #102c2026",
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt={photo.alt}
                    src={photo.src}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      objectPosition: photo.focalPosition
                        ? photo.focalPosition.x * 100 +
                          "% " +
                          photo.focalPosition.y * 100 +
                          "%"
                        : "center",
                      ...photoScale(photo.focalPosition),
                    }}
                  />
                </div>
              </div>
            )}
          </PhoneSectionProvider>,
          target,
        )}
    </div>
  );
}
