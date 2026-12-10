/* TEMPO — The Rack. Garments drop onto a metal rail, turn to face you on hover (or swipe on mobile),
   and open into the product stage without a page load. Order comes from "rack" in data/products.json. */
(function () {
  const T = window.Tempo;
  const $ = (s) => document.querySelector(s);
  const mqMobile = matchMedia("(max-width: 760px)");
  const fine = matchMedia("(pointer:fine)").matches;

  let items = [];       // [{ p, c, el }]
  let active = -1;      // highlighted garment
  let opened = -1;      // garment shown on the stage
  let stageApi = null;
  let ready = false;

  // ---------- Build ----------
  function build(cat) {
    const tilt = $("[data-rack-tilt]");
    items = cat.rack.map(([pid, cid]) => {
      const p = T.product(pid), c = p && T.color(p, cid);
      return p && c && p.status === "available" ? { p, c } : null;
    }).filter(Boolean);
    tilt.innerHTML = items.map(({ p, c }, i) => `
      <button class="g" type="button" data-i="${i}" aria-label="${T.esc(p.name)}, ${T.esc(c.name)}, ${T.money(p.price)}. Open product">
        <span class="g-drop"><span class="g-swing">
          ${T.garmentHTML(c.front, `${p.name} in ${c.name}`, true)}
          <span class="g-cap"><b>${T.esc(p.name.replace(/^TEMPO /, ""))}</b><span>${T.esc(c.name)} · ${T.money(p.price)}</span></span>
        </span></span>
      </button>`).join("");
    items.forEach((it, i) => (it.el = tilt.children[i]));
  }

  // ---------- Desktop layout ----------
  function layoutDesktop() {
    const n = items.length;
    if (!n) return;
    const W = items[0].el.offsetWidth;
    const S = W * 0.3;
    items.forEach((it, i) => {
      let x = (i - (n - 1) / 2) * S;
      let rot = -62, scale = 1, z = 0;
      if (active >= 0) {
        if (i === active) { rot = 0; scale = 1.04; z = 80; }
        else x += Math.sign(i - active) * W * (Math.abs(i - active) === 1 ? 0.5 : 0.44);
      }
      it.el.style.transform = `translateX(${x}px) translateZ(${z}px) rotateY(${rot}deg) scale(${scale})`;
      it.el.classList.toggle("active", i === active);
    });
    const room = $("[data-showroom]"); if (room) room.classList.toggle("has-active", active >= 0);
  }

  // ---------- Mobile layout (swipe) ----------
  function layoutMobile() {
    const tilt = $("[data-rack-tilt]");
    const mid = tilt.scrollLeft + tilt.clientWidth / 2;
    let best = 0, bestD = Infinity;
    items.forEach((it, i) => {
      const center = it.el.offsetLeft + it.el.offsetWidth / 2;
      const d = (center - mid) / it.el.offsetWidth;
      if (Math.abs(d) < bestD) { bestD = Math.abs(d); best = i; }
      const k = Math.max(-1.4, Math.min(1.4, d));
      const rot = Math.max(-64, Math.min(64, -k * 64));
      it.el.style.transform = `rotateY(${rot}deg) scale(${1 - Math.min(1, Math.abs(k)) * 0.12})`;
      it.el.style.zIndex = String(100 - Math.round(Math.abs(d) * 10));
    });
    if (best !== active) { active = best; items.forEach((it, i) => it.el.classList.toggle("active", i === active)); nudge(active); }
  }

  const layout = () => (mqMobile.matches ? layoutMobile() : layoutDesktop());

  function nudge(i) {
    if (T.reduced || i < 0) return;
    [i - 1, i, i + 1].forEach((j) => {
      const s = items[j] && items[j].el.querySelector(".g-swing");
      if (!s) return;
      s.classList.remove("swing", "nudge"); void s.offsetWidth; s.classList.add("nudge");
    });
  }

  let hoverTimer;
  function setActive(i) {
    clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => {
      if (i === active || mqMobile.matches) return;
      const prev = active; active = i; layoutDesktop(); push(prev, i);
    }, i === -1 ? 140 : 0);
  }

  // ---------- Hanger physics (desktop) ----------
  // Each garment is a damped pendulum hanging from its hook. The cursor brushing past
  // and pieces sliding along the rail give it a push; it swings and settles like real clothes.
  const sw = [];          // [{ a: angle (deg), v: velocity }]
  let swRaf = 0, swLast = 0;
  function kick(i, dv) {
    if (T.reduced || !items[i]) return;
    const s = sw[i] || (sw[i] = { a: 0, v: 0 });
    s.v = Math.max(-260, Math.min(260, s.v + dv));
    if (!swRaf) { swLast = performance.now(); swRaf = requestAnimationFrame(stepSwing); }
  }
  function stepSwing(t) {
    const dt = Math.min(0.033, (t - swLast) / 1000); swLast = t;
    let energy = 0;
    items.forEach((it, i) => {
      const s = sw[i]; if (!s) return;
      s.v += (-90 * s.a - 5.5 * s.v) * dt;   // stiffness, damping
      s.a = Math.max(-14, Math.min(14, s.a + s.v * dt));
      energy += Math.abs(s.a) + Math.abs(s.v) * 0.05;
      const el = it.sw || (it.sw = it.el.querySelector(".g-swing"));
      el.style.transform = Math.abs(s.a) < 0.02 && Math.abs(s.v) < 0.05 ? "" : `rotate(${s.a.toFixed(2)}deg)`;
    });
    swRaf = energy > 0.05 ? requestAnimationFrame(stepSwing) : 0;
  }
  // Pieces that slide along the rail when the selection changes swing against the motion.
  function push(prev, next) {
    if (next < 0 && prev < 0) return;
    items.forEach((_, i) => {
      if (i === next) return kick(i, prev >= 0 ? (next > prev ? -40 : 40) : 30);
      const pivot = next >= 0 ? next : prev;
      const dir = Math.sign(i - pivot) || 1;
      const near = Math.max(0, 1 - (Math.abs(i - pivot) - 1) * 0.35);
      kick(i, (next >= 0 ? dir : -dir) * 55 * near);
    });
  }

  // ---------- Intro: logo, rail, garments drop ----------
  function intro(skip) {
    const loader = $("[data-loader]");
    const rail = $("[data-rail]");
    const ui = $("[data-rack-ui]");
    const header = document.querySelector("[data-site-header]");
    const finish = () => { ready = true; ui.classList.add("in"); header.style.opacity = ""; layout(); };
    if (skip || T.reduced) {
      loader.classList.add("out"); rail.classList.add("in"); finish(); return Promise.resolve();
    }
    header.style.opacity = "0";
    const seen = sessionStorage.getItem("tempo-seen");
    try { sessionStorage.setItem("tempo-seen", "1"); } catch (e) {}
    items.forEach((it) => (it.el.querySelector(".g-drop").style.transform = "translateY(-120vh)"));
    const imgs = items.map((it) => it.el.querySelector("img"));
    const loaded = Promise.race([Promise.all(imgs.map((im) => (im.decode ? im.decode().catch(() => {}) : 0))), new Promise((r) => setTimeout(r, 2500))]);
    return loaded.then(() => new Promise((resolve) => {
      setTimeout(() => {
        loader.classList.add("out");
        setTimeout(() => rail.classList.add("in"), 150);
        const order = items.map((_, i) => i);
        order.forEach((i, k) => {
          const drop = items[i].el.querySelector(".g-drop");
          const swing = items[i].el.querySelector(".g-swing");
          setTimeout(() => {
            drop.style.transform = "";
            drop.animate([
              { transform: "translateY(-120vh)" },
              { transform: "translateY(18px)", offset: 0.72 },
              { transform: "translateY(-6px)", offset: 0.86 },
              { transform: "translateY(0)" },
            ], { duration: 950, easing: "cubic-bezier(.45,0,.25,1)" });
            setTimeout(() => swing.classList.add("swing"), 640);
          }, 650 + k * 140);
        });
        setTimeout(() => { header.style.opacity = ""; finish(); resolve(); }, 650 + order.length * 140 + 700);
      }, seen ? 350 : 1100);
    }));
  }

  // ---------- Stage (product detail over the rack) ----------
  function flip(fromRect, toRect, src, dur = 700) {
    if (T.reduced || !fromRect || !toRect || !fromRect.width) return Promise.resolve();
    const img = document.createElement("img");
    img.className = "fly-clone"; img.src = src; img.alt = "";
    Object.assign(img.style, { left: toRect.left + "px", top: toRect.top + "px", width: toRect.width + "px", height: toRect.height + "px" });
    document.body.appendChild(img);
    const sx = fromRect.width / toRect.width, sy = fromRect.height / toRect.height;
    const a = img.animate([
      { transform: `translate(${fromRect.left - toRect.left}px, ${fromRect.top - toRect.top}px) scale(${sx}, ${sy})` },
      { transform: "translate(0,0) scale(1,1)" },
    ], { duration: dur, easing: "cubic-bezier(.22,1,.36,1)" });
    return new Promise((r) => (a.onfinish = () => { img.remove(); r(); }));
  }

  function openStage(i, { push = true, color } = {}) {
    const it = items[i]; if (!it) return;
    const stage = $("[data-stage]");
    const fromImg = it.el.querySelector("img");
    const fromRect = fromImg.getBoundingClientRect();
    const wasOpen = opened >= 0;
    opened = i; active = i;
    if (!mqMobile.matches) layoutDesktop();

    stageApi = T.PDP.mount(stage, {
      product: it.p, color: color || it.c.id, mode: "stage",
      onBack: () => history.state && history.state.tempo ? history.back() : closeStage(),
      onNav: (d) => go(d),
      onSwitch: (pid) => {
        let j = items.findIndex((x) => x.p.id === pid);
        if (j < 0) return (location.href = `product.html?id=${pid}`);
        openStage(j, { push: true });
      },
      onColor: (cid) => history.replaceState(history.state, "", `?p=${it.p.id}&c=${cid}`),
    });
    document.title = `${it.p.name} | TEMPO`;
    if (push) history[wasOpen ? "replaceState" : "pushState"]({ tempo: 1 }, "", `?p=${it.p.id}&c=${color || it.c.id}`);

    document.body.classList.add("stage-open", "locked");
    document.dispatchEvent(new Event("stage:change"));
    stage.classList.add("open"); stage.setAttribute("aria-hidden", "false");
    const target = stageApi.frontImg();
    if (!wasOpen && !T.reduced) {
      target.style.visibility = "hidden";
      requestAnimationFrame(() => {
        flip(fromRect, target.getBoundingClientRect(), it.c.front).then(() => { target.style.visibility = ""; stageApi.swing(); });
      });
    } else stageApi.swing();
    T.track("view_item", { id: it.p.id, color: color || it.c.id, price: it.p.price });
    setTimeout(() => stage.querySelector(".stage-panel").focus({ preventScroll: true }), wasOpen ? 0 : 500);
  }

  function closeStage() {
    if (opened < 0) return;
    const stage = $("[data-stage]");
    const it = items[opened];
    const src = stageApi && stageApi.frontImg();
    const fromRect = src && src.getBoundingClientRect();
    const ret = opened;
    opened = -1;
    if (/[?&]p=/.test(location.search)) history.replaceState(null, "", location.pathname);
    stage.classList.remove("open"); stage.setAttribute("aria-hidden", "true");
    document.body.classList.remove("stage-open", "locked");
    document.dispatchEvent(new Event("stage:change"));
    document.title = "TEMPO — Find Your Tempo | Athleticwear & Streetwear";
    if (!mqMobile.matches) { active = -1; layoutDesktop(); }
    const toImg = it.el.querySelector("img");
    toImg.style.visibility = "hidden";
    setTimeout(() => {
      flip(fromRect, toImg.getBoundingClientRect(), it.c.front, 600).then(() => {
        toImg.style.visibility = "";
        const s = it.el.querySelector(".g-swing"); s.classList.remove("swing", "nudge"); void s.offsetWidth; if (!T.reduced) s.classList.add("swing");
      });
    }, 60);
    items[ret].el.focus({ preventScroll: true });
  }

  function go(d) {
    if (opened < 0) return;
    const j = (opened + d + items.length) % items.length;
    const flipEl = document.querySelector("[data-stage] [data-flip]");
    if (T.reduced || !flipEl) return openStage(j);
    flipEl.animate([{ transform: "rotateY(0)", opacity: 1 }, { transform: `rotateY(${d * -80}deg)`, opacity: 0 }], { duration: 260, easing: "ease-in" })
      .onfinish = () => {
        openStage(j);
        const nf = document.querySelector("[data-stage] [data-flip]");
        nf && nf.animate([{ transform: `rotateY(${d * 80}deg)`, opacity: 0 }, { transform: "rotateY(0)", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.22,1,.36,1)" });
      };
    if (mqMobile.matches) items[j].el.scrollIntoView({ inline: "center", block: "nearest" });
  }

  function fromURL() {
    const q = new URLSearchParams(location.search);
    const pid = q.get("p"); if (!pid) return -1;
    const cid = q.get("c");
    let i = items.findIndex((x) => x.p.id === pid && (!cid || x.c.id === cid));
    if (i < 0) i = items.findIndex((x) => x.p.id === pid);
    return i;
  }

  // ---------- Wire up ----------
  function bind() {
    const rack = $("[data-rack]"), tilt = $("[data-rack-tilt]"), room = $("[data-showroom]");

    tilt.addEventListener("click", (e) => {
      const g = e.target.closest(".g"); if (!g || !ready) return;
      const i = +g.dataset.i;
      if (mqMobile.matches && i !== active) { g.scrollIntoView({ behavior: T.reduced ? "auto" : "smooth", inline: "center", block: "nearest" }); return; }
      openStage(i);
    });
    tilt.addEventListener("pointerover", (e) => {
      if (!fine || !ready || opened >= 0) return;
      const g = e.target.closest(".g"); if (g) setActive(+g.dataset.i);
    });
    rack.addEventListener("pointerleave", () => { if (fine && opened < 0) setActive(-1); });
    tilt.addEventListener("focusin", (e) => {
      const g = e.target.closest(".g"); if (!g || opened >= 0) return;
      if (mqMobile.matches) g.scrollIntoView({ inline: "center", block: "nearest" }); else setActive(+g.dataset.i);
    });
    tilt.addEventListener("keydown", (e) => {
      const g = e.target.closest(".g"); if (!g) return;
      const i = +g.dataset.i;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const j = Math.max(0, Math.min(items.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)));
        items[j].el.focus();
      }
    });
    let raf = 0;
    tilt.addEventListener("scroll", () => { if (!mqMobile.matches) return; cancelAnimationFrame(raf); raf = requestAnimationFrame(layoutMobile); }, { passive: true });

    // Rack drifts gently with the cursor
    if (fine && !T.reduced) {
      let tx = 0, ty = 0, cx = 0, cy = 0, tiltRaf = 0, lastX = null, lastT = 0;
      const tiltStep = () => {
        cx += (tx - cx) * 0.14; cy += (ty - cy) * 0.14;
        tilt.style.transform = `rotateY(${(cx * 5).toFixed(3)}deg) rotateX(${(-cy * 2).toFixed(3)}deg) translateX(${(-cx * 18).toFixed(2)}px)`;
        tiltRaf = Math.abs(tx - cx) + Math.abs(ty - cy) > 0.001 ? requestAnimationFrame(tiltStep) : 0;
      };
      room.addEventListener("pointermove", (e) => {
        if (mqMobile.matches || opened >= 0 || !ready) return;
        tilt.classList.add("live");
        tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5;
        if (!tiltRaf) tiltRaf = requestAnimationFrame(tiltStep);
        // brushing past a hanging piece gives it a push in the cursor's direction
        const now = performance.now();
        if (lastX !== null && now - lastT < 80) {
          const vx = (e.clientX - lastX) / Math.max(8, now - lastT); // px per ms
          if (Math.abs(vx) > 0.15) {
            items.forEach((it, i) => {
              const r = it.el.getBoundingClientRect();
              if (e.clientY < r.top || e.clientY > r.bottom) return;
              const d = Math.abs(e.clientX - (r.left + r.width / 2)) / (r.width * 0.5);
              if (d < 1) kick(i, -vx * 34 * (1 - d));
            });
          }
        }
        lastX = e.clientX; lastT = now;
      });
      room.addEventListener("pointerleave", () => { tx = 0; ty = 0; lastX = null; if (!tiltRaf) tiltRaf = requestAnimationFrame(tiltStep); });
    }

    const onMQ = () => {
      items.forEach((it) => { it.el.style.transform = ""; it.el.style.zIndex = ""; });
      tilt.style.transform = "";
      active = mqMobile.matches ? 0 : -1;
      layout();
    };
    mqMobile.addEventListener ? mqMobile.addEventListener("change", onMQ) : mqMobile.addListener(onMQ);
    addEventListener("resize", () => layout());

    addEventListener("popstate", () => {
      const i = fromURL();
      if (i >= 0) openStage(i, { push: false, color: new URLSearchParams(location.search).get("c") });
      else closeStage();
    });
    document.addEventListener("keydown", (e) => {
      if (opened < 0) return;
      if (e.key === "Escape" && !document.body.classList.contains("bag-open") && !document.querySelector(".modal.open")) {
        const z = document.querySelector("[data-stage] .zoom.open");
        if (z) return stageApi.closeZoom();
        history.state && history.state.tempo ? history.back() : closeStage();
      }
    });
  }

  document.addEventListener("catalog:ready", async (e) => {
    build(e.detail);
    bind();
    const deep = fromURL();
    if (mqMobile.matches) active = 0;
    if (deep >= 0) {
      await intro(true);
      if (mqMobile.matches) items[deep].el.scrollIntoView({ inline: "center", block: "nearest" });
      openStage(deep, { push: false, color: new URLSearchParams(location.search).get("c") });
    } else {
      await intro(false);
    }
  });
})();
