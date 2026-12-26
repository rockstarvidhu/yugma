import { renderHeroBanner } from "./HeroBanner";
import Image from "next/image";

type CoverSource = {
  src: string;
  alt?: string;
  width: number;
  height: number;
  unoptimized?: boolean;
};
type Props = {
  id: string;
  preview: CoverSource;
  sizes: string;
  hero?: boolean;
  useListingArt?: boolean;
  priority?: boolean;
};

const mazha = "/invitations/mazha";
const scribbled = "/invitations/scribbled-with-love";

function Layer({
  src,
  name,
  priority,
  sizes,
}: {
  src: string;
  name: string;
  priority?: boolean;
  sizes: string;
}) {
  return (
    <Image
      src={src}
      alt=""
      fill
      sizes={sizes}
      className={name}
      loading={priority ? "eager" : undefined}
    />
  );
}

export function TemplateCover({
  id,
  preview,
  sizes,
  hero,
  priority,
  useListingArt,
}: Props) {
  const banner = !hero && renderHeroBanner({ id, sizes, priority });
  if (banner)
    return (
      <div
        className="yv4-cover-art"
        data-artwork={id}
        role="img"
        aria-label={preview.alt}
      >
        {banner}
      </div>
    );
  const art = id === "mazha" || id === "noor" || id === "scribbled-with-love";
  return (
    <div
      className="yv4-cover-art"
      data-artwork={id}
      data-hero={hero || undefined}
      role={art && !hero ? "img" : undefined}
      aria-label={art && !hero ? preview.alt : undefined}
    >
      {id === "mazha" && useListingArt ? (
        <Layer
          src={preview.src}
          name="yv4-art-base"
          sizes={sizes}
          priority={priority}
        />
      ) : id === "mazha" ? (
        <>
          <Layer
            src={mazha + "/hero-backwater-landscape.webp"}
            name="yv4-art-base"
            sizes={sizes}
            priority={priority}
          />
          <Layer
            src={mazha + "/umbrella-canopy-fallback.webp"}
            name="yv4-mazha-canopy"
            sizes="280px"
            priority={priority}
          />
          <Layer
            src={mazha + "/couple-original-cutout.png"}
            name="yv4-mazha-couple"
            sizes="220px"
            priority={priority}
          />
          <Layer
            src={mazha + "/leafy-sprig.webp"}
            name="yv4-mazha-leaves"
            sizes="190px"
          />
          {hero && (
            <>
              <span className="hp-lake-ring" aria-hidden="true" />
              <span className="hp-lake-ring" aria-hidden="true" />
              <span className="yv4-art-title">
                <i>Mazha</i> <small lang="ml">മഴ</small>
              </span>
            </>
          )}
        </>
      ) : id === "scribbled-with-love" ? (
        <>
          <Layer
            src={scribbled + "/v2/paper-fine.webp"}
            name="yv4-art-base"
            sizes={sizes}
          />
          <div className="yv4-scribbled-photo">
            <Layer
              src={scribbled + "/v3.1/photos/gallery-02-travel.webp"}
              name="yv4-art-base"
              sizes="200px"
            />
          </div>
          <Layer
            src={scribbled + "/v2/ink/flowers.png"}
            name="yv4-scribbled-flowers"
            sizes="175px"
          />
          {hero && <span className="yv4-art-title">Scribbled</span>}
        </>
      ) : (
        <Image
          {...preview}
          alt={hero || art ? "" : (preview.alt ?? "")}
          sizes={sizes}
          className="yv4-art-base"
          priority={priority}
        />
      )}
    </div>
  );
}
