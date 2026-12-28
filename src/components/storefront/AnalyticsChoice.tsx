"use client";

import { useSyncExternalStore } from "react";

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
    return localStorage.getItem(preference) === "yes" ? "yes" : "no";
  } catch {
    return "blocked";
  }
}
function choose(enable: boolean) {
  try {
    localStorage.setItem(preference, enable ? "yes" : "no");
  } catch {
    return;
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
}

// Unmount the entire tag with the public page. Never attach Google listeners
// to the top-level router, where subsequent URLs could contain private IDs.
export function AnalyticsChoice({ path }: { path: string }) {
  const consent = useSyncExternalStore(subscribe, choice, () => "no");
  const active = consent === "yes";
  const allowed =
    active &&
    window.location.origin === site &&
    window.location.pathname === path &&
    /^\/(?:templates(?:\/[a-z0-9-]+)?|guides\/[a-z0-9-]+|support|policies\/(?:terms|privacy|delivery-refunds))?$/.test(
      path,
    );
  return (
    <>
      <button
        type="button"
        className="underline underline-offset-4"
        disabled={consent === "blocked"}
        onClick={() => choose(!active)}
      >
        {active
          ? "Turn off Google Analytics"
          : consent === "blocked"
            ? "Analytics unavailable"
            : "Allow Google Analytics cookies"}
      </button>
      {allowed && (
        <iframe
          hidden
          title="Anonymous page measurement"
          referrerPolicy="no-referrer"
          key={path}
          src="/measurement.html"
        />
      )}
    </>
  );
}
