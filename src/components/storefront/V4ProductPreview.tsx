import { TemplateCover } from "./TemplateCover";
import Image, { getImageProps } from "next/image";
import type { CSSProperties } from "react";
import { productEnvironment } from "./product-environments";
import type { StorefrontTemplate } from "@/templates/storefront-listing";

export function V4ProductPreview({
  id,
  preview,
}: {
  id: string;
  preview: StorefrontTemplate["preview"];
}) {
  const environment = productEnvironment(id);
  const mobileSource = environment.mobile
    ? getImageProps({
        src: environment.mobile,
        alt: "",
        fill: true,
        sizes: "100vw",
      }).props.srcSet
    : undefined;

  return (
    <div className="ux-preview-visual">
      <div
        className="ux-preview-stage"
        data-atmosphere={environment.kind}
        style={
          {
            "--environment-color": environment.color,
            "--environment-focus": environment.focus,
            "--environment-intensity": environment.intensity,
          } as CSSProperties
        }
      >
        {environment.src && (
          <picture className="ux-preview-background">
            {mobileSource && (
              <source
                media="(max-width: 680px)"
                srcSet={mobileSource}
                sizes="100vw"
              />
            )}
            <Image
              src={environment.src}
              loading="eager"
              alt=""
              fill
              sizes="(max-width: 850px) 100vw, 56vw"
            />
          </picture>
        )}
        <span className="ux-preview-light" aria-hidden="true" />
        <figure
          className="yv4-product-phone ux-preview-phone"
          style={{ viewTransitionName: "invitation-" + id }}
        >
          <TemplateCover
            id={id}
            preview={preview}
            phone
            sizes="(max-width: 680px) 62vw, 305px"
            priority
          />
        </figure>
      </div>
    </div>
  );
}
