import type { WeddingEvent } from "@/lib/invitation-schema";
import "./lake.css";
// Each motif maps to a cell in one of two transparent illustration sheets.
const artwork = {
  haldi: 0,
  mehendi: 1,
  "wedding-rings": 2,
  reception: 3,
  sangeet: 4,
  celebration: 5,
  engagement: 6,
  "wedding-bells": 7,
  "ceremony-arch": 8,
  "welcome-dinner": 9,
};
export function EventArt({
  motif = "celebration",
}: {
  motif: WeddingEvent["motif"];
}) {
  if (motif === "none") return null;
  if (
    motif === "haldi" ||
    motif === "wedding-rings" ||
    motif === "welcome-dinner"
  ) {
    return (
      <span
        className="river-art lake-rite"
        data-art={motif}
        aria-hidden="true"
      />
    );
  }
  const id = artwork[motif];
  const index = id < 6 ? id : id - 6;
  const columns = id < 6 ? 3 : 2;
  return (
    <span
      className="river-art"
      data-art={motif}
      aria-hidden="true"
      style={{
        backgroundImage:
          "url(/invitations/mazha/river/" +
          (id < 6 ? "rites" : "feast") +
          ".webp)",
        backgroundSize: columns * 100 + "% 200%",
        backgroundPosition:
          ((index % columns) * 100) / (columns - 1) +
          "% " +
          Math.floor(index / columns) * 100 +
          "%",
      }}
    />
  );
}
