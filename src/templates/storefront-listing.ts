/** Presentation metadata only. Invitation content stays in the canonical schema. */
export type StorefrontTemplate = {
  templateId: string;
  name: string;
  description: string;
  features: readonly (readonly [string, string])[];
  paletteLabel: string;
  demoUrl: `/demo/${string}`;
  demoLabel?: string;
  personalizeUrl?:
    | `/demo/${string}/personalise#preview-editor`
    | `/demo/${string}?personalize=1#preview-editor`;
  preview: {
    src: string;
    alt: string;
    width: number;
    height: number;
    unoptimized?: boolean;
  };
  availability: "demo-available";
  price?: { currency: "INR"; billing: "one-time" };
};
