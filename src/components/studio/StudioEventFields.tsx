import { Button } from "@/components/ui/Button";
import { eventMotifs } from "@/lib/invitation-schema";
import type { DraftEvent } from "@/lib/studio/draft-fields";
import { StudioField } from "./StudioField";

export function StudioEventFields({
  event,
  index,
  eventLabel = "Ceremony",
  localDate,
  issues,
  disabled,
  update,
  updateDate,
  remove,
  details,
}: {
  event: DraftEvent;
  index: number;
  eventLabel?: "Ceremony" | "Event";
  localDate: string;
  issues: Record<string, string>;
  disabled: boolean;
  update: (patch: Partial<DraftEvent>) => void;
  updateDate: (value: string) => void;
  remove: () => void;
  details?: {
    localEnd: string;
    updateEnd: (value: string) => void;
    coordinateInput: string;
    updateCoordinates: (value: string) => void;
    motifLabels?: Partial<Record<(typeof eventMotifs)[number], string>>;
    order?: { moveUp?: () => void; moveDown?: () => void };
  };
}) {
  const n = index + 1;
  const prefix = `events.${index}`;
  const venue = event.venue ?? {};

  function changeVenue(key: "name" | "address", value: string) {
    const changed = (venue[key] ?? "").trim() !== value.trim();
    if (changed) details?.updateCoordinates("");
    update({
      ...(changed && details && { location: undefined }),
      venue: {
        ...(changed ? { name: venue.name, address: venue.address } : venue),
        [key]: value,
        mapsUrl: changed ? undefined : venue.mapsUrl,
      },
    });
  }

  return (
    <fieldset disabled={disabled} className="studio-events">
      <legend>
        {eventLabel} {n}
      </legend>
      <div className="studio-grid">
        <StudioField
          path={`${prefix}.title`}
          label={`${eventLabel} name`}
          value={event.title}
          onChange={(title) => update({ title })}
          issues={issues}
        />
        <StudioField
          path={`${prefix}.startsAt`}
          label="Date and time"
          type="datetime-local"
          value={localDate}
          onChange={updateDate}
          issues={issues}
        />
        {details && (
          <>
            <StudioField
              path={prefix + ".endsAt"}
              label="Event end (optional)"
              type="datetime-local"
              value={details.localEnd}
              onChange={details.updateEnd}
              issues={issues}
            />
            <label className="studio-field">
              Illustration
              <select
                value={
                  event.motif ?? (details.motifLabels ? "none" : "celebration")
                }
                onChange={(e) =>
                  update({
                    motif: eventMotifs.find(
                      (motif) => motif === e.target.value,
                    ),
                  })
                }
              >
                {eventMotifs
                  .filter(
                    (motif) =>
                      !details.motifLabels || details.motifLabels[motif],
                  )
                  .map((motif) => (
                    <option key={motif} value={motif}>
                      {details.motifLabels?.[motif] ??
                        motif.replaceAll("-", " ")}
                    </option>
                  ))}
              </select>
            </label>
          </>
        )}
        <StudioField
          path={prefix + ".venue.name"}
          label="Venue name"
          value={venue.name}
          onChange={(name) => changeVenue("name", name)}
          issues={issues}
        />
        <StudioField
          path={`${prefix}.venue.address`}
          label="Venue address"
          value={venue.address}
          onChange={(address) => changeVenue("address", address)}
          issues={issues}
        />
        <StudioField
          path={`${prefix}.venue.mapsUrl`}
          label="Map link"
          type="url"
          value={venue.mapsUrl}
          onChange={(mapsUrl) => update({ venue: { ...venue, mapsUrl } })}
          hint="Changing the venue name or address clears its map link."
          issues={issues}
        />
        {details && (
          <>
            <StudioField
              path={prefix + ".venue.coordinates"}
              label="Venue latitude, longitude"
              value={details.coordinateInput}
              onChange={details.updateCoordinates}
              issues={{
                ...issues,
                [prefix + ".venue.coordinates"]:
                  issues[prefix + ".venue.coordinates"] ??
                  issues[prefix + ".venue.coordinates.latitude"] ??
                  issues[prefix + ".venue.coordinates.longitude"],
              }}
            />
            <StudioField
              path={prefix + ".venue.placeId"}
              label="Google place ID"
              value={venue.placeId}
              onChange={(placeId) =>
                update({
                  venue: { ...venue, placeId: placeId.trim() || undefined },
                })
              }
              issues={issues}
            />
            <StudioField
              path={prefix + ".venue.arrivalNote"}
              label="Entrance or parking note"
              value={venue.arrivalNote}
              onChange={(arrivalNote) =>
                update({ venue: { ...venue, arrivalNote } })
              }
              issues={issues}
            />
          </>
        )}
        <StudioField
          path={prefix + ".location"}
          label="Location note"
          value={event.location}
          onChange={(location) => update({ location })}
          issues={issues}
        />
        <StudioField
          path={`${prefix}.dressCode`}
          label="Dress code"
          value={event.dressCode}
          onChange={(dressCode) => update({ dressCode })}
          issues={issues}
        />
      </div>
      <StudioField
        path={`${prefix}.description`}
        label={`${eventLabel} description`}
        multiline
        value={event.description}
        onChange={(description) => update({ description })}
        issues={issues}
      />
      <div className="flex flex-wrap gap-2">
        {details?.order && (
          <>
            <Button
              variant="ghost"
              disabled={!details.order.moveUp}
              onClick={details.order.moveUp}
              aria-label={"Move ceremony " + n + " up"}
            >
              Move up
            </Button>
            <Button
              variant="ghost"
              disabled={!details.order.moveDown}
              onClick={details.order.moveDown}
              aria-label={"Move ceremony " + n + " down"}
            >
              Move down
            </Button>
          </>
        )}
        <Button
          variant="ghost"
          aria-label={`Remove ${eventLabel.toLowerCase()} ${n}`}
          onClick={remove}
        >
          Remove {eventLabel.toLowerCase()}
        </Button>
      </div>
    </fieldset>
  );
}
