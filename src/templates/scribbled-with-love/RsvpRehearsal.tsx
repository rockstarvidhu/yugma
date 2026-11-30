"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { art, Doodle } from "./art";

export function RsvpRehearsal({
  note,
  hosts,
  preview,
}: {
  note?: string;
  hosts?: readonly string[];
  preview: boolean;
}) {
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
    setOpen(false);
    setNameError(false);
    trigger.current?.focus();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = name.current?.value.trim();
    if (!input) {
      setNameError(true);
      if (nameError) name.current?.focus();
      return;
    }
    if (choice) setCompleted(true);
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
                  You’ve completed the RSVP rehearsal. Your response wasn’t sent
                  or saved.
                </p>
              ) : (
                <>
                  <p className="swl-rsvp-lead">
                    We’d love to know if you can join us!
                  </p>
                  <p className="swl-rsvp-notice">
                    Demo rehearsal. Use fictional details. Responses stay on
                    this page.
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
                      <textarea maxLength={300} rows={2} />
                    </label>
                    <button className="swl-oval" type="submit">
                      Try RSVP <span aria-hidden="true">→</span>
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
        {preview && (
          <button
            ref={trigger}
            type="button"
            className="swl-oval"
            aria-expanded={open}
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
