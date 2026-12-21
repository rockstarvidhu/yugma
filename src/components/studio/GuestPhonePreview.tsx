"use client";

import { useCallback, useEffect, useRef } from "react";
import { InvitationDevice } from "@/components/preview/InvitationDevice";
import {
  guestPreviewReady,
  guestPreviewUpdate,
  type GuestPreviewData,
} from "./guest-preview-data";

export function GuestPhonePreview({
  title,
  data,
}: {
  title: string;
  data: GuestPreviewData;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const latest = useRef(data);
  useEffect(() => {
    latest.current = data;
  }, [data]);

  const sync = useCallback(() => {
    frame.current?.contentWindow?.postMessage(
      { type: guestPreviewUpdate, data: latest.current },
      window.location.origin,
    );
  }, []);

  useEffect(() => {
    function onReady(event: MessageEvent) {
      if (
        event.origin === window.location.origin &&
        event.source === frame.current?.contentWindow &&
        event.data === guestPreviewReady
      )
        sync();
    }
    window.addEventListener("message", onReady);
    return () => window.removeEventListener("message", onReady);
  }, [sync]);
  useEffect(sync, [data, sync]);

  return (
    <div className="ux-guest-phone-stage">
      <InvitationDevice
        id="guest-phone-preview"
        device="phone"
        src="/personalize-preview"
        title={title + " mobile preview"}
        frameRef={frame}
        onLoad={sync}
      />
    </div>
  );
}
