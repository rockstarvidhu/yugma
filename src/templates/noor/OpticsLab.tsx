"use client";

import { useEffect, useRef, useState } from "react";
import { makeNoorGlass } from "./optics";
import "./optics-lab.css";

export function OpticsLab() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const progress = useRef(0.72);
  const playing = useRef(false);
  const [value, setValue] = useState(72);
  const [play, setPlay] = useState(false);
  const [supported, setSupported] = useState(true);
  useEffect(() => {
    const element = canvas.current!;
    const renderer = makeNoorGlass(element);
    if (!renderer) {
      const frame = requestAnimationFrame(() => setSupported(false));
      return () => cancelAnimationFrame(frame);
    }
    const texture = new Image();
    texture.onload = () => renderer.photograph(texture);
    texture.src = "/templates/noor/hero-wide.webp";
    let frame = 0;
    let start = 0;
    const draw = (time: number) => {
      start ||= time;
      const current = playing.current
        ? Math.min(1, (((time - start) / 1000) % 8) / 5)
        : progress.current;
      if (!document.hidden)
        renderer.draw(
          time / 1000,
          current,
          true,
          0,
          0,
          element.clientWidth,
          element.clientHeight,
        );
      frame = requestAnimationFrame(draw);
    };
    const lose = (event: Event) => {
      event.preventDefault();
      setSupported(false);
      cancelAnimationFrame(frame);
    };
    element.addEventListener("webglcontextlost", lose);
    frame = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(frame);
      element.removeEventListener("webglcontextlost", lose);
      texture.onload = null;
      renderer.dispose();
    };
  }, []);
  return (
    <main className="noor-optics-lab">
      <h1>Noor optical prototype</h1>
      <div className="noor-optics-comparison">
        <figure>
          <div>
            <canvas ref={canvas} aria-hidden="true" />
          </div>
          <figcaption>
            {supported
              ? "Procedural glass and sampled backdrop"
              : "WebGL unavailable"}
          </figcaption>
        </figure>
        <figure>
          <div
            className="noor-optics-reference"
            role="img"
            aria-label="Supplied artwork with two intertwined champagne glass ribbons"
          />
          <figcaption>Approved artwork plate</figcaption>
        </figure>
      </div>
      <label>
        Convergence{" "}
        <input
          type="range"
          value={value}
          onChange={(event) => {
            const next = event.currentTarget.valueAsNumber;
            progress.current = next / 100;
            setValue(next);
            setPlay(false);
            playing.current = false;
          }}
        />
      </label>
      <button
        type="button"
        onClick={() => {
          playing.current = !play;
          setPlay(!play);
        }}
      >
        {play ? "Pause rehearsal" : "Play rehearsal"}
      </button>
    </main>
  );
}
