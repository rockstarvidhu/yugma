import type { ReactNode } from "react";

const paths: Record<string, ReactNode> = {
  heart: <path d="M12 20 4 12a4.8 4.8 0 0 1 7-6l1 1 1-1a4.8 4.8 0 0 1 7 6Z" />,
  bag: <path d="M5 8h14l1 13H4L5 8Zm4 1V6a3 3 0 0 1 6 0v3" />,
  receipt: (
    <path d="M5 3h14v18l-2-1.5-2.5 1.5-2.5-1.5L9.5 21 7 19.5 5 21V3Zm4 5h6m-6 4h6" />
  ),
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 2v3m0 14v3m10-10h-3M5 12H2m17-7-2 2M7 17l-2 2m0-14 2 2m10 10 2 2" />
    </>
  ),
  help: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9 9a3 3 0 1 1 4 3l-1 1m0 3v.1" />
    </>
  ),
  exit: <path d="M12 4H5v16h7m-1-8h10m-4-4 4 4-4 4" />,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6" />,
  back: <path d="M20 12H5m6 6-6-6 6-6" />,
  external: <path d="M6 18 18 6M8 6h10v10" />,
  expand: <path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4" />,
  phone: <rect x="7" y="3" width="10" height="18" rx="2.5" />,
  laptop: (
    <path d="M5 16V6.5A1.5 1.5 0 0 1 6.5 5h11A1.5 1.5 0 0 1 19 6.5V16m-14 0-2 3h18l-2-3H5Z" />
  ),
  play: <path d="m9 5 11 7-11 7Z" />,
  pause: <path d="M9 5v14m6-14v14" />,
  menu: <path d="M4 6h16M4 12h16M4 18h16" />,
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6" />
      <path d="m15 15 5 5" />
    </>
  ),
  filters: <path d="M3 6h18M7 3v6M3 12h18m-5-3v6M3 18h18m-10-3v6" />,
  check: <path d="m5 12 4 4 10-10" />,
  account: (
    <>
      <circle cx="12" cy="8" r="3.25" />
      <path d="M5 20v-1a7 7 0 0 1 14 0v1" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M7 3v4m10-4v4M3 10h18" />
    </>
  ),
  layers: (
    <>
      <path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5" />
    </>
  ),
  photo: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <circle cx="8" cy="8" r="1.6" />
      <path d="m3 18 6-6 4 4 3-3 5 5" />
    </>
  ),
  pin: (
    <>
      <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  share: (
    <>
      <circle cx="5" cy="12" r="2.5" />
      <circle cx="19" cy="5" r="2.5" />
      <circle cx="19" cy="19" r="2.5" />
      <path d="m7 11 9-5M7 13l9 5" />
    </>
  ),
  edit: (
    <>
      <path d="m14 6 4 4M4 20l1-5L16 4a2.8 2.8 0 0 1 4 4L9 19l-5 1Z" />
    </>
  ),
  users: (
    <>
      <circle cx="9" cy="7" r="3" />
      <path d="M3 20v-3a6 6 0 0 1 12 0v3m2-15a3 3 0 0 1 0 6m0 3a5 5 0 0 1 4 5" />
    </>
  ),
};

export function V4Icon({
  name,
  size = 20,
}: {
  name: keyof typeof paths;
  size?: number;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
