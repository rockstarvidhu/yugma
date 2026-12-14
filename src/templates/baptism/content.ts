export const BAPTISM_ASSETS = "/templates/baptism";
export const BAPTISM_NAME = "Heaven's Petal";
export const BAPTISM_CATALOGUE_HREF = "/templates?theme=Baptism";
export const baptismDemoPortrait = {
  src: BAPTISM_ASSETS + "/photos/demo-baby.webp",
  alt: "Sample photo of a sleeping newborn from Kerala in an ivory wrap",
};
export const baptismDemoAlbum = [
  {
    src: BAPTISM_ASSETS + "/photos/demo-family.webp",
    alt: "The parents holding their newborn together",
  },
  {
    src: BAPTISM_ASSETS + "/photos/demo-mother.webp",
    alt: "The mother cradling her newborn by a window",
  },
  {
    src: BAPTISM_ASSETS + "/photos/demo-father.webp",
    alt: "The father looking down at his newborn",
  },
  {
    src: BAPTISM_ASSETS + "/photos/demo-hands.webp",
    alt: "The baby holding a parent's finger",
  },
];

export const baptismSoundtrack = {
  src: "/media/soundtracks/baptism-minnaminni.mp3",
  startOn: "open",
} as const;

export const BAPTISM_ID = "baptism";
export const BAPTISM_ALBUM_LIMIT = 4;
export const baptismCopyFields = [
  ["coverTitle", "Cover title", "Baptism invitation"],
  ["coverPrefix", "Line above the baby name", "of baby"],
  ["openLabel", "Open button", "Open invitation"],
  ["heroIntro", "Invitation introduction", "Join us for the"],
  ["heroTitle", "Invitation heading", "Baptism"],
  ["heroLine", "Line below the invitation heading", "of our son / daughter"],
  [
    "countdownComplete",
    "Message when the countdown ends",
    "God bless our little one",
  ],
  ["parentsKicker", "Line above the parents’ names", "With love from"],
  ["albumTitle", "Album heading", "Our Family"],
  ["directionsLabel", "Directions button", "Get directions"],
  ["thanksTitle", "Closing heading", "Thank you"],
  ["signoff", "Sign-off before the parents' names", "With love from"],
] as const;
