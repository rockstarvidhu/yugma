// Read a time-bounded stream of Production JSON logs. Never echo raw log data.
import { createInterface } from "node:readline";
import { readFileSync } from "node:fs";
const schedules = JSON.parse(
  readFileSync(
    new URL("../docs/platform/deferred-schedules.json", import.meta.url),
    "utf8",
  ),
).crons;
const known = new Set(schedules.map((x) => x.path.split("/").pop()));
const expected = new Set(process.argv.slice(2));
if (!expected.size || [...expected].some((job) => !known.has(job))) {
  console.error("Specify approved job names only.");
  process.exit(2);
}
const now = Date.now(),
  success = new Set(),
  failed = new Set();
for await (const line of createInterface({ input: process.stdin })) {
  let entry;
  try {
    entry = JSON.parse(line);
    if (typeof entry?.message === "string") entry = JSON.parse(entry.message);
  } catch {
    continue;
  }
  if (
    entry?.event !== "yugma.job" ||
    !expected.has(entry.job) ||
    !Number.isSafeInteger(entry.at) ||
    entry.at > now ||
    now - entry.at > 15 * 60000
  )
    continue;
  if (entry.status === 200) success.add(entry.job);
  else failed.add(entry.job);
}
for (const job of expected) {
  const status = failed.has(job)
    ? "failure"
    : success.has(job)
      ? "healthy"
      : "missing";
  console.log(job, status);
  if (status !== "healthy") process.exitCode = 1;
}
