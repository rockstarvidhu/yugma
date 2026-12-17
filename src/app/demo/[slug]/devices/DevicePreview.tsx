"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { V4Icon } from "@/components/storefront/V4Icon";
import "./device-preview.css";

const viewports = {
  phone: { width: 390, height: 844, label: "Phone", icon: "phone" },
  laptop: { width: 1280, height: 800, label: "Laptop", icon: "laptop" },
} as const;

type Device = keyof typeof viewports;
const devices: Device[] = ["phone", "laptop"];

export function DevicePreview({
  name,
  invitationUrl,
  editHref,
}: {
  name: string;
  invitationUrl: string;
  editHref?: string;
}) {
  const [selected, setSelected] = useState<Device>("phone");
  const [displayed, setDisplayed] = useState<Device>("phone");
  const screenRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const exiting = selected !== displayed;
  const viewport = viewports[displayed];

  useLayoutEffect(() => {
    const screen = screenRef.current;
    const frame = frameRef.current;
    if (!screen || !frame) return;

    const fit = (width: number) => {
      frame.style.transform = `scale(${width / viewport.width})`;
    };

    fit(screen.getBoundingClientRect().width);
    const observer = new ResizeObserver(([entry]) =>
      fit(entry.contentRect.width),
    );
    observer.observe(screen);
    return () => observer.disconnect();
  }, [viewport.width]);

  function selectDevice(device: Device) {
    setSelected(device);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      setDisplayed(device);
  }

  return (
    <main className="demo-preview">
      <header className="demo-preview__header">
        <Link href="/templates" className="demo-preview__header-link">
          <V4Icon name="back" size={17} />
          Templates
        </Link>
        <h1 className="demo-preview__title">{name}</h1>
        <div className="demo-preview__actions">
          <a href={invitationUrl} className="demo-preview__header-link">
            <span className="demo-preview__full-label">Full screen</span>
            <V4Icon name="expand" size={17} />
          </a>
          {editHref && (
            <Link href={editHref} className="demo-preview__personalise">
              Personalise
            </Link>
          )}
        </div>
      </header>

      <div className="demo-preview__showroom">
        <div
          className="demo-preview__controls"
          role="group"
          aria-label="Preview device"
        >
          {devices.map((device) => (
            <button
              key={device}
              type="button"
              aria-pressed={selected === device}
              onClick={() => selectDevice(device)}
            >
              <V4Icon name={viewports[device].icon} size={17} />
              {viewports[device].label}
            </button>
          ))}
        </div>

        <div className="demo-preview__stage">
          <div
            className="demo-preview__device"
            data-device={displayed}
            data-exiting={exiting}
            onAnimationEnd={(event) => {
              if (exiting && event.target === event.currentTarget)
                setDisplayed(selected);
            }}
          >
            <div className="demo-preview__lid">
              <div className="demo-preview__screen" ref={screenRef}>
                <iframe
                  ref={frameRef}
                  src={invitationUrl}
                  title={`${name} interactive invitation`}
                  width={viewport.width}
                  height={viewport.height}
                  tabIndex={exiting ? -1 : undefined}
                  allow="autoplay; fullscreen"
                  allowFullScreen
                />
              </div>
            </div>
          </div>
        </div>
        <p className="demo-preview__hint">
          Tap or scroll inside the screen to explore.
        </p>
      </div>
    </main>
  );
}
