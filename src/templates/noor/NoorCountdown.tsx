"use client";
import { useEffect, useRef, useState } from "react";
import { remainingWeddingTime } from "@/templates/mazha/dates";

export function NoorCountdown({
  timestamp,
  date,
}: {
  timestamp: string;
  date: string;
}) {
  const section = useRef<HTMLElement>(null);
  const [now, setNow] = useState<number>();
  const target = Date.parse(timestamp);
  useEffect(() => {
    if (!section.current || !Number.isFinite(target)) return;
    let visible = false;
    let timer: ReturnType<typeof setTimeout>;
    function tick() {
      clearTimeout(timer);
      if (!visible || document.hidden) return;
      const t = Date.now();
      setNow(t);
      if (t < target) timer = setTimeout(tick, 1000 - (t % 1000));
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      tick();
    });
    observer.observe(section.current);
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", tick);
    };
  }, [target]);
  if (!Number.isFinite(target)) return null;
  const values = now === undefined ? [] : remainingWeddingTime(target, now);
  return (
    <section
      ref={section}
      className="nr-scene nr-dark nr-count"
      aria-labelledby="nr-count-title"
    >
      <div className="nr-inner">
        <span className="nr-rule" aria-hidden="true">
          ۞
        </span>
        <h2 id="nr-count-title">
          <span lang="ar" dir="rtl">
            حتى نلتقي
          </span>
          <em>Until we meet.</em>
        </h2>
        {now !== undefined && now >= target ? (
          <p>The wedding day has arrived.</p>
        ) : (
          <dl
            className="nr-digits"
            aria-label="Time until the wedding"
            aria-live="off"
          >
            {["Days", "Hours", "Minutes", "Seconds"].map((label, i) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{values[i]?.toString().padStart(2, "0") ?? "–"}</dd>
              </div>
            ))}
          </dl>
        )}
        <time className="nr-label" dateTime={timestamp}>
          {date}
        </time>
      </div>
    </section>
  );
}
