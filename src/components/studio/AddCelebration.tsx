import { useEffect, useRef, useState, type FormEvent } from "react";
import { weddingEventSchema, type WeddingEvent } from "@/lib/invitation-schema";
import { EventArt } from "@/templates/mazha/EventArt";
import { mazhaAssets } from "@/templates/mazha/assets";
import { encoreIllustrations } from "@/templates/encore/sample";
import { V4Icon } from "../storefront/V4Icon";
import "./celebration.css";

type Motif = NonNullable<WeddingEvent["motif"]>;
const labels: Record<Motif, string> = {
  haldi: "Haldi",
  mehendi: "Mehendi",
  "wedding-rings": "Wedding rings",
  reception: "Reception",
  sangeet: "Sangeet",
  celebration: "Celebration",
  engagement: "Engagement",
  "wedding-bells": "Bells",
  "ceremony-arch": "Arch",
  "welcome-dinner": "Welcome dinner",
  none: "None",
};
const original: Partial<Record<Motif, string>> = {
  haldi: mazhaAssets.haldi,
  mehendi: mazhaAssets.mehendi,
  "wedding-rings": mazhaAssets.wedding,
  reception: mazhaAssets.reception,
  celebration: mazhaAssets.sprig,
};
const noor: Partial<Record<Motif, string>> = {
  mehendi: "/templates/noor/mehendi.webp",
  "wedding-rings": "/templates/noor/blossoms.webp",
  reception: "/templates/noor/brass.webp",
};
function illustrations(template: string, river: boolean) {
  const all = Object.keys(labels) as Motif[];
  if (template === "mazha" && river) return all;
  if (template === "mazha")
    return all.filter((m) => original[m] || m === "none");
  if (template === "noor") return all.filter((m) => noor[m] || m === "none");
  if (template === "kalyani" || template === "scribbled-with-love") return all;
  return [];
}
function art(template: string, river: boolean, m: Motif) {
  if (m === "none") return null;
  if (template === "mazha" && river) return <EventArt motif={m} />;
  const src =
    template === "noor"
      ? noor[m]
      : template === "mazha"
        ? original[m]
        : template === "kalyani"
          ? encoreIllustrations[m]
          : "/invitations/scribbled-with-love/v3/events/" + m + ".png";
  return (
    <span aria-hidden="true" style={{ backgroundImage: "url(" + src + ")" }} />
  );
}
export function AddCelebration({
  template,
  river,
  date,
  venue,
  onAdd,
  onClose,
}: {
  template: string;
  river: boolean;
  date: string;
  venue: WeddingEvent["venue"];
  onAdd: (event: WeddingEvent) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [title, setTitle] = useState("Haldi");
  const [same, setSame] = useState(true);
  const [motif, setMotif] = useState<Motif>();
  const [error, setError] = useState("");
  const options = illustrations(template, river);
  const names = {
    ...labels,
    ...(river
      ? { "wedding-rings": "Lamp", "welcome-dinner": "Sadya" }
      : template === "noor"
        ? {
            "wedding-rings": "Ivory blossoms",
            mehendi: "Emerald Mehendi",
            reception: "Espresso brass",
          }
        : {}),
  };
  const automatic =
    options.find(
      (m) =>
        m !== "none" &&
        [names[m], labels[m]].some(
          (name) => name.toLowerCase() === title.trim().toLowerCase(),
        ),
    ) ?? (template === "noor" ? "none" : "celebration");
  useEffect(() => {
    const element = dialog.current!;
    if (element.showModal) element.showModal();
    else element.open = true;
    return () => element.close?.();
  }, []);
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const read = (name: string) => String(form.get(name) ?? "").trim();
    const result = weddingEventSchema.safeParse({
      id: crypto.randomUUID(),
      title: title.trim(),
      startsAt: read("date") + "T" + read("time") + ":00+05:30",
      motif: options.length ? (motif ?? automatic) : undefined,
      venue: same
        ? venue
        : {
            name: read("venue"),
            address: read("address"),
            mapsUrl: read("mapsUrl") || undefined,
          },
    });
    if (!result.success) {
      setError(result.error.issues[0].message);
      return;
    }
    onAdd(result.data);
  }
  return (
    <dialog
      className="celebration-dialog"
      ref={dialog}
      onCancel={onClose}
      aria-labelledby="celebration-title"
    >
      <form onSubmit={submit}>
        <header>
          <h2 id="celebration-title">Add celebration</h2>
          <button
            type="button"
            className="celebration-close"
            aria-label="Close"
            onClick={onClose}
          >
            ×
          </button>
        </header>
        <label>
          Ceremony name
          <input
            value={title}
            maxLength={100}
            required
            pattern=".*\S.*"
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <div className="celebration-presets">
          {["Haldi", "Mehendi", "Sangeet", "Reception"].map((s) => (
            <button key={s} type="button" onClick={() => setTitle(s)}>
              {s}
            </button>
          ))}
        </div>
        <div className="celebration-when">
          <label>
            Date
            <input name="date" type="date" defaultValue={date} required />
          </label>
          <label>
            Time (IST)
            <input name="time" type="time" defaultValue="16:00" required />
          </label>
        </div>
        <label className="celebration-same">
          <input
            type="checkbox"
            checked={same}
            onChange={(e) => setSame(e.target.checked)}
          />
          Same venue as the wedding
        </label>
        <fieldset disabled={same} hidden={same}>
          <label>
            Venue name
            <input name="venue" required pattern=".*\S.*" />
          </label>
          <label>
            Venue address
            <input name="address" required pattern=".*\S.*" />
          </label>
          <details className="celebration-map">
            <summary>
              <V4Icon name="pin" size={18} />
              Add Google Maps link <span>(optional)</span>
            </summary>
            <label>
              Map link
              <input type="url" name="mapsUrl" />
            </label>
          </details>
        </fieldset>
        {options.length > 0 && (
          <details>
            <summary>
              Illustration ·{" "}
              {motif ? names[motif] : "Auto (" + names[automatic] + ")"}
            </summary>
            <div className="celebration-illustrations">
              <button
                type="button"
                aria-pressed={!motif}
                onClick={() => setMotif(undefined)}
              >
                <span aria-hidden="true">✤</span>Automatic
              </button>
              {options.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={motif === m}
                  onClick={() => setMotif(m)}
                >
                  {art(template, river, m)}
                  {names[m]}
                </button>
              ))}
            </div>
          </details>
        )}
        {error && (
          <p role="alert" className="studio-error">
            {error}
          </p>
        )}
        <footer>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit">Add celebration</button>
        </footer>
      </form>
    </dialog>
  );
}
