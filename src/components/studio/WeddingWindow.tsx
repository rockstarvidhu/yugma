"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ComponentProps,
} from "react";
import { dateWindow, indiaDay } from "@/lib/wedding";
import { localEventTime } from "@/lib/preview-invitation";
export const WeddingWindow = createContext<
  | { index: number; id?: string; min: string; max: string; zone: string }
  | undefined
>(undefined);
export function useIndiaDay() {
  const [today, setToday] = useState(() => indiaDay());
  useEffect(() => {
    const next = Date.parse(today + "T00:00:00+05:30") + 86400000;
    const refresh = () => setToday(indiaDay());
    const timer = setTimeout(refresh, Math.max(0, next - Date.now() + 25));
    window.addEventListener("focus", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [today]);
  return today;
}
export function useWindow(start?: string) {
  const today = useIndiaDay();
  const [first] = useState(today);
  return { start: start ?? first, ...dateWindow(start ?? first, today) };
}
export function WeddingInput(props: ComponentProps<"input">) {
  const rule = useContext(WeddingWindow);
  if (!rule || rule.index < 0) return <input {...props} />;
  const { id, index, min, max, zone } = rule;
  const dateOnly = props.type === "date";
  if (
    dateOnly
      ? !["date-" + id, "date-" + index, id + "-date"].includes(
          props.name ?? "",
        )
      : props.id !== "studio-events-" + index + "-startsAt"
  )
    return <input {...props} />;
  const lower = localEventTime(min + "T00:00:00+05:30", zone);
  const upper = localEventTime(max + "T23:59:00+05:30", zone);
  return (
    <input
      {...props}
      min={dateOnly ? lower.slice(0, 10) : lower}
      max={dateOnly ? upper.slice(0, 10) : upper}
    />
  );
}
