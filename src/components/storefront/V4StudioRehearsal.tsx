"use client";

import { useState } from "react";
import Image from "next/image";
import { resolveCoverPhoto } from "@/lib/cover-photo";
import { partnerSchema } from "@/lib/invitation-schema";
import Link from "next/link";
import { Cover } from "@/components/invitation/Cover";
import { shellDemoInvitation } from "@/templates/internal/demo-invitation";
import { V4Icon } from "./V4Icon";
import "@/templates/heirloom/heirloom.css";

const sample = shellDemoInvitation.couple;
const photo = resolveCoverPhoto(shellDemoInvitation.coverImage);

export function V4StudioRehearsal() {
  const [partnerOne, setPartnerOne] = useState(sample.partnerOne);
  const [partnerTwo, setPartnerTwo] = useState(sample.partnerTwo);
  const invitation = {
    ...shellDemoInvitation,
    couple: {
      ...sample,
      partnerOne: partnerSchema.safeParse(partnerOne).data ?? sample.partnerOne,
      partnerTwo: partnerSchema.safeParse(partnerTwo).data ?? sample.partnerTwo,
    },
  };
  return (
    <div className="yv4-studio-sample">
      <div
        className="yv4-rehearsal-phone"
        aria-label="Live fictional invitation preview"
      >
        {photo && (
          <noscript>
            <Image
              className="heirloom-cover__image"
              src={photo.src}
              alt={photo.alt}
              fill
              sizes="220px"
            />
          </noscript>
        )}
        <Cover invitation={invitation} nameHeading="h3" />
        <span className="yv4-preview-mark">YUGMA · DEMO</span>
      </div>
      <div className="yv4-rehearsal-editor">
        <p className="yv4-eyebrow">
          <V4Icon name="edit" size={15} /> Studio preview
        </p>
        <label>
          Your name
          <input
            value={partnerOne}
            onChange={(event) => setPartnerOne(event.currentTarget.value)}
            maxLength={80}
            autoComplete="off"
          />
        </label>
        <label>
          Partner’s name
          <input
            value={partnerTwo}
            onChange={(event) => setPartnerTwo(event.currentTarget.value)}
            maxLength={80}
            autoComplete="off"
          />
        </label>
        <button
          type="button"
          className="yv4-text-link"
          onClick={() => {
            setPartnerOne(sample.partnerOne);
            setPartnerTwo(sample.partnerTwo);
          }}
        >
          Reset sample
        </button>
        <Link
          className="yv4-text-link"
          href="/demo/afterglow?personalize=1#preview-editor"
        >
          Try more details <V4Icon name="external" size={15} />
        </Link>
      </div>
    </div>
  );
}
