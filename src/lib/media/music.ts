export const MAX_MUSIC_BYTES = 4_000_000;
export const musicError = "Choose a valid MP3 file up to 4 MB.";

// Walk consecutive MPEG Layer III frames. Exclude tag blocks (including cover
// art, comments and personal metadata) from the bytes served to guests.
export function mp3Frames(data: Uint8Array) {
  if (data.length > MAX_MUSIC_BYTES) return;
  let start = 0,
    end = data.length;
  if (data[0] === 73 && data[1] === 68 && data[2] === 51) {
    if (data.length < 10 || data.slice(6, 10).some((n) => n > 127)) return;
    start = 10 + data.slice(6, 10).reduce((n, b) => n * 128 + b, 0);
    if (data[3] === 4 && data[5] & 16) start += 10;
  }
  if (
    data[end - 128] === 84 &&
    data[end - 127] === 65 &&
    data[end - 126] === 71
  )
    end -= 128;
  const rates = [44100, 48000, 32000];
  const high = [
    0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320,
  ];
  const low = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
  let offset = start,
    count = 0;
  while (offset + 4 <= end) {
    const flags = data[offset + 1],
      version = (flags >> 3) & 3,
      params = data[offset + 2];
    if (data[offset] !== 255 || (flags & 230) !== 226 || version === 1) return;
    const bitrate = (version === 3 ? high : low)[params >> 4];
    const rate =
      rates[(params >> 2) & 3] / (version === 3 ? 1 : version === 2 ? 2 : 4);
    if (!bitrate || !rate) return;
    offset +=
      Math.floor(((version === 3 ? 144000 : 72000) * bitrate) / rate) +
      ((params >> 1) & 1);
    count++;
  }
  if (count >= 3 && offset === end)
    return new Uint8Array(data.subarray(start, end));
}
