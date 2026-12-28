"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";

const preference = "yugma.analytics.v1";
const changed = "yugma:analytics";
const site = "https://www.yugma.co.in";
const measurement = "G-DXT75K41VW";

function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener(changed, refresh);
  window.addEventListener("pageshow", refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener(changed, refresh);
    window.removeEventListener("pageshow", refresh);
  };
}

function choice() {
  try {
    const value = localStorage.getItem(preference);
    return value === "yes" || value === "no" ? value : "unset";
  } catch {
    return "blocked";
  }
}
function choose(enable: boolean) {
  try {
    localStorage.setItem(preference, enable ? "yes" : "no");
  } catch {
    return false;
  }
  if (!enable) {
    for (const name of ["_ga", "_ga_" + measurement.slice(2)]) {
      const expired = name + "=; Max-Age=0; Path=/; Secure; SameSite=Lax";
      document.cookie = expired;
      if (window.location.origin === site) {
        document.cookie = expired + "; Domain=yugma.co.in";
      }
    }
  }
  window.dispatchEvent(new Event(changed));
  return true;
}

function useConsent() {
  return useSyncExternalStore(subscribe, choice, () => null);
}

export function CookieBanner() {
  const consent = useConsent();
  const [dismissed, setDismissed] = useState(false);
  if (consent !== "unset" || dismissed) return null;
  function respond(enable: boolean) {
    if (!choose(enable)) setDismissed(true);
  }
  return (
    <aside className="hp-cookies" aria-label="Cookie preferences">
      <p>
        We use optional analytics cookies to understand how you explore YUGMA
        and improve your experience.
        <Link href="/policies/privacy#analytics">Privacy Policy</Link>
      </p>
      <div>
        <button type="button" onClick={() => respond(false)}>
          Decline
        </button>
        <button type="button" onClick={() => respond(true)}>
          Accept
        </button>
      </div>
    </aside>
  );
}

export function AnalyticsSettings() {
  const consent = useConsent();
  const [failed, setFailed] = useState(false);
  if (!consent) return null;
  if (consent === "blocked")
    return <p>Analytics is off because browser storage is unavailable.</p>;
  const active = consent === "yes";
  return (
    <div>
      <button
        type="button"
        className="studio-link"
        onClick={() => setFailed(!choose(!active))}
      >
        {active
          ? "Turn off Google Analytics"
          : "Allow Google Analytics cookies"}
      </button>
      {failed && (
        <p role="alert">Your browser couldn’t save this preference.</p>
      )}
    </div>
  );
}

// Unmount the entire tag with the public page. Never attach Google listeners
// to the top-level router, where subsequent URLs could contain private IDs.
export function AnalyticsMeasurement({ path }: { path: string }) {
  const active = useConsent() === "yes";
  const allowed =
    active &&
    window.location.origin === site &&
    window.location.pathname === path &&
    /^\/(?:templates(?:\/[a-z0-9-]+)?|guides\/[a-z0-9-]+|support|policies\/(?:terms|privacy|delivery-refunds))?$/.test(
      path,
    );
  if (!allowed) return null;
  return (
    <iframe
      hidden
      title="Anonymous page measurement"
      referrerPolicy="no-referrer"
      key={path}
      src="/measurement.html"
    />
  );
}
