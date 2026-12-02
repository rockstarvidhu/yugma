"use client";

import { useEffect, useState } from "react";

export function WeddingCountdown({ startsAt }: { startsAt: string }) {
  const target = Date.parse(startsAt);
  const [secondsLeft, setSecondsLeft] = useState<number>();

  useEffect(() => {
    if (!Number.isFinite(target)) return;

    let timeout = window.setTimeout(tick, 0);

    function tick() {
      const remaining = Math.max(0, target - Date.now());
      setSecondsLeft(Math.ceil(remaining / 1000));
      if (remaining > 0)
        timeout = window.setTimeout(tick, remaining % 1000 || 1000);
    }

    return () => window.clearTimeout(timeout);
  }, [target]);

  if (!Number.isFinite(target)) return null;

  const seconds = secondsLeft ?? 0;
  const segments = [
    { label: "Days", value: Math.floor(seconds / 86400) },
    { label: "Hours", value: Math.floor(seconds / 3600) % 24 },
    { label: "Minutes", value: Math.floor(seconds / 60) % 60 },
    { label: "Seconds", value: seconds % 60 },
  ];

  return (
    <div className="bp-countdown" role="timer" aria-label="Wedding countdown">
      <p className="bp-kicker">Wedding countdown</p>
      {secondsLeft === 0 ? (
        <p>Our wedding day has arrived.</p>
      ) : (
        <dl>
          {segments.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {secondsLeft === undefined
                  ? "–"
                  : String(value).padStart(2, "0")}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
