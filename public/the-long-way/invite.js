(() => {
  const config = window.wedding;
  const mode = new URLSearchParams(location.search);
  if (mode.has("embedded")) {
    const data = window.frameElement?.getAttribute("data-programme");
    if (!data) return;
    const programme = JSON.parse(data);
    Object.assign(config, programme, {
      demo: true,
      personalised: true,
      weddingStory: programme.weddingStory,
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
        '<label>Ceremony<input required maxlength="64"></label><label>Starts<input type="datetime-local" required></label><button type="button">Remove</button>';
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
      config.weddingStory = undefined;
      config.venue = { name, address };
      config.city = address;
      config.information = [];
      config.labels.area = "Preview · Check the map before sharing.";
      config.rsvp.deadline = "";
      config.invitation = "invite you to celebrate our wedding.";
      config.events = Array.from(list.querySelectorAll("div"), (el) => {
        const [n, d] = el.querySelectorAll("input");
        return {
          name: n.value.trim(),
          icon: n.value.trim().toLowerCase(),
          start: d.value + ":00+05:30",
        };
      });
      config.date = (
        config.events.find((v) => v.icon === "wedding") || config.events[0]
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
      const x = 418,
        y = 1720,
        w = 933,
        u = 0,
        time = 0;
      const image = (id, W, H) =>
        '<image width="' +
        W +
        '" height="' +
        H +
        '" href="web/' +
        id +
        '.webp"/>';
      // Silk ribbons are built from moving curves fixed at the bride's shoulder.
      function silk(X, Y) {
        let out = "";
        for (let j = 0; j < 4; j++) {
          const strand = (i, f) => {
            let a = time * 2.65 - i * 0.145 + f * 0.48;
            return [
              X - i * 21 + Math.max(0, i - 45) * f * 8,
              Y +
                i * (-3.6 + f * 4.3) +
                Math.sin(a) * i * 1.44 +
                Math.cos(i * 0.18) * i * 0.38,
            ];
          };
          let coords = [];
          for (let i = 0; i <= 56; i++) coords.push(strand(i, j * 0.24));
          for (let i = 56; i >= 0; i--) coords.push(strand(i, j * 0.24 + 0.29));
          out +=
            '<path class="silk" d="M' +
            coords.join(" L") +
            ' Z" fill="' +
            ["#ffa58d", "#ff8466", "#f76a55", "#ffaf99"][j] +
            '" fill-opacity=".74" stroke="#ffdab3" stroke-width="2" stroke-opacity=".72"/>';
        }
        return out;
      }
      const wheel = (a, b, rx, ry) =>
        '<g transform="translate(' +
        a +
        " " +
        b +
        ") scale(" +
        rx +
        " " +
        ry +
        ')"><g transform="rotate(' +
        u * 188 +
        ')"><path d="M-.63 -.62 A.88 .88 0 0 1 .63 -.62 M-.3 .83 A.88 .88 0 0 1 -.83 .3" fill="none" stroke="#fff4cd" stroke-opacity=".72" stroke-width=".074"/></g></g>';
      function car() {
        return (
          '<g id="auto" transform="translate(' +
          x +
          " " +
          y +
          ") scale(" +
          w / 1536 +
          ') translate(-768 -1024)"><ellipse cx="707" cy="922" rx="875" ry="154" fill="url(#shadow)"/>' +
          image("rear", 1536, 1024) +
          wheel(1173, 780, 27, 110) +
          wheel(1403, 542, 16, 62) +
          silk(980, 263) +
          "</g>"
        );
      }
      return `<section class="hero"><div class="names">${monogram()}<h1>${names.map((n) => `<span style="--letters:${Math.max(4, [...n].length)}">${n}</span>`).join("<small>" + esc(L.weds) + "</small>")}</h1><span class="date">${esc(date)} · ${esc(fmt(c.date, { hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase())}</span><span class="destination">${esc(c.heroPlace || [c.venue.name, c.city].filter(Boolean).join(" · "))}</span><div class="yg-links" role="group" aria-label="Wedding shortcuts"><a href="#celebrations">Schedule ↓</a><a target="_blank" rel="noopener noreferrer" href="${mapLink(c.venue)}">Directions ↗</a></div></div>
<img class="palm" src="web/palm.webp" alt=""><img class="palm right" src="web/palm.webp" alt=""><div class="spark"></div>
<svg viewBox="0 0 863 1823" class="drive" aria-label="${plate}"><defs><radialGradient id="shadow"><stop stop-color="#1b0806"/><stop offset="1" stop-color="#190706" stop-opacity="0"/></radialGradient><linearGradient id="ivory" x2="0" y2="1"><stop stop-color="#efad66"/><stop offset=".45" stop-color="#ffe0aa"/><stop offset="1" stop-color="#ffc27c"/></linearGradient></defs>
${car().slice(0, -4)}<g transform="translate(542 761) rotate(1.5) skewX(-4)"><rect x="-129" y="-51" width="258" height="103" rx="10" fill="url(#ivory)"/><text class="plate" y="22" font-size="${Math.min(64, 351 / plate.length)}">${plate}</text></g><g class="tails" fill="#ff4713"><ellipse cx="158" cy="607" rx="31" ry="69"/><ellipse cx="991" cy="643" rx="30" ry="66"/></g></g></svg>
</section>`;
    }
    const atlas = [
      "mehendi",
      "haldi",
      "sangeet",
      "wedding",
      "reception",
      "car",
    ];
    function illustration(k) {
      const i = atlas.indexOf(k);
      if (i < 0)
        return (
          '<div class="glyph">' +
          ({ christian: "✝", muslim: "☾", engagement: "⚭", generic: "❦" }[k] ||
            "❦") +
          "</div>"
        );
      const top = [0, 0, 384, 384, 832, 832][i],
        h = [380, 380, 441, 441, 422, 422][i];
      return `<svg viewBox="${627 * (i % 2)} ${top} 627 ${h}" class="illustration" aria-hidden="true"><image width="1254" height="1254" href="web/icons.webp"/></svg>`;
    }
    const mapLink = (o) =>
      /^https:\/\//i.test(o.map)
        ? esc(o.map)
        : "https://www.google.com/maps/search/?api=1&amp;query=" +
          encodeURIComponent([o.name, o.address].filter(Boolean).join(", "));
    const link = (o) =>
      `<a target="_blank" rel="noopener noreferrer" href="${mapLink(o)}">${esc(L.map)} ↗</a>`;
    const para = (s) => (s ? "<p>" + esc(s) + "</p>" : "");
    function event(e, i) {
      const loc = e.address || e.map ? { ...e, name: e.place || "" } : c.venue;
      return `<article ${(c.primary ? e.id === c.primary : e.start === c.date) ? "data-yg-main" : ""} class="frame f${i % 3}"><div class="object">${clean(e.illustration) ? '<img src="' + clean(e.illustration) + '" alt="">' : illustration(e.icon)}</div><h3>${esc(e.name)}</h3><time>${esc(fmt(e.start, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true }))}${e.end ? " – " + esc(fmt(e.end, { hour: "numeric", minute: "2-digit", hour12: true })) : ""}</time>${para(e.place)}${para(e.address)}${e.dress ? "<em>" + esc(e.dress) + "</em>" : ""}${para(e.description)}${para(e.arrivalNote)}${loc ? link(loc) : ""}</article>`;
    }
    function route() {
      return `<svg class="route" viewBox="0 0 640 255"><g transform="translate(108 112)" stroke="currentColor" fill="none"><circle r="78"/><circle r="69" stroke-dasharray="2 5" stroke-width="6"/>${Array.from({ length: 8 }, (_, i) => `<path transform="rotate(${45 * i})" d="M-11 0 L0 ${i % 2 ? 41 : 92} L11 0" fill="${i % 2 ? "#b8864d" : "#ffe3af"}"/>`).join("")}<circle r="10" fill="#741f20"/></g><path id="path" d="M186 118 C310 240 330 12 458 122 S566 89 590 55" stroke="currentColor" stroke-width="3" stroke-dasharray="4 11" fill="none"/><circle cx="591" cy="55" r="12" fill="#ae261b" stroke="currentColor" stroke-width="4"/><g id="mini" transform="translate(351 105)"><g transform="translate(-57 -72) scale(.087)"><image href="web/rear.webp" width="1536" height="1024"/><rect x="403" y="700" width="275" height="120" fill="#ffdfa3"/><text x="540" y="784" class="plate" font-size="62">${plate}</text></g></g></svg>`;
    }
    const pic = c.gallery || [],
      r = c.rsvp,
      live = !c.demo && /^\d{8,15}$/.test(r?.whatsapp);
    const info = (c.information || []).filter((a) => a[2]);
    const eventList = c.events || [];
    const story = c.weddingStory;
    const family = ["partnerOne", "partnerTwo"]
      .map((key, index) => {
        const line = story?.[key]?.trim();
        return `<div><dt dir="auto">${names[index]}</dt>${line ? '<dd dir="auto">' + esc(line) + "</dd>" : ""}</div>`;
      })
      .join("");
    const note = story?.text
      ? '<div class="yg-story"><h3>Our story</h3><div class="yg-prose" dir="auto">' +
        esc(story.text) +
        "</div></div>"
      : "";
    main.innerHTML =
      hero() +
      `
<section class="day"><div class="path"></div><section class="yg-meet" data-design="coast" aria-label="Meet the couple"><h2>Meet the couple</h2><dl class="yg-partners">${family}</dl></section>
<div class="intro">${monogram()}${[c.invocation, ...(c.grandparents || []), ...(c.parents || []), c.intro].map(para).join("")}<h2>${names.join(" &amp; ")}</h2>${para(c.invitation)}<small>${esc(c.city)}</small>${note}</div>
${eventList.length ? '<h2 id="celebrations">' + esc(L.events) + '</h2><div class="events" data-count="' + eventList.length + '">' + eventList.map(event).join("") + "</div>" : ""}</section>
<section class="night"><div class="midway">${illustration("car")}</div><div id="couple-portrait"></div>
${pic.length ? `<h2>${esc(L.couple)}</h2><div class="gallery"><div id="photo"></div><div class="switch"><button id="prev" aria-label="${esc(L.prev)}">‹</button><span id="index" aria-live="polite"></span><button id="next" aria-label="${esc(L.next)}">›</button></div></div>` : ""}
${para(c.note)}${monogram()}
${c.venue ? `<h2>${esc(L.venue)}</h2>${route()}<h3>${esc(c.venue.name)}</h3>${para(c.venue.address)}${para(c.venue.arrivalNote)}${c.demo && !c.personalised ? "<em>" + esc(L.area) + "</em>" : ""}<div class="actions">${link(c.venue)}</div><div class="yg-address"><button type="button" id="copy-address">Copy address</button><div role="status"></div></div>` : ""}
${eventList.length ? '<button id="calendar">' + esc(L.calendar) + "</button>" : ""}
${info.length ? `<h2>${esc(L.info)}</h2><div class="info">${info.map(([k, n, v]) => `<details><summary>${{ travel: "✈", parking: "Ⓟ", dress: "♢", tag: "#", stay: "⌂", contact: "✆" }[k] || "✧"}　${esc(n)}</summary>${para(v)}</details>`).join("")}</div>` : ""}
${r?.enabled ? `<h2>${esc(L.reply)}</h2>${r.deadline ? para(L.by + " " + r.deadline) : ""}<button id="open">${esc(L.open)}</button>` : ""}</section>
<footer><div id="clock"></div><h2>${esc(c.closing)}</h2><div class="lights"></div></footer>`;
    const copy = q("#copy-address");
    if (copy)
      copy.onclick = async () => {
        const address =
          c.venue.copyAddress || [c.venue.name, c.venue.address].join(", ");
        try {
          await navigator.clipboard.writeText(address);
          copy.nextElementSibling.textContent = "Address copied.";
        } catch {
          copy.nextElementSibling.textContent = "Select and copy " + address;
        }
      };
    const auto = q("#auto"),
      mid = q(".midway"),
      path = q("#path");
    let pending = false;
    function move() {
      pending = false;
      const width = main.clientWidth,
        dist = (-main.getBoundingClientRect().top * 863) / width;
      const clamp = (x) => Math.min(1, Math.max(0, x)),
        t = still.matches ? 0 : clamp(dist / 920),
        u = t * t * (3 - 2 * t);
      auto.setAttribute(
        "transform",
        `translate(${418 + 175 * u} ${1720 - 500 * u}) scale(${(933 - 506 * u) / 1536}) translate(-768 -1024)`,
      );
      const progress = (node) =>
        still.matches
          ? 1
          : clamp(
              (innerHeight - node.getBoundingClientRect().top) /
                (0.58 * innerHeight),
            );
      const m = progress(mid);
      mid.style.setProperty("--approach", 0.72 + 0.28 * m);
      mid.style.setProperty("--shine", m * m);
      if (path && path.getTotalLength) {
        const pt = path.getPointAtLength(
          path.getTotalLength() * progress(path) * 0.88,
        );
        q("#mini").setAttribute("transform", `translate(${pt.x} ${pt.y})`);
      }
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
        const a = pic[n],
          pair = a === "pair-left" || a === "pair-right";
        photo.innerHTML =
          '<img alt="" src="' +
          (pair ? "web/pair.webp" : clean(a)) +
          '" style="object-position:' +
          (pair ? (a === "pair-left" ? "left" : "right") : "center") +
          '">';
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
    const stamp = (v) =>
      new Date(v).toISOString().replace(/[-:]/g, "").replace(".000", "");
    const icsText = (v) =>
      String(v)
        .replaceAll("\\", "\\\\")
        .replace(/([,;])/g, "\\$1")
        .replace(/[\r\n]+/g, "\\n");
    function calendar() {
      const lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Yugma//The Long Way//EN",
        ...eventList.flatMap((e, i) => [
          "BEGIN:VEVENT",
          "UID:" +
            stamp(e.start) +
            "-" +
            i +
            "-" +
            encodeURIComponent(c.names.join("-")) +
            "@yugma.invalid",
          "DTSTAMP:" + stamp(Date.now()),
          "DTSTART:" + stamp(e.start),
          "DTEND:" + stamp(e.end || Date.parse(e.start) + 3600000),
          "SUMMARY:" + icsText(c.names.join(" & ") + " — " + e.name),
          "LOCATION:" +
            icsText(
              [e.place, e.address || c.venue?.address]
                .filter(Boolean)
                .join(", "),
            ),
          "END:VEVENT",
        ]),
        "END:VCALENDAR",
        "",
      ];
      const fold = (s) => {
        let out = "",
          bytes = 0;
        for (const ch of s) {
          const len = new TextEncoder().encode(ch).length;
          if (bytes + len > 74) {
            out += "\r\n ";
            bytes = 1;
          }
          out += ch;
          bytes += len;
        }
        return out;
      };
      const a = document.createElement("a");
      a.download = "Yugma.ics";
      a.href = URL.createObjectURL(
        new Blob([lines.map(fold).join("\r\n")], { type: "text/calendar" }),
      );
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 30000);
    }
    if (eventList.length) q("#calendar").onclick = calendar;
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
