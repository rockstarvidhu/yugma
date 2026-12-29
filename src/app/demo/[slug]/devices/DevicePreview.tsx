"use client";

import { useRouter } from "next/navigation";
import Link from "next/link";
import { BrowseLink } from "@/components/storefront/BrowseLink";
import { createPortal } from "react-dom";
import {
  isValidElement,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { V4Icon } from "@/components/storefront/V4Icon";
import "./device-preview.css";

const viewports = {
  phone: { width: 390, height: 844, label: "Phone", icon: "phone" },
  laptop: { width: 1280, height: 800, label: "Laptop", icon: "laptop" },
} as const;

type Device = keyof typeof viewports;
const devices: Device[] = ["phone", "laptop"];

export function OpenCheckout({ href }: { href: string }) {
  const router = useRouter();
  useEffect(() => {
    router.push(href);
  }, [router, href]);
  return null;
}

export function DevicePreview({
  name,
  invitationUrl,
  editHref,
  personalized,
}: {
  name: string;
  invitationUrl?: string;
  personalized?: {
    content: ReactNode;
    backLabel: string;
    back: () => void;
    checkoutHref?: string;
    saving?: boolean;
    purchase?: () => Promise<ReactNode>;
    hint?: ReactNode;
  };
  editHref?: string;
}) {
  const Root =
    personalized && typeof ResizeObserver === "undefined" ? "div" : "main";
  const [target, setTarget] = useState<HTMLElement>();
  const [fullView, setFullView] = useState(false);
  const isPersonalized = Boolean(personalized);
  useEffect(() => {
    if (!isPersonalized) return;
    function restoreView() {
      setFullView(
        new URLSearchParams(window.location.search).get("view") === "full",
      );
    }
    window.addEventListener("popstate", restoreView);
    return () => window.removeEventListener("popstate", restoreView);
  }, [isPersonalized]);

  function openFullView() {
    // Match the demo's standalone page without losing unsaved edits or blob URLs.
    const url = new URL(window.location.href);
    url.searchParams.set("view", "full");
    url.hash = "";
    window.history.pushState(null, "", url);
    setTarget(undefined);
    setFullView(true);
    if (window.scrollY) window.scrollTo(0, 0);
  }
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<ReactNode>();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (isPersonalized && !fullView)
      title.current?.focus({ preventScroll: true });
  }, [isPersonalized, fullView]);

  // Keep local files and React context in memory while CSS uses the real device viewport.
  function mountInvitation(frame: HTMLIFrameElement) {
    const doc = frame.contentDocument;
    if (!doc || !personalized) return;
    doc.documentElement.className = document.documentElement.className;
    doc.documentElement.lang = document.documentElement.lang;
    doc.body.className = document.body.className;
    doc.head.replaceChildren(
      ...Array.from(
        document.head.querySelectorAll('style,link[rel="stylesheet"]'),
        (node) => node.cloneNode(true),
      ),
    );
    setTarget(doc.body);
  }

  async function purchase() {
    if (!personalized?.purchase || busy) return;
    setBusy(true);
    setMessage(undefined);
    try {
      setMessage(await personalized.purchase());
    } catch {
      setMessage(
        "Checkout could not open. Your edits are still here. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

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
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(([entry]) =>
      fit(entry.contentRect.width),
    );
    observer.observe(screen);
    return () => observer.disconnect();
  }, [viewport.width, fullView]);

  function selectDevice(device: Device) {
    setSelected(device);
    if (
      !window.matchMedia ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      setDisplayed(device);
  }

  if (personalized && fullView)
    return (
      <>
        {personalized.content}
        <button
          type="button"
          className="demo-preview__close"
          aria-label="Close full screen"
          onClick={() => window.history.back()}
        >
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          >
            <path d="M3 3l10 10M13 3L3 13" />
          </svg>
        </button>
      </>
    );

  return (
    <Root className="demo-preview">
      {personalized && (
        <span className="sr-only" role="status">
          Your personalized invitation is ready!
        </span>
      )}
      <header className="demo-preview__header">
        {personalized ? (
          <button
            type="button"
            disabled={busy}
            className="demo-preview__header-link"
            onClick={personalized.back}
          >
            <V4Icon name="back" size={17} />
            {personalized.backLabel}
          </button>
        ) : (
          <Link href="/templates" className="demo-preview__header-link">
            <V4Icon name="back" size={17} />
            Templates
          </Link>
        )}
        <h1 ref={title} tabIndex={-1} className="demo-preview__title">
          {name}
        </h1>
        <div className="demo-preview__actions">
          {personalized ? (
            <>
              <button
                type="button"
                className="demo-preview__header-link"
                onClick={openFullView}
              >
                <span className="demo-preview__full-label">Full screen</span>
                <V4Icon name="expand" size={17} />
              </button>
              {personalized.checkoutHref ? (
                <Link
                  className="demo-preview__personalise"
                  prefetch={false}
                  href={personalized.checkoutHref}
                >
                  Purchase Now
                </Link>
              ) : (
                personalized.purchase && (
                  <button
                    className="demo-preview__personalise"
                    type="button"
                    disabled={busy || personalized.saving}
                    onClick={purchase}
                  >
                    {personalized.saving
                      ? "Saving…"
                      : busy
                        ? "Preparing..."
                        : "Purchase Now"}
                  </button>
                )
              )}
            </>
          ) : (
            <a href={invitationUrl} className="demo-preview__header-link">
              <span className="demo-preview__full-label">Full screen</span>
              <V4Icon name="expand" size={17} />
            </a>
          )}
          {editHref && (
            <BrowseLink href={editHref} className="demo-preview__personalise">
              Personalise
            </BrowseLink>
          )}
        </div>
      </header>
      {isValidElement(message) && message.type === OpenCheckout
        ? message
        : message && (
            <div role="alert" className="preview-checkout-message">
              {message}
            </div>
          )}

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
                  srcDoc={
                    personalized
                      ? "<!doctype html><html><head></head><body></body></html>"
                      : undefined
                  }
                  onLoad={
                    personalized
                      ? (event) => mountInvitation(event.currentTarget)
                      : undefined
                  }
                  title={`${name} interactive invitation`}
                  width={viewport.width}
                  height={viewport.height}
                  tabIndex={exiting ? -1 : undefined}
                  allow="autoplay; fullscreen"
                  allowFullScreen
                />
                {personalized &&
                  (target
                    ? createPortal(personalized.content, target)
                    : typeof ResizeObserver === "undefined" &&
                      personalized.content)}
              </div>
            </div>
          </div>
        </div>
        <p className="demo-preview__hint">
          {personalized?.hint ?? "Tap or scroll inside the screen to explore."}
        </p>
      </div>
    </Root>
  );
}
