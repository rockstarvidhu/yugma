type Atmosphere = {
  src?: string;
  mobile?: string;
  focus: string;
  color: string;
  kind: "rain" | "amber" | "paper" | "leaves" | "velvet";
  intensity: number;
};

const environments: Record<string, Atmosphere> = {
  kalyani: {
    src: "/invitations/encore/sealed.webp",
    focus: "50% 50%",
    color: "#370914",
    kind: "velvet",
    intensity: 0.34,
  },
  "after-hours": {
    src: "/after-hours/street.webp",
    focus: "50% 50%",
    color: "#100e0a",
    kind: "velvet",
    intensity: 0.13,
  },
  "under-the-same-sky": {
    src: "/under-the-same-sky/night.webp",
    focus: "50% 95%",
    color: "#112343",
    kind: "velvet",
    intensity: 0.14,
  },
  "wedding-issue": {
    src: "/wedding-issue/cover.webp",
    focus: "50% 45%",
    color: "#e3d0b3",
    kind: "paper",
    intensity: 0.18,
  },
  "contact-sheet": {
    src: "/contact-sheet/4.webp",
    focus: "50% 35%",
    color: "#ede0c8",
    kind: "paper",
    intensity: 0.18,
  },
  "all-of-us": {
    src: "/all-of-us/4.webp",
    focus: "50% 38%",
    color: "#380e16",
    kind: "velvet",
    intensity: 0.22,
  },
  mazha: {
    src: "/invitations/mazha/hero-backwater-landscape.webp",
    focus: "50% 58%",
    color: "#596d58",
    kind: "rain",
    intensity: 0.21,
  },
  noor: {
    src: "/templates/noor/hero-wide.webp",
    mobile: "/templates/noor/hero-compact.webp",
    focus: "50% 45%",
    color: "#302116",
    kind: "amber",
    intensity: 0.46,
  },
  "scribbled-with-love": {
    src: "/invitations/scribbled-with-love/v2/paper-fine.webp",
    focus: "50% 50%",
    color: "#ede0ca",
    kind: "paper",
    intensity: 0.23,
  },
  nayanakavya: {
    src: "/templates/entre-nous/backgrounds/hero-sunlit-plaster-wide.webp",
    focus: "36% 65%",
    color: "#e2bd91",
    kind: "leaves",
    intensity: 0.27,
  },
  "vow-in-velvet": {
    src: "/templates/vow-in-velvet/paper/burgundy-paper.webp",
    focus: "50% 50%",
    color: "#561d25",
    kind: "velvet",
    intensity: 0.34,
  },
  "the-terrace": {
    src: "/templates/the-terrace/kochi-cover-wide.webp",
    focus: "55% 54%",
    color: "#6c7051",
    kind: "leaves",
    intensity: 0.34,
  },
  "temple-vows": {
    src: "/templates/temple-vows/garden.png",
    focus: "50% 74%",
    color: "#e2c794",
    kind: "amber",
    intensity: 0.2,
  },
};

export function productEnvironment(id: string): Atmosphere {
  return (
    environments[id] ?? {
      focus: "50% 50%",
      color: "#dedbc9",
      kind: "paper",
      intensity: 0.18,
    }
  );
}
