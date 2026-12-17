// Run from the repo root with the supplied typography directory as argv[2].
// Offline build dependencies: fonttools[woff], opencv-python-headless, pillow, scipy.
import { createHash } from "node:crypto";
import sharp from "sharp";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const source = process.argv[2],
  tmp = mkdtempSync(join(tmpdir(), "mazha-"));
// Pin the supplied builder and archive before executing any external source.
for (const [name, expected] of [
  [
    "build-review-font.py",
    "63585fa200910af52df43f13fcfd088dad91544f9aca2bc2862557852749f185",
  ],
  [
    "source-outline-starter.zip",
    "0ca54b670bf10bedf287f9034524b2632a799b143f5810dd4b8a982313a7d6f3",
  ],
]) {
  if (
    createHash("sha256")
      .update(readFileSync(join(source, name)))
      .digest("hex") !== expected
  )
    throw new Error("Unrecognised Mazha source: " + name);
}
execFileSync("unzip", [
  "-q",
  join(source, "source-outline-starter.zip"),
  "-d",
  tmp,
]);
const root = join(tmp, "mazha-script-outline-starter");
for (const { file } of JSON.parse(
  readFileSync(join(root, "manifest.json"), "utf8"),
)) {
  const path = join(root, file);
  await sharp(path, { density: 864 })
    .png()
    .toFile(path + ".png");
}
// Use the handoff's contour smoothing, bespoke q/r and optical pairs.
// Rasterise intermediate masks with the project's librsvg instead of Cairo.
const build = readFileSync(join(source, "build-review-font.py"), "utf8")
  .replace("cv2, cairosvg,", "cv2,")
  .replace(
    "io.BytesIO(cairosvg.svg2png(url=str(src),scale=12))",
    'str(src)+".png"',
  )
  // Close small scanning pits before smoothing, without filling the counters.
  .replace(
    "mask=cv2.GaussianBlur(mask,(0,0),5.0)",
    "mask=cv2.morphologyEx(mask,cv2.MORPH_CLOSE,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(19,19))); mask=cv2.GaussianBlur(mask,(0,0),9 if row!='punctuation' else 4)",
  )
  .replace("gaussian_filter1d(xy,2,", "gaussian_filter1d(xy,7,")
  .replace(
    "# whitespace",
    `# Separate the damaged stems and dots from the joined source forms
dot='M 0 -7 C 0 -11 6 -12 6 -9 C 6 -5 0 -4 0 -7 Z'
add('i',lambda p:(parse_path('M 2 17 L 8 2 C 9 -1 15 -1 14 3 L 8 17 C 7 20 10 20 13 17 C 16 15 16 18 13 21 C 7 27 -1 25 2 17 Z',p),parse_path(dot,TransformPen(p,(1,0,0,1,11,0)))),16,1,24)
add('j',lambda p:(parse_path('M 13 23 L 21 2 C 23 -1 29 -1 27 4 L 18 29 C 13 45 -2 44 0 35 C 1 30 7 27 13 23 Z M 11 28 C 6 30 2 36 5 37 C 8 38 10 33 11 28 Z',p),parse_path(dot,TransformPen(p,(1,0,0,1,24,0)))),29,0,24)
metrics[names['j']]=(305,-245)
glyphs[names['j']].coordinates.translate((-269,0))
# whitespace`,
  )
  .replace("fb.save(out)", 'fb.font.flavor="woff2";fb.save(out)');
execFileSync(
  "python3",
  ["-c", build, root, "public/invitations/mazha/lake/script.woff2"],
  {
    stdio: "inherit",
    env: { ...process.env, SOURCE_DATE_EPOCH: "1700000000" },
  },
);
