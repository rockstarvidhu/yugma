import { BrandLogo } from "@/components/brand/BrandLogo";
import { KineticText } from "./KineticText";
export function HomepageHeroSequence() {
  return (
    <section
      className="home-hero"
      id="home"
      aria-labelledby="hero-heading"
      tabIndex={-1}
    >
      <BrandLogo decorative tone="sand" className="home-hero-wordmark" />
      <div className="home-hero-copy">
        <h1 id="hero-heading">
          Cinematic digital
          <br /> wedding invitations
        </h1>
        <p>
          <KineticText text="An invitation worth experiencing." />
        </p>
        <div className="home-actions">
          <a className="home-button ivory" href="#templates">
            Explore Invitations <span aria-hidden="true">⟶</span>
          </a>
        </div>
      </div>
      <a
        className="home-hero-cue"
        href="#statement"
        aria-label="Scroll to our purpose"
      >
        <svg
          viewBox="0 0 32 18"
          width="32"
          height="18"
          fill="none"
          aria-hidden="true"
        >
          <path d="M1 1l15 15L31 1" stroke="currentColor" strokeWidth="1.5" />
        </svg>
      </a>
    </section>
  );
}
