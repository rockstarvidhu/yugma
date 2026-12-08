import type { InvitationDraft } from "@/lib/invitation-schema";
import type { TemplateSoundtrack } from "@/templates/types";

export const noorReviewSoundtrack = {
  src: "/dev/noor-audio",
  localReview: true,
  startOn: "manual",
} as const satisfies TemplateSoundtrack;

export const noorDefaults = {
  bismillah: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
  verse: "وَجَعَلَ بَيْنَكُم مَّوَدَّةً وَرَحْمَةً",
  translation: "And He placed between you affection and mercy.",
  citation: "Qur’an · Ar-Rum 30:21 · Excerpt",
  formal: "نتشرف بدعوتكم لحضور عقد النكاح",
  blessing:
    "بَارَكَ اللَّهُ لَكُمَا وَبَارَكَ عَلَيْكُمَا وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ",
  blessingEnglish:
    "May Allah bless you both, bestow blessings upon you both, and unite you in goodness.",
  gratitude: "الحمد لله",
  showVerse: true,
  showBlessing: true,
} satisfies InvitationDraft["noor"];

export const noorDraftDefaults: InvitationDraft = {
  timeZone: "Asia/Kolkata",
  noor: noorDefaults,
  welcomeNote:
    "With the blessings of our families, we joyfully invite you to the",
  closingNote: "With love and prayers",
};
