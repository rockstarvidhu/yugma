(() => {
  const config = window.wedding;
  const mode = new URLSearchParams(location.search);
  if (mode.has("embedded")) {
    const data = window.frameElement?.getAttribute("data-programme");
    if (!data) return;
    Object.assign(config, { weddingStory: undefined }, JSON.parse(data), {
      demo: true,
      personalised: true,
      information: [],
      gallery: [],
      city: "",
      invitation: "invite you to celebrate their wedding.",
      note: "",
      rsvp: { enabled: false },
    });
  }
  if (mode.has("personalize")) {
    const editor = document.createElement("dialog");
    editor.id = "preview-editor";
    editor.setAttribute("aria-label", "Personalise this preview");
    editor.innerHTML =
      '<h2>Your invitation</h2><p>Preview only · Changes last until you refresh.</p><form><label>First name<input required maxlength="32"></label><label>Second name<input required maxlength="32"></label><label>Venue<input required maxlength="120"></label><label>Address<input required maxlength="240"></label><fieldset><legend>Celebrations · local time in India</legend></fieldset><button type="button">Add a ceremony</button><button type="submit">Preview invitation</button></form>';
    const inputs = editor.querySelectorAll("input");
    [...config.names, config.venue.name, config.venue.address].forEach(
      (v, i) => (inputs[i].value = v),
    );
    const list = editor.querySelector("fieldset");
    function row(e) {
      const el = document.createElement("div");
      el.innerHTML =
        '<label>Ceremony<input required maxlength="64"></label><label>Starts<input type="datetime-local" required></label><label>Illustration<select><option value="">Automatic</option><option value="mehendi">Mehendi</option><option value="haldi">Haldi</option><option value="sangeet">Sangeet</option><option value="wedding">Wedding</option><option value="reception">Reception</option><option value="none">None</option></select></label><button type="button">Remove</button>';
      el.children[0].firstChild.nextSibling.value = e.name;
      el.querySelector("[type=datetime-local]").value = e.start.slice(0, 16);
      el.querySelector("button").onclick = () => {
        if (list.querySelectorAll("div").length > 1) el.remove();
      };
      list.append(el);
    }
    config.events.forEach(row);
    editor.querySelector("form>button").onclick = () =>
      row({ name: "", start: config.date });
    document.body.append(editor);
    editor.oncancel = (e) => e.preventDefault();
    editor.querySelector("form").onsubmit = (e) => {
      e.preventDefault();
      if ([...editor.querySelectorAll("input")].some((i) => !i.value.trim()))
        return;
      const [a, b, name, address] = Array.from(inputs, (i) => i.value.trim());
      config.names = [a, b];
      config.venue = { name, address };
      config.city = address;
      config.information = [];
      config.weddingStory = {};
      config.gallery = [];
      config.rsvp.deadline = "";
      config.invitation = "invite you to celebrate our wedding.";
      config.events = Array.from(list.querySelectorAll("div"), (el) => {
        const [n, d] = el.querySelectorAll("input");
        return {
          name: n.value.trim(),
          icon: el.querySelector("select").value,
          start: d.value + ":00+05:30",
        };
      });
      config.date = (
        config.events.find((v) => v.name.toLowerCase() === "wedding") ||
        config.events[0]
      ).start;
      editor.close();
      editor.remove();
      render();
    };
    editor.showModal();
    return;
  }
  render();
  function render() {
    const c = window.wedding,
      L = c.labels,
      esc = (value) =>
        String(value ?? "").replace(
          /[&<>"']/g,
          (s) =>
            ({
              "&": "&amp;",
              "<": "&lt;",
              ">": "&gt;",
              '"': "&quot;",
              "'": "&#39;",
            })[s],
        ),
      q = (s) => document.querySelector(s),
      main = q("main"),
      still = matchMedia("(prefers-reduced-motion: reduce)");
    const clean = (url) =>
      /^(https:\/\/|(?:\.\/)?[a-z0-9_-]+\/)/i.test(url || "") ? esc(url) : "";
    const names = c.names.map(esc),
      initials = (
        c.initials ||
        c.names.map(
          (n) =>
            new Intl.Segmenter(c.lang)
              .segment(n.trim())
              [Symbol.iterator]()
              .next()
              .value?.segment?.toLocaleUpperCase(c.lang) || "",
        )
      ).map(esc);
    document.title = c.names.join(" & ") + " · Yugma";
    document.documentElement.lang = c.lang;
    const fmt = (v, options) =>
      new Intl.DateTimeFormat(c.lang, { timeZone: c.zone, ...options }).format(
        new Date(v),
      );
    const date = fmt(c.date, {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    const plate =
      {
        initials: initials.join(" + "),
        date: fmt(c.date, {
          day: "2-digit",
          month: "2-digit",
          year: "2-digit",
        }),
        married: "JUST MARRIED",
      }[c.plate] || esc(c.plate);
    function monogram() {
      return `<svg class="mono" viewBox="-160 -65 320 130" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2"><circle r="59"/><circle r="51"/><path d="M-59 -12H-148Q-125 6 -58 10M58 -12H148Q125 6 58 10M-125 0H-58M125 0H58"/></g><text x="-14" y="13">${initials[0]}</text><text x="16" y="26">${initials[1]}</text></svg>`;
    }
    function hero() {
      // Positions as percentages of the visible sky. Closer lights travel farther.
      const layers = [
        [
          [49, 9, 3],
          [77, 5, 3.4],
          [34, 42, 3.3],
          [90, 43, 3.4],
          [53, 74, 2.9],
          [90, 76, 2.6],
          [72, 90, 3.1],
          [90, 94, 2.3],
          [69, 84, 2.1],
          [82, 91, 1.9],
          [59, 86, 2.6],
          [94, 85, 2],
        ],
        [
          [64, 12, 5.6],
          [91, 58, 5.2],
          [26, 53, 5.4],
          [44, 84, 4.7],
          [84, 97, 3.7],
          [77, 73, 4.4],
        ],
        [
          [88, 24, 14.3],
          [30, 69, 10.4],
          [63, 76, 8.1],
        ],
      ];
      const lanterns = layers
        .map(
          (lights, depth) =>
            `<div class="layer" style="--depth:${[4, 10, 18][depth]}">${lights
              .map(
                ([x, y, w], i) =>
                  `<i style="left:${x}%;top:${y}%;width:${w}%;animation-duration:${7 + (i % 5) - depth}s;animation-delay:-${(i * 3.4 + depth) % 9}s"></i>`,
              )
              .join("")}</div>`,
        )
        .join("");
      return `<section class="hero">
        <div class="sky" aria-hidden="true">${lanterns}</div>
        <div class="names">
          <h1>${names.map((n, i) => `<span style="--letters:${Math.max(4, [...c.names[i]].length)}">${n}</span>`).join("<small>" + esc(L.weds) + "</small>")}</h1>
          <span class="date">${esc(date)}</span>
        </div>
        <span class="plate" style="--size:${Math.min(4, 23 / Math.max(1, plate.length))}cqw">${plate}</span>
        <a class="scroll" href="#invitation" aria-label="Read invitation"></a>
      </section>`;
    }
    function illustration(e) {
      if (e.icon === "none") return "";
      const custom = clean(e.illustration);
      if (custom)
        return `<div class="object"><img src="${custom}" alt=""></div>`;
      const icon = e.icon || e.name;
      const scene = /meh[ae]nd[iy]|henna/i.test(icon)
        ? "mehendi"
        : /haldi|turmeric/i.test(icon)
          ? "haldi"
          : /sangeet|music|dance/i.test(icon)
            ? "sangeet"
            : /reception|dinner|cocktail/i.test(icon)
              ? "reception"
              : /wedding|phera|muhur/i.test(icon)
                ? "wedding"
                : "";
      return scene
        ? `<div class="object"><div class="painting ${scene}" aria-hidden="true"></div></div>`
        : "";
    }
    const mapLink = (o) =>
      /^https:\/\//i.test(o.map)
        ? esc(o.map)
        : "https://www.google.com/maps/search/?api=1&amp;query=" +
          encodeURIComponent([o.name, o.address].filter(Boolean).join(", "));
    const link = (o) =>
      `<a target="_blank" rel="noopener noreferrer" href="${mapLink(o)}">${esc(L.map)} ↗</a>`;
    const para = (s) => (s ? "<p>" + esc(s) + "</p>" : "");
    function event(e) {
      const loc = e.address || e.map ? { ...e, name: e.place || "" } : c.venue;
      return `<article ${(c.primary ? e.id === c.primary : e.start === c.date) ? "data-yg-main" : ""} class="frame">${illustration(e)}
          <h3>${esc(e.name)}</h3>
          <time datetime="${esc(e.start)}">${esc(fmt(e.start, { weekday: "short", day: "numeric", month: "long" }))}
          <span>${esc(fmt(e.start, { hour: "numeric", minute: "2-digit", hour12: true }))}${e.end ? " – " + esc(fmt(e.end, { hour: "numeric", minute: "2-digit", hour12: true })) : ""}</span></time>${para(e.place || c.venue?.name)}${para(e.description)}${para(e.arrivalNote)}${loc ? link(loc) : ""}</article>`;
    }
    const pic = c.gallery || [],
      r = c.rsvp,
      live = !c.demo && /^\d{8,15}$/.test(r?.whatsapp);
    const info = (c.information || []).filter((a) => a[2]);
    const eventList = c.events || [];
    const story = c.weddingStory;
    const partners = ["partnerOne", "partnerTwo"]
      .map((key, i) => {
        const family = story?.[key]?.trim();
        return `<span class="partner"><bdi>${names[i]}</bdi>${family ? '<span class="parents" dir="auto">' + esc(family) + "</span>" : ""}</span>`;
      })
      .join('<span class="amp">&amp;</span>');
    const note = story?.text
      ? '<div class="yg-story"><h3>Our story</h3><div class="yg-prose" dir="auto">' +
        esc(story.text) +
        "</div></div>"
      : "";
    main.innerHTML =
      hero() +
      `
<div class="album"><section class="day"><div class="intro" id="invitation"><div class="letter">${monogram()}${[c.invocation, ...(c.grandparents || []), ...(c.parents || []), c.intro].map(para).join("")}<h2>${partners}</h2>${para(c.invitation)}${c.city ? "<small>" + esc(c.city) + "</small>" : ""}</div></div>${note}
${eventList.length ? '<h2 id="celebrations">' + esc(L.events) + '</h2><div class="events" data-count="' + eventList.length + '">' + eventList.map(event).join("") + "</div>" : ""}</section>
<section class="night"><div id="couple-portrait"></div>
${pic.length ? `<h2>${esc(L.couple)}</h2><div class="gallery"><div id="photo"></div><div class="switch"><button id="prev" aria-label="${esc(L.prev)}">‹</button><span id="index" aria-live="polite"></span><button id="next" aria-label="${esc(L.next)}">›</button></div></div>` : ""}
${para(c.note)}${monogram()}
${c.venue ? `<h2 id="venue">${esc(L.venue)}</h2><h3>${esc(c.venue.name)}</h3>${para(c.venue.address)}${para(c.venue.arrivalNote)}<div class="actions">${link(c.venue)}</div>` : ""}
${info.length ? `<h2>${esc(L.info)}</h2><div class="info">${info.map(([k, n, v]) => `<details><summary>${{ travel: "✈︎", parking: "Ⓟ", tag: "#", stay: "⌂", contact: "✆" }[k] || "✧"}　${esc(n)}</summary>${para(v)}</details>`).join("")}</div>` : ""}
${r?.enabled ? `<h2>${esc(L.reply)}</h2>${r.deadline ? para(L.by + " " + r.deadline) : ""}<button id="open">${esc(L.open)}</button>` : ""}</section></div>
<footer><div id="clock"></div><h2>${esc(c.closing)}</h2><div class="lights"></div></footer>`;
    const sky = q(".sky");
    let pending = false;
    function move() {
      pending = false;
      const clamp = (x) => Math.min(1, Math.max(0, x));
      const scroll = still.matches
        ? 0
        : clamp(
            -main.getBoundingClientRect().top / Math.max(main.clientWidth, 1),
          );
      sky.style.setProperty("--travel", -scroll + "cqw");
    }
    function schedule() {
      if (!pending) {
        pending = true;
        requestAnimationFrame(move);
      }
    }
    addEventListener("scroll", schedule, { passive: true });
    addEventListener("resize", schedule);
    still.addEventListener("change", schedule);
    move();
    document.fonts?.ready.then(schedule);
    if (pic.length) {
      let n = 0,
        start;
      const photo = q("#photo");
      function set(by) {
        n = (n + pic.length + by) % pic.length;
        const image = document.createElement("img");
        image.src = pic[n];
        image.alt = "Wedding photograph " + (n + 1);
        photo.replaceChildren(image);
        q("#index").textContent = n + 1 + " / " + pic.length;
      }
      q("#next").onclick = () => set(1);
      q("#prev").onclick = () => set(-1);
      photo.onpointerdown = (e) => {
        start = e.clientX;
        photo.setPointerCapture(e.pointerId);
      };
      photo.onpointerup = (e) => {
        if (Math.abs(e.clientX - start) > 35) set(e.clientX < start ? 1 : -1);
      };
      set(0);
      if (pic.length === 1) q(".switch").hidden = true;
    }
    const clock = () => {
      let v = Math.floor((Date.parse(c.date) - Date.now()) / 1000);
      q("#clock").textContent =
        v > 0
          ? [
              Math.floor(v / 86400) + L.days,
              (Math.floor(v / 3600) % 24) + L.hours,
              (Math.floor(v / 60) % 60) + L.minutes,
              (v % 60) + L.seconds,
            ].join(" · ")
          : date;
    };
    clock();
    setInterval(clock, 1000);
    document.addEventListener(
      "yugma-begin",
      () => {
        main.classList.add("started");
        if (c.engine && window.AudioContext) {
          const ctx = new AudioContext(),
            o = ctx.createOscillator(),
            v = ctx.createGain(),
            t = ctx.currentTime;
          o.type = "triangle";
          o.frequency.setValueAtTime(48, t);
          o.frequency.linearRampToValueAtTime(95, t + 0.32);
          o.frequency.linearRampToValueAtTime(55, t + 1);
          v.gain.setValueAtTime(0, t);
          v.gain.linearRampToValueAtTime(0.065, t + 0.2);
          v.gain.exponentialRampToValueAtTime(0.0001, t + 1.25);
          o.connect(v).connect(ctx.destination);
          o.onended = () => ctx.close();
          o.start();
          o.stop(t + 1.3);
        }
      },
      { once: true },
    );
    if (r?.enabled) {
      const dialog = document.createElement("dialog");
      dialog.setAttribute("aria-label", L.open);
      dialog.innerHTML = `<button id="close" aria-label="${esc(L.close)}">×</button>${monogram()}<h2>${esc(L.open)}</h2>
 ${para(live ? L.confirm : L.sample)}<form>
 <label>${esc(L.name)}<input id="guest" maxlength="75" required pattern=".*\\S.*" autocomplete="name"></label>
 <select aria-label="${esc(L.reply)}" id="answer"><option value="yes">${esc(L.yes)}</option><option value="no">${esc(L.no)}</option></select>
 <div id="attend"><label>${esc(L.count)}<input id="count" type="number" min="1" max="${Number(r.maxGuests || 6)}" required value="1"></label>
 ${eventList.length ? "<fieldset><legend>" + esc(L.select) + "</legend>" + eventList.map((e, i) => '<label><input type="checkbox" checked value="' + i + '"> ' + esc(e.name) + "</label>").join("") + "</fieldset>" : ""}
 <label>${esc(L.diet)}<input id="diet" maxlength="140"></label></div>
 <label>${esc(L.message)}<textarea id="message" maxlength="300"></textarea></label>
 <button type="submit">${esc(live ? L.send : L.preview)}</button></form>
 <div id="result" hidden><strong></strong><p id="summary"></p><button id="copy">${esc(L.copy)}</button></div>`;
      document.body.append(dialog);
      q("#open").onclick = () => dialog.showModal();
      q("#close").onclick = () => dialog.close();
      q("#answer").onchange = () => {
        q("#attend").hidden = q("#count").disabled =
          q("#answer").value === "no";
      };
      q("form").oninput = () => {
        q("#result").hidden = true;
        q("#guest").setCustomValidity("");
      };
      q("form").onsubmit = (e) => {
        e.preventDefault();
        const yes = q("#answer").value === "yes",
          selected = Array.from(
            dialog.querySelectorAll("input:checked"),
            (b) => eventList[Number(b.value)].name,
          );
        if (yes && eventList.length && !selected.length) {
          q("#guest").setCustomValidity(L.missing);
          q("#guest").reportValidity();
          return;
        }
        const summary = [
          c.names.join(" & "),
          q("#guest").value.trim(),
          yes ? L.yes : L.no,
          ...(yes
            ? [
                L.count + " " + q("#count").value,
                selected.join(", "),
                q("#diet").value,
              ]
            : []),
          q("#message").value,
        ]
          .filter(Boolean)
          .join("\n");
        q("#summary").textContent = summary;
        q("#result strong").textContent = live ? L.prepared : L.stamp;
        q("#result").hidden = false;
        q("#result").scrollIntoView({ block: "nearest" });
        if (live)
          window.open(
            "https://wa.me/" +
              r.whatsapp +
              "?text=" +
              encodeURIComponent(summary),
            "_blank",
            "noopener,noreferrer",
          );
      };
      q("#copy").onclick = async () => {
        try {
          await navigator.clipboard.writeText(q("#summary").textContent);
          q("#copy").textContent = "✓";
        } catch {
          getSelection().selectAllChildren(q("#summary"));
        }
      };
    }
  }
})();
