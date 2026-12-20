"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { rsvpSubmissionSchema } from "@/lib/rsvp/contract";
import { sendInvitationRsvp } from "@/lib/rsvp/client";

export function MazhaRsvp({
  liveSlug,
  production = false,
}: {
  liveSlug?: string;
  production?: boolean;
}) {
  const group = useId();
  const name = useRef<HTMLInputElement>(null);
  const pending = useRef(false);
  const lastAttempt = useRef<{ key: string; id: string } | undefined>(
    undefined,
  );
  const [attending, setAttending] = useState<boolean>();
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || attending === undefined) return;
    const values = new FormData(event.currentTarget);
    const fields = {
      name: String(values.get("name") ?? ""),
      attendance: attending
        ? { status: "attending", guests: Number(values.get("guests")) }
        : { status: "declining" },
      message: String(values.get("message") ?? "").trim() || undefined,
    };
    const key = JSON.stringify(fields);
    const id =
      lastAttempt.current?.key === key
        ? lastAttempt.current.id
        : crypto.randomUUID();
    const parsed = rsvpSubmissionSchema.safeParse({ ...fields, requestId: id });
    if (!parsed.success) {
      setError("Check your name, guest count and message, then try again.");
      name.current?.focus();
      return;
    }
    if (!liveSlug) {
      setDone(true);
      return;
    }
    lastAttempt.current = { key, id };
    pending.current = true;
    setError("");
    setSending(true);
    try {
      const response = await sendInvitationRsvp(liveSlug, parsed.data);
      if (response.ok) setDone(true);
      else if (response.status === 404)
        setError("RSVP is unavailable for this invitation.");
      else if (response.status === 429)
        setError("RSVP is busy. Please try again in a moment.");
      else
        setError(
          "We couldn’t save your response. Please check it and try again.",
        );
    } catch {
      setError("We couldn’t confirm your response. Try again to safely retry.");
    } finally {
      pending.current = false;
      setSending(false);
    }
  }

  if (done)
    return (
      <p className="mazha-rsvp-success" role="status">
        {liveSlug
          ? "Thank you. Your reply has been shared with the hosts."
          : "Thank you. Your rehearsal response was not sent or saved."}
      </p>
    );

  return (
    <form
      className="mazha-rsvp"
      onSubmit={submit}
      autoComplete={liveSlug ? "on" : "off"}
    >
      <p className="mazha-rsvp-privacy">
        {liveSlug
          ? production
            ? "The hosts can read your reply."
            : "Test invitation. Use fictional details. The hosts can read your reply."
          : "Demo rehearsal. Use fictional details."}
      </p>
      <fieldset>
        <legend>Your response</legend>
        <div className="mazha-rsvp-options">
          <label className="mazha-rsvp-choice">
            <input
              type="radio"
              required
              name={group}
              checked={attending === true}
              onChange={() => setAttending(true)}
            />
            <span>Yes, I’ll be there</span>
          </label>
          <label className="mazha-rsvp-choice">
            <input
              type="radio"
              required
              name={group}
              checked={attending === false}
              onChange={() => setAttending(false)}
            />
            <span>Regretfully, I can’t make it</span>
          </label>
        </div>
      </fieldset>
      <div className="mazha-rsvp-fields">
        <label>
          Your name <input ref={name} name="name" required maxLength={100} />
        </label>
        {attending && (
          <label>
            Guests, including you
            <select name="guests">
              {[1, 2, 3, 4].map((number) => (
                <option key={number}>{number}</option>
              ))}
            </select>
          </label>
        )}
        <label className="mazha-rsvp-message">
          A note for the couple (optional)
          <textarea name="message" maxLength={300} rows={2} />
        </label>
      </div>
      {error && (
        <p className="mazha-rsvp-error" role="alert">
          {error}
        </p>
      )}
      <button type="submit" className="mazha-rsvp-send" disabled={sending}>
        {sending ? "Sending…" : liveSlug ? "Send RSVP" : "Try RSVP"}
      </button>
    </form>
  );
}
