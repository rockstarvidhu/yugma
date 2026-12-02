import { open } from "node:fs/promises";
import { localInvitationAudioFile } from "@/lib/local-invitation-audio";

function byteRange(value: string, size: number) {
  const match = /^bytes=(\d*)-(\d*)$/.exec(value);
  if (!match || (!match[1] && !match[2])) return;
  const start = match[1]
    ? Number(match[1])
    : Math.max(0, size - Number(match[2]));
  const end =
    match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
  if (Number.isSafeInteger(start) && Number.isSafeInteger(end) && start <= end)
    return { start, end };
}

export async function GET(request: Request) {
  const headers = {
    "Cache-Control": "private, no-store",
    "Cross-Origin-Resource-Policy": "same-origin",
    "X-Content-Type-Options": "nosniff",
  };
  const file = localInvitationAudioFile(request.headers);
  const missing = () => new Response(null, { status: 404, headers });
  if (!file) return missing();

  try {
    const handle = await open(file, "r");
    try {
      const stat = await handle.stat();
      const size = stat.size;
      if (!stat.isFile() || size === 0 || size > 8 * 1024 * 1024)
        return missing();

      const range = request.headers.get("range");
      const bytes = range
        ? byteRange(range, size)
        : { start: 0, end: size - 1 };
      if (!bytes)
        return new Response(null, {
          status: 416,
          headers: { ...headers, "Content-Range": "bytes */" + size },
        });

      const body = new Uint8Array(bytes.end - bytes.start + 1);
      let offset = 0;
      while (offset < body.length) {
        const { bytesRead } = await handle.read(
          body,
          offset,
          body.length - offset,
          bytes.start + offset,
        );
        if (!bytesRead) return missing();
        offset += bytesRead;
      }
      return new Response(body, {
        status: range ? 206 : 200,
        headers: {
          ...headers,
          "Content-Type": "audio/mp4",
          "Accept-Ranges": "bytes",
          "Content-Length": String(body.length),
          ...(range && {
            "Content-Range": `bytes ${bytes.start}-${bytes.end}/${size}`,
          }),
        },
      });
    } finally {
      await handle.close();
    }
  } catch {
    return missing();
  }
}
