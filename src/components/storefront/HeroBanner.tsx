import Image from "next/image";
import "./hero-banner.css";

// Recompose the first scene in the card's own dimensions. The card link
// supplies its accessible name, so the sample typography is decorative.
export function renderHeroBanner({
  id,
  sizes,
  priority,
}: {
  id: string;
  sizes: string;
  priority?: boolean;
}) {
  function shot(file: string, size = sizes) {
    return (
      <span key={file} className="yb-shot">
        <Image
          src={"/" + id + "/" + file + ".webp"}
          alt=""
          fill
          sizes={size}
          priority={priority}
        />
      </span>
    );
  }
  switch (id) {
    case "kalyani":
      return (
        <div className="yb yb-kalyani" aria-hidden="true">
          <span className="yb-shot">
            <Image
              src="/invitations/encore/arch.webp"
              alt=""
              fill
              sizes={sizes}
              loading={priority ? "eager" : undefined}
            />
          </span>
          <div className="yb-type">
            <b>
              Arjun <i>&amp;</i> Meera
            </b>
            <small>Together with our families</small>
            <strong>Save the Date</strong>
          </div>
          <span className="yb-date">12.01.27</span>
        </div>
      );
    case "wedding-gazette":
      return <GazetteCover sizes={sizes} priority={priority} />;
    case "after-hours":
      return (
        <div className="yb yb-hours" aria-hidden>
          {shot("street")}
          <div className="yb-type">
            <small>The wedding of</small>
            <b>RHEA</b>
            <b>
              <i>&amp;</i>NEIL
            </b>
          </div>
          <small className="yb-date">20 · 11 · 2027</small>
        </div>
      );
    case "wedding-issue":
      return (
        <div className="yb yb-issue" aria-hidden>
          {shot("cover")}
          <div className="yb-type">
            <small>Vol. 01 &nbsp; / &nbsp; Jaipur, India</small>
            <b>ZOYA</b>
            <b>
              <i>&amp;</i>KABIR
            </b>
          </div>
          <small className="yb-date">
            Save the date &nbsp; / &nbsp; 06.02.27
          </small>
        </div>
      );
    case "under-the-same-sky":
      return (
        <div className="yb yb-sky" aria-hidden>
          {shot("night")}
          <div className="yb-type">
            <svg viewBox="0 0 210 51" fill="currentColor">
              <path
                stroke="currentColor"
                strokeWidth=".6"
                fill="none"
                d="M5 21 33 35 59 42V8L73 30 87 8V42M123 8 137 42 151 8 177 16 205 33"
              />
              {[
                [5, 21],
                [33, 35],
                [59, 42],
                [59, 8],
                [73, 30],
                [87, 8],
                [87, 42],
                [123, 8],
                [137, 42],
                [151, 8],
                [177, 16],
                [205, 33],
              ].map(([x, y]) => (
                <path
                  key={x + "-" + y}
                  transform={`translate(${x} ${y})`}
                  d="M0-4 1-1 4 0 1 1 0 4-1 1-4 0-1-1Z"
                />
              ))}
              <path d="M109 14a11 11 0 1 0 5 16 10 10 0 0 1-5-16" />
            </svg>
            <small>The wedding of</small>
            <b>
              Meera <i>&amp;</i> Vihaan
            </b>
            <small>14 February 2027</small>
          </div>
        </div>
      );
    case "contact-sheet":
      return (
        <div className="yb yb-film" aria-hidden>
          <div className="yb-type">
            <small>The wedding of</small>
            <b>
              Ira <i>&amp;</i> Dhruv
            </b>
          </div>
          <div className="yb-roll">
            {["3", "4", "0"].map((k) =>
              shot(k, "(max-width:680px) 22vw, 180px"),
            )}
          </div>
          <small className="yb-date">21 March 2027</small>
        </div>
      );
    case "all-of-us":
      return (
        <div className="yb yb-album" aria-hidden>
          <div className="yb-wall">
            {["2", "5", "3", "1", "4", "6", "8", "0", "7"].map((k) =>
              shot(k, "(max-width:680px) 21vw, 180px"),
            )}
          </div>
          <div className="yb-type">
            <small>We’re getting married</small>
            <b>
              Arjun <i>&amp;</i> Nila
            </b>
            <small>14 February 2027 · Kumarakom</small>
          </div>
        </div>
      );
    default:
      return null;
  }
}

export function GazetteCover({
  sizes,
  priority,
}: {
  sizes: string;
  priority?: boolean;
}) {
  return (
    <div className="yb yb-gazette" aria-hidden="true">
      <div>The Wedding Gazette</div>
      <b>Maya &amp; Dev</b>
      <i>are getting married!</i>
      <span className="yb-shot">
        <Image
          fill
          alt=""
          src="/all-of-us/9.webp"
          sizes={sizes}
          priority={priority}
        />
      </span>
    </div>
  );
}
