type Row = {
  guest_name: string;
  guest_count: number;
  message: string | null;
  created_at: string;
};

function cell(value: string) {
  const safe = /^[\s\uFEFF]*[=+@-]|^[\t\r\n]/u.test(value)
    ? "'" + value
    : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function responsesCsv(rows: Row[]) {
  return (
    [
      "Guest,Attendance,Guest count,Message,Received at (UTC)",
      ...rows.map((row) =>
        [
          cell(row.guest_name),
          row.guest_count > 0 ? "Attending" : "Declined",
          String(row.guest_count),
          cell(row.message ?? ""),
          new Date(row.created_at).toISOString(),
        ].join(","),
      ),
    ].join("\r\n") + "\r\n"
  );
}
