const filmTypes = ["hero", "champagne", "emerald", "farewell"] as const;
type FilmType = (typeof filmTypes)[number];

export function noorFilmAllowed() {
  const connection = (
    navigator as Navigator & {
      connection?: {
        saveData?: boolean;
        effectiveType?: string;
        downlink?: number;
      };
    }
  ).connection;
  return (
    !window.matchMedia("(prefers-reduced-data: reduce)").matches &&
    !connection?.saveData &&
    !["slow-2g", "2g"].includes(connection?.effectiveType ?? "") &&
    !(connection?.downlink !== undefined && connection.downlink < 0.85)
  );
}

// One decoder for the invitation. The approved still stays behind it and
// becomes visible during a request, when playback fails, or when motion pauses.
export function createOpticalFilm(host: HTMLElement, onChange: () => void) {
  const layouts = window.matchMedia("(max-aspect-ratio: 4/5)");
  let slot: HTMLElement | undefined;
  let source: string | undefined;
  let film: HTMLVideoElement | undefined;
  let visible = false;
  let pending: HTMLVideoElement | undefined;
  const failed = new Set<string>();
  const lastPhase = new Map<FilmType, { time: number; elapsed: number }>();
  let previousType: FilmType | undefined;
  let restoring: HTMLVideoElement | undefined;

  function release() {
    slot?.removeAttribute("data-film-ready");
    const old = film;
    film = undefined;
    pending = undefined;
    restoring = undefined;
    visible = false;
    if (old) {
      old.pause();
      old.removeAttribute("src");
      old.load();
      old.remove();
    }
  }
  function set(target: HTMLElement | undefined, playing: boolean, elapsed = 0) {
    const type = target?.dataset.opticalFilm as FilmType | undefined;
    const next =
      target && type && filmTypes.includes(type)
        ? `/templates/noor/films/${type}-${layouts.matches ? "mobile" : "desktop"}.mp4`
        : undefined;
    if (target !== slot || next !== source) {
      if (film && previousType && visible) {
        lastPhase.set(previousType, { time: film.currentTime, elapsed });
      }
      release();
      previousType = type;
      slot = target;
      source = next;
    }
    if (!playing) {
      film?.pause();
      return;
    }
    if (!target || !type || !next || failed.has(next)) return;
    if (film) {
      if (film.paused && film !== pending) void show(film, target, next);
      return;
    }
    const candidate = document.createElement("video");
    candidate.muted = true;
    candidate.defaultMuted = true;
    candidate.playsInline = true;
    candidate.loop = true;
    candidate.preload = "none";
    candidate.tabIndex = -1;
    candidate.setAttribute("aria-hidden", "true");
    candidate.addEventListener("error", () => unavailable(candidate, next));
    candidate.addEventListener("waiting", () => {
      if (film !== candidate || candidate.readyState >= 2 || !visible) return;
      visible = false;
      target.removeAttribute("data-film-ready");
      onChange();
    });
    candidate.addEventListener("playing", () => revealFrame(candidate, target));
    const previousPhase = lastPhase.get(type);
    if (previousPhase) {
      // Resume at the ambient phase on a later visit. Never scrub a live film.
      restoring = candidate;
      candidate.addEventListener("loadedmetadata", () => {
        if (film !== candidate) return;
        restoring = undefined;
        if (Number.isFinite(candidate.duration) && candidate.duration > 0) {
          const sincePrevious = Math.max(0, elapsed - previousPhase.elapsed);
          candidate.currentTime =
            (previousPhase.time + sincePrevious) % candidate.duration;
        }
        revealFrame(candidate, target);
      });
      candidate.addEventListener("seeked", () =>
        revealFrame(candidate, target),
      );
    }
    candidate.src = next;
    film = candidate;
    target.append(candidate);
    void show(candidate, target, next);
  }
  function revealFrame(candidate: HTMLVideoElement, target: HTMLElement) {
    const reveal = () => {
      if (
        film !== candidate ||
        candidate.paused ||
        candidate === restoring ||
        candidate.seeking ||
        visible
      )
        return;
      visible = true;
      target.setAttribute("data-film-ready", "");
      onChange();
    };
    if ("requestVideoFrameCallback" in candidate)
      candidate.requestVideoFrameCallback(reveal);
    else requestAnimationFrame(reveal);
  }
  async function show(
    candidate: HTMLVideoElement,
    target: HTMLElement,
    url: string,
  ) {
    pending = candidate;
    try {
      await candidate.play();
      revealFrame(candidate, target);
    } catch (error) {
      if (
        film === candidate &&
        !(error instanceof DOMException && error.name === "AbortError") &&
        !host.hasAttribute("data-dormant")
      )
        unavailable(candidate, url);
    } finally {
      if (pending === candidate) pending = undefined;
    }
  }
  function unavailable(candidate: HTMLVideoElement, url: string) {
    if (film !== candidate) return;
    failed.add(url);
    release();
    onChange();
  }

  return {
    set,
    playingIn: (target: HTMLElement | undefined) =>
      target && target === slot && visible,
    dispose: release,
  };
}
