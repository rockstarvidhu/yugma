"use client";

import {
  useLayoutEffect,
  useRef,
  type AnimationEventHandler,
  type RefObject,
} from "react";
import "./invitation-device.css";

export const invitationViewports = {
  phone: { width: 390, height: 844 },
  laptop: { width: 1280, height: 800 },
} as const;

export function InvitationDevice({
  device,
  src,
  title,
  frameRef,
  onLoad,
  onAnimationEnd,
  exiting,
  id,
}: {
  device: keyof typeof invitationViewports;
  src: string;
  title: string;
  frameRef?: RefObject<HTMLIFrameElement | null>;
  onLoad?: () => void;
  onAnimationEnd?: AnimationEventHandler<HTMLDivElement>;
  exiting?: boolean;
  id?: string;
}) {
  const screen = useRef<HTMLDivElement>(null);
  const viewport = invitationViewports[device];

  useLayoutEffect(() => {
    const panel = screen.current;
    if (!panel) return;
    const fit = (width: number) => {
      panel.style.setProperty("--device-scale", String(width / viewport.width));
    };
    fit(panel.getBoundingClientRect().width);
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) =>
      fit(entry.contentRect.width),
    );
    observer.observe(panel);
    return () => observer.disconnect();
  }, [viewport.width]);

  return (
    <div
      className="demo-preview__device"
      data-device={device}
      data-transition={onAnimationEnd ? "" : undefined}
      data-exiting={exiting}
      onAnimationEnd={onAnimationEnd}
    >
      <div className="demo-preview__lid">
        <div className="demo-preview__screen" ref={screen}>
          <iframe
            id={id}
            ref={frameRef}
            src={src}
            title={title}
            width={viewport.width}
            height={viewport.height}
            tabIndex={exiting ? -1 : undefined}
            allow={onAnimationEnd ? "autoplay; fullscreen" : undefined}
            allowFullScreen={Boolean(onAnimationEnd)}
            onLoad={onLoad}
          />
        </div>
      </div>
    </div>
  );
}
