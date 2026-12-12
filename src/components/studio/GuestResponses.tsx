"use client";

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
  test = false,
}: {
  responses: Responses;
  test?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [attendance, setAttendance] = useState<Attendance>("all");
  const [page, setPage] = useState(0);
  const pageSize = 20;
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
    <div className="studio-response-view">
      {test && <p>Test responses only.</p>}
      <dl className="studio-response-counts">
        <div>
          <dt>Attending responses</dt>
          <dd>{attending}</dd>
        </div>
        <div>
          <dt>Total guests</dt>
          <dd>{guests}</dd>
        </div>
        <div>
          <dt>Declined</dt>
          <dd>{declined}</dd>
        </div>
      </dl>
      {responses.length > 0 && (
        <div className="studio-response-controls">
          <label className="studio-field">
            <span>Search guest names</span>
            <input
              type="search"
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
            className="studio-response-pills"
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
        <ul className="studio-response-list" role="list">
          {shown.map((response) => (
            <li key={responses.indexOf(response)} className="studio-panel">
              <div>
                <strong>{response.guest_name}</strong>
                <span className="studio-badge">
                  {response.guest_count
                    ? `${response.guest_count} attending`
                    : "Declined"}
                </span>
              </div>
              <time dateTime={response.created_at}>
                {new Intl.DateTimeFormat("en-IN", {
                  dateStyle: "medium",
                  timeStyle: "short",
                  timeZone: "UTC",
                }).format(new Date(response.created_at))}{" "}
                UTC
              </time>
              {response.message && (
                <details>
                  <summary>Guest message</summary>
                  <p>{response.message}</p>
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
    </div>
  );
}
