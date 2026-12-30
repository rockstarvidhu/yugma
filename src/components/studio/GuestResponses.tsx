"use client";

import Link from "next/link";
import "./guest-book.css";
import { useState } from "react";
import type { listRsvps } from "@/lib/rsvp/store";

type Responses = Awaited<ReturnType<typeof listRsvps>>;
type Attendance = "all" | "attending" | "declined";
const modes: { id: Attendance; label: string }[] = [
  { id: "all", label: "All responses" },
  { id: "attending", label: "Attending" },
  { id: "declined", label: "Declined" },
];

export function GuestResponses({
  responses,
  manageHref,
}: {
  responses: Responses;
  manageHref?: string;
}) {
  const [query, setQuery] = useState("");
  const [attendance, setAttendance] = useState<Attendance>("all");
  const [page, setPage] = useState(0);
  const pageSize = 20;
  const [boardPage, setBoardPage] = useState(0);
  const notes = responses.filter((r) => r.message?.trim());
  const size = 6;
  const cards = notes.slice(boardPage * size, (boardPage + 1) * size);
  const attending = responses.filter(
    ({ guest_count }) => guest_count > 0,
  ).length;
  const guests = responses.reduce(
    (total, { guest_count }) => total + guest_count,
    0,
  );
  const declined = responses.length - attending;
  const visible = responses.filter(
    ({ guest_count, guest_name }) =>
      (attendance === "all" ||
        (attendance === "attending" ? guest_count > 0 : guest_count === 0)) &&
      guest_name.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()),
  );
  const shown = visible.slice(page * pageSize, (page + 1) * pageSize);
  return (
    <div className="guest-book">
      <dl className="guest-totals">
        <div>
          <dt>Guests attending</dt>
          <dd>{guests}</dd>
        </div>
        <div>
          <dt>Accepted replies</dt>
          <dd>{attending}</dd>
        </div>
        <div>
          <dt>Declined</dt>
          <dd>{declined}</dd>
        </div>
        <div>
          <dt>Messages</dt>
          <dd>{notes.length}</dd>
        </div>
      </dl>
      <section className="guest-ledger" aria-label="Guest list">
        <header>
          <h2>Guest list</h2>
          {manageHref && <Link href={manageHref}>Manage invitation ↗</Link>}
        </header>
        {responses.length > 0 && (
          <div className="ledger-controls">
            <label className="ledger-search">
              <span>Search guest names</span>
              <input
                type="search"
                placeholder="Search guest names"
                value={query}
                maxLength={120}
                onChange={(event) => {
                  setQuery(event.currentTarget.value);
                  setPage(0);
                }}
              />
            </label>
            <div
              role="group"
              aria-label="Attendance"
              className="ledger-filters"
            >
              {modes.map(({ id, label }) => (
                <button
                  className="yv4-button yv4-button--outline"
                  key={id}
                  type="button"
                  aria-pressed={attendance === id}
                  onClick={() => {
                    setAttendance(id);
                    setPage(0);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
        <p role="status">
          {responses.length === 0
            ? "No responses yet."
            : visible.length === 0
              ? "No responses match your filters."
              : `${visible.length} ${visible.length === 1 ? "response" : "responses"} shown`}
        </p>
        {visible.length > 0 && (
          <ul className="ledger-rows" role="list">
            {shown.map((response) => (
              <li key={responses.indexOf(response)} className="ledger-row">
                <div>
                  <strong>{response.guest_name}</strong>
                  <span
                    className="reply-status"
                    data-declined={!response.guest_count}
                  >
                    {response.guest_count
                      ? `${response.guest_count} attending`
                      : "Declined"}
                  </span>
                </div>
                <time dateTime={response.created_at}>
                  {new Date(response.created_at)
                    .toISOString()
                    .slice(0, 16)
                    .replace("T", " ")}{" "}
                  UTC
                </time>
                {response.message && (
                  <details>
                    <summary>Guest message</summary>
                    <p dir="auto">{response.message}</p>
                  </details>
                )}
              </li>
            ))}
          </ul>
        )}
        {visible.length > pageSize && (
          <nav className="ux-row-actions" aria-label="Response pages">
            <button
              type="button"
              className="yv4-button"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
            >
              Previous
            </button>
            <span>
              Page {page + 1} of {Math.ceil(visible.length / pageSize)}
            </span>
            <button
              type="button"
              className="yv4-button"
              disabled={(page + 1) * pageSize >= visible.length}
              onClick={() => setPage(page + 1)}
            >
              Next
            </button>
          </nav>
        )}
      </section>
      <section className="wishes" aria-labelledby="wish-title">
        <div className="wish-ornament" aria-hidden="true">
          ✧
        </div>
        <h2 id="wish-title" className={notes.length ? undefined : "wish-empty"}>
          Messages from <em>your loved ones</em>
          {!notes.length && (
            <>
              {" "}
              <br />
              will be here.
            </>
          )}
        </h2>
        {cards.length > 0 && (
          <div className="wish-grid">
            {cards.map((r, i) => (
              <blockquote key={boardPage * size + i} className="wish-note">
                <p dir="auto">{r.message}</p>
                <footer dir="auto">— {r.guest_name}</footer>
              </blockquote>
            ))}
          </div>
        )}
        {notes.length > size && (
          <nav aria-label="Message pages" className="wish-nav">
            <button
              disabled={!boardPage}
              onClick={() => setBoardPage(boardPage - 1)}
            >
              ← Newer
            </button>
            <span>
              {boardPage + 1} / {Math.ceil(notes.length / size)}
            </span>
            <button
              disabled={(boardPage + 1) * size >= notes.length}
              onClick={() => setBoardPage(boardPage + 1)}
            >
              Older →
            </button>
          </nav>
        )}
      </section>
    </div>
  );
}
