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

// The hero poster and film use the same crop. Only show the film after its first frame.
export function createOpticalFilm(host: HTMLElement, slot: HTMLElement) {
  const portrait = window.matchMedia("(max-aspect-ratio: 4/5)");
  let source = "";
  let film: HTMLVideoElement | undefined;
  let pending: HTMLVideoElement | undefined;
  const failed = new Set<string>();

  function release() {
    slot.removeAttribute("data-film-ready");
    const old = film;
    film = undefined;
    pending = undefined;
    if (!old) return;
    old.pause();
    old.removeAttribute("src");
    old.load();
    old.remove();
  }
  function fail(candidate: HTMLVideoElement, url: string) {
    if (film !== candidate) return;
    failed.add(url);
    release();
  }
  function reveal(candidate: HTMLVideoElement) {
    const show = () => {
      if (film === candidate && !candidate.paused)
        slot.setAttribute("data-film-ready", "");
    };
    if ("requestVideoFrameCallback" in candidate)
      candidate.requestVideoFrameCallback(show);
    else requestAnimationFrame(show);
  }
  async function play(candidate: HTMLVideoElement, url: string) {
    pending = candidate;
    try {
      await candidate.play();
      reveal(candidate);
    } catch (error) {
      if (
        !(error instanceof DOMException && error.name === "AbortError") &&
        !host.hasAttribute("data-dormant")
      )
        fail(candidate, url);
    } finally {
      if (pending === candidate) pending = undefined;
    }
  }
  function set(playing: boolean) {
    const next = `/templates/noor/films/hero-${portrait.matches ? "mobile" : "desktop"}.mp4`;
    if (next !== source) {
      release();
      source = next;
    }
    if (!playing) {
      film?.pause();
      return;
    }
    if (failed.has(next)) return;
    if (film) {
      if (film.paused && film !== pending) void play(film, next);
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
    candidate.addEventListener("error", () => fail(candidate, next));
    candidate.addEventListener("waiting", () => {
      if (film === candidate && candidate.readyState < 2)
        slot.removeAttribute("data-film-ready");
    });
    candidate.addEventListener("playing", () => reveal(candidate));
    candidate.src = next;
    film = candidate;
    slot.append(candidate);
    void play(candidate, next);
  }

  return { set, dispose: release };
}
