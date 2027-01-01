"use client";

import { eventLocality } from "../event-locality";
import { FamilyStory } from "../GuestDetails";
import { heroDetails } from "../ceremony";
import Image from "next/image";
import { InvitationOpening } from "@/invitations/renderer/InvitationOpening";
import { guestTracks } from "../guest-tracks";
import { useEffect, useId, useRef, useSyncExternalStore } from "react";
import type { InvitationImage, WeddingVenue } from "@/lib/invitation-schema";
import type { InvitationTemplateProps } from "@/templates/types";
import { draftMediaPath, privatePhotoId } from "@/lib/media/contract";
import { supportedMapLink, venueDirections } from "@/lib/venue-directions";
import { venueIdentity } from "@/lib/venue-identity";
import { formalWeddingDate, weddingTime } from "@/templates/mazha/dates";
import { MazhaRsvp } from "@/templates/mazha/MazhaRsvp";
import { NoorGallery, NoorPhoto } from "./NoorGallery";
import { NoorCountdown } from "./NoorCountdown";
import "./noor.css";
import { GlassStage, NoorLight } from "./NoorLight";
import "./opening-light.css";
import "./cinematic-light.css";

function Rule() {
  return (
    <span aria-hidden="true" className="nr-rule">
      ۞
    </span>
  );
}
function directions(venue: WeddingVenue) {
  return venueDirections({ ...venue, mapsUrl: supportedMapLink(venue.mapsUrl) })
    .link;
}
function privatePhoto(photo: InvitationImage | undefined, draftId?: string) {
  const id = privatePhotoId(photo?.src);
  if (photo && id && draftId)
    return { ...photo, src: draftMediaPath(draftId, id) };
}
const subscribeToHydration = () => () => {};
export function NoorInvitation({
  invitation,
  embedded,
  gestureSoundtrack = guestTracks.noor,
  privateDraftId,
  publishedCover,
  publishedGallery,
  liveRsvpSlug,
  demoPhotos,
  lightweightMotion,
  cinematic = true,
}: InvitationTemplateProps & {
  demoPhotos?: InvitationImage[];
  lightweightMotion?: boolean;
  cinematic?: boolean;
}) {
  const hydrated = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  const root = useRef<HTMLElement>(null);
  const targetId = useId();
  const { couple, events, timeZone, noor: settings = {}, hosts } = invitation;
  const hero = heroDetails("noor", invitation);
  const main = hero?.event;
  const date = main && formalWeddingDate(main.startsAt, timeZone);
  const english = (
    <>
      <bdi>{couple.partnerOne}</bdi> &amp; <bdi>{couple.partnerTwo}</bdi>
    </>
  );
  const arabic = [settings.partnerOneArabic, settings.partnerTwoArabic]
    .filter(Boolean)
    .join(" و");
  const verse = settings.showVerse !== false && Boolean(settings.verse);
  const photos =
    publishedGallery ??
    demoPhotos ??
    (invitation.gallery ?? []).flatMap(
      (photo) => privatePhoto(photo, privateDraftId) ?? [],
    );
  const venuePhoto =
    publishedCover ?? privatePhoto(invitation.coverImage, privateDraftId);
  const venues = new Map(
    events.map(({ venue }) => [
      JSON.stringify([
        venueIdentity(venue),
        venue.placeId,
        venue.coordinates?.latitude,
        venue.coordinates?.longitude,
      ]),
      venue,
    ]),
  );
  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const settle = () => {
      node.dataset.settled = "true";
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          (e.target as HTMLElement).dataset.visible = String(e.isIntersecting);
      },
      { threshold: 0.02 },
    );
    node
      .querySelectorAll(".nr-scene, .nr-dawn")
      .forEach((el) => observer.observe(el));
    window.addEventListener("scroll", settle, { passive: true, once: true });
    node.addEventListener("pointerdown", settle, { once: true });
    node.addEventListener("keydown", settle, { once: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", settle);
      node.removeEventListener("pointerdown", settle);
      node.removeEventListener("keydown", settle);
    };
  }, []);
  return (
    <article
      ref={root}
      className="noor"
      data-cinematic={cinematic ? "" : undefined}
      lang="en"
      dir="ltr"
      aria-label="Noor wedding invitation"
    >
      <InvitationOpening
        design="noor"
        couple={couple}
        embedded={embedded}
        soundtrack={
          invitation.music?.enabled === false ? undefined : gestureSoundtrack
        }
      />
      <NoorLight
        root={root}
        lightweight={lightweightMotion}
        cinematic={cinematic}
      />
      <header className="nr-scene nr-hero nr-dark">
        <picture className="nr-hero-art">
          <source
            media="(max-aspect-ratio: 4/5)"
            srcSet={
              cinematic
                ? "/templates/noor/films/hero-mobile.webp"
                : "/templates/noor/hero-compact.webp 780w, /templates/noor/hero-portrait.webp 941w"
            }
            sizes="100vw"
          />
          <img
            alt=""
            width="1672"
            height="941"
            fetchPriority="high"
            src={
              cinematic
                ? "/templates/noor/films/hero-desktop.webp"
                : "/templates/noor/hero-wide.webp"
            }
          />
        </picture>
        <div className="nr-awake-material" aria-hidden="true" />
        {cinematic && (
          <div
            className="nr-film-slot"
            data-optical-film="hero"
            aria-hidden="true"
          />
        )}
        <div className="nr-awake-air" aria-hidden="true">
          <i className="nr-awake-projection" />
          <i className="nr-awake-caustic" />
        </div>
        <div className="nr-edge" aria-hidden="true" />
        {!cinematic && <GlassStage />}
        <div className="nr-hero-copy">
          {settings.bismillah && (
            <p className="nr-bismillah" lang="ar" dir="rtl">
              {settings.bismillah}
            </p>
          )}
          <p className="nr-eyebrow">
            {main ? `The ${main.title} of` : "The wedding of"}
          </p>
          <h1>
            {arabic && (
              <span className="nr-names-ar" lang="ar" dir="rtl">
                {arabic}
              </span>
            )}
            <em>{english}</em>
          </h1>
          {hero && (
            <time className="nr-wedding-date" dateTime={hero.event.startsAt}>
              {hero.date}
            </time>
          )}
          <Rule />
        </div>
        <a
          className="nr-down"
          href={`#${targetId}`}
          aria-label={
            verse ? "Continue to the verse" : "Continue to the invitation"
          }
        >
          <span aria-hidden="true" />
        </a>
      </header>
      {!cinematic && (
        <div className="nr-dawn" aria-hidden="true">
          <i />
          <span className="nr-passage-surface">
            <span />
          </span>
        </div>
      )}
      {verse && (
        <section
          id={targetId}
          className="nr-scene nr-ivory nr-verse"
          aria-label="Wedding verse"
        >
          <div className="nr-inner">
            <Rule />
            <p className="nr-sacred" lang="ar" dir="rtl">
              {settings.verse}
            </p>
            {settings.translation && (
              <p className="nr-translation">{settings.translation}</p>
            )}
            {settings.citation && (
              <p className="nr-label">{settings.citation}</p>
            )}
          </div>
        </section>
      )}
      <section
        id={verse ? undefined : targetId}
        className="nr-scene nr-ivory nr-formal"
        aria-label="Formal invitation"
      >
        <div className="nr-inner">
          <Rule />
          {settings.formal && (
            <p className="nr-sacred" lang="ar" dir="rtl">
              {settings.formal}
            </p>
          )}
          {invitation.welcomeNote && (
            <p className="nr-families">{invitation.welcomeNote}</p>
          )}
          <p className="nr-eyebrow">{main?.title}</p>
          <h2>
            {arabic && (
              <span lang="ar" dir="rtl">
                {arabic}
              </span>
            )}
            {(["partnerOne", "partnerTwo"] as const).map((key) => {
              const parents = invitation.weddingStory?.[key]?.trim();
              return (
                <span className="nr-partner" key={key}>
                  {key === "partnerTwo" && (
                    <span className="nr-ampersand">&amp;</span>
                  )}
                  <em>
                    <bdi>{couple[key]}</bdi>
                  </em>
                  {parents && (
                    <span className="nr-parents" dir="auto">
                      {parents}
                    </span>
                  )}
                </span>
              );
            })}
          </h2>
          <FamilyStory invitation={invitation} inlineFamilies />
          {hosts?.length ? <p>{hosts.join(" · ")}</p> : null}
          <Rule />
        </div>
      </section>
      {photos.length > 0 && <NoorGallery photos={photos} />}
      <section
        id="nr-programme"
        aria-label="Wedding festivities"
        className="nr-events"
      >
        {events.map((e) => {
          const theme =
            e.motif === "mehendi"
              ? "emerald"
              : e.motif === "reception"
                ? "dark"
                : "ivory";
          const art =
            e.motif === "mehendi"
              ? "mehendi"
              : e.motif === "reception"
                ? "brass"
                : e.motif === "wedding-rings"
                  ? "blossoms"
                  : undefined;
          const local = formalWeddingDate(e.startsAt, timeZone);
          const area = eventLocality(e.venue);
          return (
            <section
              key={e.id}
              className={`nr-scene nr-event nr-${theme}`}
              aria-label={e.title}
            >
              <div className="nr-event-art">
                {art && (
                  <Image
                    unoptimized
                    alt=""
                    loading="lazy"
                    width="420"
                    height="340"
                    src={`/templates/noor/${art}.webp`}
                  />
                )}
              </div>
              <div className="nr-event-title">
                <Rule />
                <h2>
                  {e.arabicTitle && (
                    <span lang="ar" dir="rtl">
                      {e.arabicTitle}
                    </span>
                  )}
                  <em>{e.title}</em>
                </h2>
              </div>
              <div
                className="nr-event-meta"
                data-yg-main={e.id === hero?.event.id || undefined}
              >
                <p className="nr-event-place">{e.venue.name}</p>
                {area && <p>{area}</p>}
                {e.description && <p>{e.description}</p>}
                {e.dressCode && <p>{e.dressCode}</p>}
                <time dateTime={e.startsAt}>
                  {local.weekday}, {local.date}
                  <span>
                    {weddingTime(e.startsAt, timeZone)}
                    {e.endsAt && " – " + weddingTime(e.endsAt, timeZone)}
                  </span>
                </time>
                <a
                  className="nr-event-directions"
                  aria-label={"Get directions to " + e.title}
                  href={directions(e.venue)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Get directions <span aria-hidden="true">↗</span>
                </a>
              </div>
            </section>
          );
        })}
      </section>
      {main && date && (
        <NoorCountdown timestamp={main.startsAt} date={date.date} />
      )}
      <section
        className="nr-scene nr-ivory nr-venue"
        data-photo={Boolean(venuePhoto)}
        aria-label="Wedding venues"
      >
        <div className="nr-inner">
          <Rule />
          <h2>
            <span lang="ar" dir="rtl">
              مكان الزفاف
            </span>
            <em>The Wedding Venue</em>
          </h2>
          {Array.from(venues, ([key, v]) => {
            const area = eventLocality(v);
            return (
              <div key={key}>
                <h3>{v.name}</h3>
                {area && <address>{area}</address>}
                <a
                  className="nr-button"
                  aria-label={`Get directions to ${v.name}`}
                  href={directions(v)}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  Get directions <span aria-hidden="true">↗</span>
                </a>
              </div>
            );
          })}
          <Rule />
        </div>
        {venuePhoto && (
          <figure className="nr-venue-photo">
            <NoorPhoto photo={venuePhoto} />
          </figure>
        )}
      </section>
      {invitation.rsvp?.enabled && (
        <section
          className="nr-scene nr-ivory nr-rsvp"
          aria-labelledby="nr-rsvp-title"
        >
          <div className="nr-inner">
            <Rule />
            <h2 id="nr-rsvp-title">
              <span lang="ar" dir="rtl">
                يشرفنا حضوركم
              </span>
              <em>Your presence is our joy.</em>
            </h2>
            <fieldset
              className="nr-response"
              disabled={!hydrated}
              aria-label={liveRsvpSlug ? "RSVP" : "Rehearse an RSVP"}
            >
              <MazhaRsvp liveSlug={liveRsvpSlug} />
            </fieldset>
            <noscript>
              {liveRsvpSlug
                ? "Enable JavaScript to send your RSVP."
                : "Enable JavaScript to rehearse an RSVP. Replies stay private to this preview."}
            </noscript>
          </div>
        </section>
      )}
      <footer className="nr-scene nr-dark nr-farewell">
        <GlassStage />
        {!cinematic && <div className="nr-crossing" aria-hidden="true" />}
        <div className="nr-blessing">
          <Rule />
          {settings.showBlessing !== false && (
            <>
              {settings.blessing && (
                <p lang="ar" dir="rtl" className="nr-sacred">
                  {settings.blessing}
                </p>
              )}
              {settings.blessingEnglish && (
                <p className="nr-translation">{settings.blessingEnglish}</p>
              )}
            </>
          )}
        </div>
        <div className="nr-signature">
          {invitation.closingNote && (
            <p className="nr-label">{invitation.closingNote}</p>
          )}
          <h2>
            {arabic && (
              <span lang="ar" dir="rtl">
                {arabic}
              </span>
            )}
            <em>{english}</em>
          </h2>
          <Rule />
          {settings.gratitude && (
            <p className="nr-bismillah" dir="rtl" lang="ar">
              {settings.gratitude}
            </p>
          )}
        </div>
      </footer>
    </article>
  );
}
