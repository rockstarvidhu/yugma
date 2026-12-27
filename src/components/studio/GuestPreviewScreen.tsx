"use client";

import { DemoWatermark } from "@/components/preview/DemoWatermark";
import { useEffect, useRef, useState } from "react";
import { GuestInvitation } from "./GuestInvitation";
import {
  guestPreviewReady,
  guestPreviewUpdate,
  type GuestPreviewData,
} from "./guest-preview-data";
import { scrollInsidePreview } from "./StudioPreviewScenes";
import "./guest-preview-screen.css";

export function GuestPreviewScreen() {
  const [data, setData] = useState<GuestPreviewData>();
  const root = useRef<HTMLDivElement>(null);
  const lastNavigation = useRef<number>(-1);

  useEffect(() => {
    if (window.parent === window) return;
    const origin = window.location.origin;
    function receive(
      event: MessageEvent<{ type: string; data: GuestPreviewData }>,
    ) {
      if (
        event.origin === origin &&
        event.source === window.parent &&
        event.data?.type === guestPreviewUpdate
      )
        setData(event.data.data);
    }
    window.addEventListener("message", receive);
    window.parent.postMessage(guestPreviewReady, origin);
    return () => window.removeEventListener("message", receive);
  }, []);

  useEffect(() => {
    if (!data || data.navigation === lastNavigation.current) return;
    const frame = requestAnimationFrame(() => {
      const viewport = document.scrollingElement;
      const scene =
        data.scene && root.current?.querySelector<HTMLElement>(data.scene);
      const behavior =
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        lastNavigation.current < 0
          ? "instant"
          : "smooth";
      if (data.scene && !scene) return;
      if (scene && viewport instanceof HTMLElement)
        scrollInsidePreview(
          viewport,
          scene,
          behavior,
          data.section === "photos",
        );
      else window.scrollTo({ top: 0, behavior });
      if (scene || !data.scene) lastNavigation.current = data.navigation;
    });
    return () => cancelAnimationFrame(frame);
  }, [data]);

  return (
    <div ref={root} className="ux-guest-preview-screen">
      {data && (
        <>
          <DemoWatermark mode="personalized" />
          <GuestInvitation {...data} />
        </>
      )}
    </div>
  );
}
