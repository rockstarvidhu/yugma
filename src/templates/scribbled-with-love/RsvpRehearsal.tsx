"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { rsvpPath, type RsvpSubmission } from "@/lib/rsvp/contract";
import { art, Doodle } from "./art";

export function RsvpRehearsal({
  note,
  hosts,
  preview,
  liveSlug,
}: {
  note?: string;
  hosts?: readonly string[];
  preview: boolean;
  liveSlug?: string;
}) {
  const live = !preview && liveSlug;
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState("");
  const attempt = useRef<{ data: string; id: string } | null>(null);
  const inFlight = useRef(false);
  const [open, setOpen] = useState(false);
  const [choice, setChoice] = useState<"attending" | "declining">();
  const [count, setCount] = useState(1);
  const [completed, setCompleted] = useState(false);
  const [nameError, setNameError] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const envelope = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLInputElement>(null);
  const panel = useId();
  const nameHint = useId();

  useEffect(() => {
    if (!open) return;
    heading.current?.focus({ preventScroll: true });
    if (!completed) {
      envelope.current?.scrollIntoView?.({
        block: "start",
        behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)")
          .matches
          ? "instant"
          : "smooth",
      });
    }
  }, [open, completed]);
  useEffect(() => {
    if (nameError) name.current?.focus();
  }, [nameError]);

  function close() {
    if (inFlight.current) return;
    setFailure("");
    setOpen(false);
    setNameError(false);
    trigger.current?.focus();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const input = name.current?.value.trim();
    if (!input) {
      setNameError(true);
      if (nameError) name.current?.focus();
      return;
    }
    if (!choice) return;
    if (!live) {
      if (preview) setCompleted(true);
      return;
    }
    const message = String(
      new FormData(event.currentTarget).get("message") ?? "",
    ).trim();
    const fields: Omit<RsvpSubmission, "requestId"> = {
      name: input,
      attendance:
        choice === "attending"
          ? { status: choice, guests: count }
          : { status: choice },
      message: message || undefined,
    };
    const data = JSON.stringify(fields);
    if (attempt.current?.data !== data)
      attempt.current = { data, id: crypto.randomUUID() };
    inFlight.current = true;
    setSending(true);
    setFailure("");
    try {
      const response = await fetch(rsvpPath(live), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, requestId: attempt.current.id }),
        signal: AbortSignal.timeout(12000),
      });
      if (response.ok) setCompleted(true);
      else if (response.status === 404)
        setFailure("RSVP is unavailable for this invitation.");
      else if (response.status === 429)
        setFailure("RSVP is busy. Please try again in a moment.");
      else
        setFailure(
          "We couldn’t save your response. Please check it and try again.",
        );
    } catch {
      setFailure(
        "We couldn’t confirm your response. Try again to safely retry.",
      );
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  }

  return (
    <section
      className="swl-scene swl-closing"
      aria-label="Closing and RSVP"
      data-swl-scene="closing"
      data-swl-reveal
    >
      <div className="swl-closing-inner">
        <div
          className="swl-envelope"
          ref={envelope}
          data-open={open ? "" : undefined}
        >
          <div className="swl-envelope-art" aria-hidden="true">
            {["back-pocket", "flap-open", "front-pocket", "flap-closed"].map(
              (layer) => (
                <span
                  key={layer}
                  className={`swl-envelope-${layer}`}
                  style={{
                    backgroundImage: `url(${art}/v2/envelope/${layer}.svg)`,
                  }}
                />
              ),
            )}
            <span
              className="swl-envelope-seal"
              style={{ backgroundImage: `url(${art}/v2/ink/heart-small.png)` }}
            />
          </div>
          {open && (
            <div
              id={panel}
              className="swl-response"
              onFocusCapture={(event) => {
                if (
                  event.target !== heading.current &&
                  event.target.matches(":focus-visible")
                )
                  event.currentTarget.dataset.letterReady = "";
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape" && !event.defaultPrevented) close();
              }}
            >
              <Doodle name="washi-tape" className="swl-tape" />
              <button
                type="button"
                className="swl-close"
                aria-label="Close RSVP"
                onClick={close}
                disabled={sending}
              >
                ×
              </button>
              <h3
                ref={heading}
                tabIndex={-1}
                className="swl-script swl-underlined"
              >
                {completed ? "Thank you!" : "RSVP"}
              </h3>
              {completed ? (
                <p role="status">
                  {live
                    ? "Your response has been shared with the hosts."
                    : "You’ve completed the RSVP rehearsal. Your response wasn’t sent or saved."}
                </p>
              ) : (
                <>
                  <p className="swl-rsvp-lead">
                    We’d love to know if you can join us!
                  </p>
                  <p className="swl-rsvp-notice">
                    {live
                      ? "Test invitation. Only use fictional details. The hosts can read your reply."
                      : "Demo rehearsal. Use fictional details. Responses stay on this page."}
                  </p>
                  <form
                    className="swl-response-form"
                    onSubmit={submit}
                    autoComplete="off"
                  >
                    <label>
                      Your Name{" "}
                      <input
                        ref={name}
                        required
                        maxLength={100}
                        aria-invalid={nameError || undefined}
                        aria-describedby={nameError ? nameHint : undefined}
                        onChange={() => setNameError(false)}
                      />
                    </label>
                    {nameError && (
                      <p id={nameHint} role="alert">
                        Enter a name to continue.
                      </p>
                    )}
                    <fieldset>
                      <legend>Will you be there?</legend>
                      <div className="swl-choices">
                        <label>
                          <input
                            required
                            type="radio"
                            name={`${panel}-attendance`}
                            checked={choice === "attending"}
                            onChange={() => setChoice("attending")}
                          />{" "}
                          I’m Attending!
                        </label>
                        <label>
                          <input
                            required
                            type="radio"
                            name={`${panel}-attendance`}
                            checked={choice === "declining"}
                            onChange={() => {
                              setChoice("declining");
                              setCount(1);
                            }}
                          />{" "}
                          Unable to Attend
                        </label>
                      </div>
                    </fieldset>
                    {choice === "attending" && (
                      <label className="swl-guest-count">
                        Guests, including you
                        <select
                          value={count}
                          onChange={(event) =>
                            setCount(Number(event.target.value))
                          }
                        >
                          {[1, 2, 3, 4].map((number) => (
                            <option key={number}>{number}</option>
                          ))}
                        </select>
                      </label>
                    )}
                    <label>
                      A little note for us… (optional)
                      <textarea name="message" maxLength={300} rows={2} />
                    </label>
                    {failure && <p role="alert">{failure}</p>}
                    <button
                      className="swl-oval"
                      type="submit"
                      disabled={sending}
                    >
                      {sending ? "Sending…" : live ? "Send RSVP" : "Try RSVP"}{" "}
                      <span aria-hidden="true">→</span>
                    </button>
                  </form>
                </>
              )}
            </div>
          )}
        </div>
        <h2 className="swl-script swl-underlined">Join Us!</h2>
        {note && <p className="swl-closing-note">{note}</p>}
        {hosts?.length ? (
          <p className="swl-hosts">{hosts.join(" · ")}</p>
        ) : null}
        {(preview || live) && (
          <button
            ref={trigger}
            type="button"
            className="swl-oval"
            aria-expanded={open}
            disabled={sending}
            aria-controls={open ? panel : undefined}
            onClick={() => (open ? close() : setOpen(true))}
          >
            RSVP <span aria-hidden="true">→</span>
          </button>
        )}
        <Doodle name="flowers" className="swl-flowers" />
      </div>
    </section>
  );
}
