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
  phone?: boolean;
  priority?: boolean;
};

// The lettering is composed for each crop, including the portrait demo.
const portraits: Record<string, { hero?: string; phone: string } | undefined> =
  {
    mazha: {
      hero: "/invitations/mazha/monsoon/showcase.webp",
      phone: "/invitations/mazha/monsoon/keepsake.webp",
    },
    "the-long-way": {
      hero: "/the-long-way/web/nina-jai-hero.webp",
      phone: "/the-long-way/web/nina-jai-phone.webp",
    },
    noor: { phone: "/templates/noor/zayn-aisha-phone.webp" },
  };
const scribbled = "/invitations/scribbled-with-love";

function Layer({
  alt = "",
  src,
  name,
  priority,
  sizes,
}: {
  src: string;
  name: string;
  alt?: string;
  priority?: boolean;
  sizes: string;
}) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      className={name}
      loading={priority ? "eager" : undefined}
      fetchPriority={priority ? "high" : undefined}
    />
  );
}

export function TemplateCover({
  id,
  preview,
  sizes,
  hero,
  priority,
  phone,
}: Props) {
  // Avoid preloading a whole photo mosaic for a single catalogue card.
  const mosaic = id === "all-of-us" || id === "contact-sheet";
  const banner =
    !hero &&
    renderHeroBanner({ id, sizes, priority: priority && (!mosaic || phone) });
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
  const portrait = portraits[id];
  const art = !!portrait || id === "scribbled-with-love";
  return (
    <div
      className="yv4-cover-art"
      data-artwork={id}
      data-hero={hero || undefined}
      role={art && !hero ? "img" : undefined}
      aria-label={art && !hero ? preview.alt : undefined}
    >
      {portrait ? (
        <Layer
          alt={hero ? preview.alt : ""}
          src={
            (hero ? portrait.hero : phone ? portrait.phone : undefined) ??
            preview.src
          }
          name="yv4-art-base"
          sizes={sizes}
          priority={priority}
        />
      ) : id === "scribbled-with-love" ? (
        <>
          <Layer
            priority={priority}
            src={scribbled + "/v2/paper-fine.webp"}
            name="yv4-art-base"
            sizes={sizes}
          />
          <div className="yv4-scribbled-photo">
            <Layer
              priority={priority}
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
          alt={art ? "" : (preview.alt ?? "")}
          sizes={sizes}
          className="yv4-art-base"
          priority={priority}
        />
      )}
    </div>
  );
}
