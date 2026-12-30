import { Button } from "@/components/ui/Button";
import { eventMotifs, type Couple } from "@/lib/invitation-schema";
import type { DraftEvent } from "@/lib/studio/draft-fields";
import { WeddingInput } from "./WeddingWindow";
import { StudioField } from "./StudioField";

export function StudioEventFields({
  quickZone,
  flow,
  photo,
  event,
  index,
  eventLabel = "Ceremony",
  arabicTitleEnabled = false,
  localDate,
  issues,
  disabled,
  update,
  updateDate,
  remove,
  details,
  order,
}: {
  quickZone?: string;
  flow?: {
    couple: Partial<Couple>;
    change: (patch: Partial<Couple>) => void;
    celebrations: React.ReactNode;
    cityRequired: boolean;
  };
  photo?: React.ReactNode;
  event: DraftEvent;
  arabicTitleEnabled?: boolean;
  index: number;
  eventLabel?: "Ceremony" | "Event" | "Event flow";
  localDate: string;
  issues: Record<string, string>;
  disabled: boolean;
  update: (patch: Partial<DraftEvent>) => void;
  updateDate: (value: string) => void;
  remove?: () => void;
  order?: { moveUp?: () => void; moveDown?: () => void };
  details?: {
    localEnd: string;
    updateEnd: (value: string) => void;
    coordinateInput: string;
    updateCoordinates: (value: string) => void;
    motifLabels?: Partial<Record<(typeof eventMotifs)[number], string>>;
  };
}) {
  const [date = "", time = ""] = localDate.split("T");
  const n = index + 1;
  const prefix = `events.${index}`;
  const orderLabel = eventLabel === "Event flow" ? "event flow" : "ceremony";
  const venue = event.venue ?? {};

  function changeVenue(key: "name" | "address", value: string) {
    const changed = (venue[key] ?? "").trim() !== value.trim();
    if (changed) details?.updateCoordinates("");
    update({
      ...(changed && details && !flow && { location: undefined }),
      venue: {
        ...(changed
          ? {
              name: venue.name,
              address: venue.address,
              city: venue.city,
              arrivalNote: venue.arrivalNote,
              pending: venue.pending,
            }
          : venue),
        [key]: value,
        mapsUrl: changed ? undefined : venue.mapsUrl,
      },
    });
  }

  const dateError =
    issues[prefix + ".date"] ??
    (date ? issues[prefix + ".startsAt"] : undefined);
  const timeError = issues[prefix + ".time"];
  const dateInput = (
    <label className="studio-field">
      Date
      <WeddingInput
        type="date"
        required
        aria-label="Date"
        id={"studio-events-" + index + "-date"}
        aria-invalid={!!dateError}
        aria-describedby={dateError ? prefix + "-date-error" : undefined}
        name={"date-" + event.id}
        value={date}
        onChange={(e) =>
          updateDate(e.target.value || time ? e.target.value + "T" + time : "")
        }
      />{" "}
      {dateError && (
        <span
          className={
            dateError === "Please fill in this field."
              ? "sr-only"
              : "studio-error text-sm"
          }
          id={prefix + "-date-error"}
        >
          {dateError}
        </span>
      )}
    </label>
  );
  const timeInput = (
    <label className="studio-field">
      Time ({quickZone === "Asia/Kolkata" ? "IST" : quickZone})
      <input
        type="time"
        required
        aria-label={
          quickZone === "Asia/Kolkata"
            ? "Time (IST)"
            : "Time (" + quickZone + ")"
        }
        id={"studio-events-" + index + "-time"}
        aria-invalid={!!timeError}
        aria-describedby={timeError ? prefix + "-time-error" : undefined}
        value={time.slice(0, 5)}
        onChange={(e) =>
          updateDate(date || e.target.value ? date + "T" + e.target.value : "")
        }
      />{" "}
      {timeError && (
        <span
          className={
            timeError === "Please fill in this field."
              ? "sr-only"
              : "studio-error text-sm"
          }
          id={prefix + "-time-error"}
        >
          {timeError}
        </span>
      )}
    </label>
  );
  const venueExtras = details && (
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
        onChange={(arrivalNote) => update({ venue: { ...venue, arrivalNote } })}
        issues={issues}
      />
    </>
  );
  if (flow) {
    const { couple, change } = flow;
    return (
      <fieldset
        disabled={disabled}
        className="studio-events"
        data-main-event="true"
      >
        <h3 className="font-editorial text-2xl">Hero</h3>
        {dateInput}
        <div className="personal-date">
          <StudioField
            path={prefix + ".venue.name"}
            label="Venue name"
            value={venue.name}
            onChange={(v) => changeVenue("name", v)}
            issues={issues}
          />
          <StudioField
            path={prefix + ".venue.city"}
            label={
              flow.cityRequired
                ? "City / location"
                : "City / location (optional)"
            }
            required={flow.cityRequired}
            value={venue.city}
            onChange={(city) => update({ venue: { ...venue, city } })}
            issues={issues}
          />
        </div>
        <h3 className="font-editorial text-2xl">Our Story</h3>
        <label className="studio-field">
          First name shown
          <select
            value={couple.brideSecond ? "groom" : "bride"}
            onChange={(e) =>
              change({ brideSecond: e.target.value === "groom" })
            }
          >
            <option value="bride">Bride first</option>
            <option value="groom">Groom first</option>
          </select>
        </label>
        <div className="personal-date">
          {(["partnerOne", "partnerTwo"] as const).map((key, i) => {
            const bride = i === (couple.brideSecond ? 1 : 0),
              role = bride ? "Bride" : "Groom",
              parent = bride ? "brideParent" : "groomParent",
              late = bride ? "brideLate" : "groomLate";
            return (
              <div key={key} className="ux-field-stack">
                <StudioField
                  path={"couple." + key}
                  label={role + "’s name"}
                  value={couple[key]}
                  onChange={(v) => change({ [key]: v })}
                  issues={issues}
                />
                <StudioField
                  path={"couple." + parent}
                  label={(bride ? "D/O" : "S/O") + " – Parent (optional)"}
                  value={couple[parent]}
                  onChange={(v) =>
                    change({
                      [parent]: v,
                      ...(!v.trim() && { [late]: undefined }),
                    })
                  }
                  issues={issues}
                />
                {couple[parent]?.trim() && (
                  <label className="personal-map-toggle">
                    <input
                      type="checkbox"
                      aria-label={role + "’s parent is late"}
                      checked={!!couple[late]}
                      onChange={(e) => change({ [late]: e.target.checked })}
                    />
                    Late (optional)
                  </label>
                )}
              </div>
            );
          })}
        </div>
        <h3 className="font-editorial text-2xl">Event Flow</h3>
        <div className="personal-date">
          <StudioField
            path={prefix + ".title"}
            label="Wedding event name"
            value={event.title}
            onChange={(title) => update({ title })}
            issues={issues}
          />
          {timeInput}
        </div>
        <StudioField
          path={prefix + ".description"}
          label="Event description (optional)"
          multiline
          value={event.description}
          onChange={(description) => update({ description })}
          issues={issues}
        />
        {flow.celebrations}
        <h3 className="font-editorial text-2xl">Wedding Venue</h3>
        {venue.name && (
          <p>{[venue.name, venue.city].filter(Boolean).join(", ")}</p>
        )}
        <StudioField
          path={prefix + ".venue.address"}
          label="Venue address"
          multiline
          value={venue.address}
          onChange={(v) => changeVenue("address", v)}
          issues={issues}
        />
        <div className="personal-map">
          {!venue.mapsUrl && !issues[prefix + ".venue.mapsUrl"] && (
            <label className="personal-map-toggle">
              <input type="checkbox" />
              Add Google Maps link <span>(optional)</span>
            </label>
          )}
          <StudioField
            path={prefix + ".venue.mapsUrl"}
            label="Map link"
            type="url"
            value={venue.mapsUrl}
            onChange={(mapsUrl) => update({ venue: { ...venue, mapsUrl } })}
            hint="Changing the venue name or address clears its map link."
            issues={issues}
          />
        </div>
        {venueExtras && (
          <details>
            <summary>More venue details (optional)</summary>
            <div className="ux-field-stack">{venueExtras}</div>
          </details>
        )}
      </fieldset>
    );
  }
  return (
    <fieldset
      disabled={disabled}
      className="studio-events"
      data-main-event={!!quickZone}
    >
      <legend>
        {eventLabel} {n}
      </legend>
      {quickZone && (
        <div className="personal-date">
          {dateInput}
          {timeInput}
        </div>
      )}
      <div className="studio-grid">
        <div className="ux-field-stack" data-ceremony-only>
          <StudioField
            path={`${prefix}.title`}
            label={`${eventLabel} name`}
            value={event.title}
            onChange={(title) => update({ title })}
            issues={issues}
          />
          {arabicTitleEnabled && (
            <StudioField
              path={prefix + ".arabicTitle"}
              label="Arabic ceremony name"
              value={event.arabicTitle}
              onChange={(arabicTitle) => update({ arabicTitle })}
              issues={issues}
            />
          )}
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
                  value={event.motif ?? "celebration"}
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
        </div>
        <div className="ux-field-stack" data-venue-only>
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
          <div className="personal-map">
            {quickZone &&
              !venue.mapsUrl &&
              !issues[prefix + ".venue.mapsUrl"] && (
                <label className="personal-map-toggle">
                  <input type="checkbox" />
                  Add Google Maps link <span>(optional)</span>
                </label>
              )}
            <StudioField
              path={`${prefix}.venue.mapsUrl`}
              label="Map link"
              type="url"
              value={venue.mapsUrl}
              onChange={(mapsUrl) => update({ venue: { ...venue, mapsUrl } })}
              hint="Changing the venue name or address clears its map link."
              issues={issues}
            />
          </div>
          {venueExtras}
          <StudioField
            path={prefix + ".location"}
            label="Location note"
            value={event.location}
            onChange={(location) => update({ location })}
            issues={issues}
          />
        </div>
        <div className="ux-field-stack" data-ceremony-only>
          <StudioField
            path={`${prefix}.dressCode`}
            label="Dress code"
            value={event.dressCode}
            onChange={(dressCode) => update({ dressCode })}
            issues={issues}
          />
        </div>
      </div>
      <div className="ux-field-stack" data-ceremony-only>
        <StudioField
          path={`${prefix}.description`}
          label={`${eventLabel} description`}
          multiline
          value={event.description}
          onChange={(description) => update({ description })}
          issues={issues}
        />
        {photo}
        <div className="flex flex-wrap gap-2">
          {order && (
            <>
              <Button
                variant="ghost"
                disabled={!order.moveUp}
                onClick={order.moveUp}
                aria-label={`Move ${orderLabel} ${n} up`}
              >
                Move up
              </Button>
              <Button
                variant="ghost"
                disabled={!order.moveDown}
                onClick={order.moveDown}
                aria-label={`Move ${orderLabel} ${n} down`}
              >
                Move down
              </Button>
            </>
          )}
          {remove && (
            <Button
              variant="ghost"
              aria-label={`Remove ${eventLabel.toLowerCase()} ${n}`}
              onClick={remove}
            >
              Remove {eventLabel.toLowerCase()}
            </Button>
          )}
        </div>
      </div>
    </fieldset>
  );
}
