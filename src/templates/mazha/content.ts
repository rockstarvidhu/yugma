import type { TemplateSoundtrack } from "@/templates/types";

export const MAZHA_ID = "mazha";
export const MAZHA_NAME = "Mazha";
export const MAZHA_STUDIO_GALLERY_LIMIT = 5;

export const mazhaMotifLabels = {
  celebration: "Botanical sprig",
  none: "No illustration",
  haldi: "Brass bowl of turmeric",
  mehendi: "Terracotta henna cones",
  "wedding-rings": "Nilavilakku and kasavu",
  reception: "Antique brass lanterns",
} as const;

export const riverMotifLabels = {
  haldi: "Haldi · turmeric bowl",
  mehendi: "Mehendi · henna",
  "wedding-rings": "Wedding · nilavilakku",
  reception: "Reception · lanterns",
  sangeet: "Sangeet · drum",
  engagement: "Engagement · rings",
  "wedding-bells": "Wedding bells",
  "ceremony-arch": "Floral arch",
  "welcome-dinner": "Sadya",
  celebration: "Water lilies",
  none: "No illustration",
} as const;

export const mazhaReviewSoundtrack = {
  src: "/dev/mazha-audio",
  localReview: true,
  startOn: "open",
} as const satisfies TemplateSoundtrack;

export const mazhaDemoSoundtrack = {
  src: "/media/soundtracks/mazha-monsoon-study.m4a",
  startOn: "open",
} as const satisfies TemplateSoundtrack;
