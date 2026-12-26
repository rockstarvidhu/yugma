"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export function RefreshReplies({ interval = 15000 }: { interval?: number }) {
  const router = useRouter();
  useEffect(() => {
    let last = 0;
    const refresh = () => {
      if (document.visibilityState !== "visible" || Date.now() - last < 1000)
        return;
      last = Date.now();
      router.refresh();
    };
    const timer = window.setInterval(refresh, interval);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [router, interval]);
  return null;
}
