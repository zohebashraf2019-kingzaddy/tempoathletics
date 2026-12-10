/* TEMPO — product detail experience. Used by the rack's stage (index.html) and by product.html.
   Tempo.PDP.mount(root, { product, color, mode: "stage" | "page", onBack, onNav(dir), onSwitch(id, color) }) */
(function () {
  const T = window.Tempo;
  const { esc, money, icon } = T;

  function availability(p, c, size) {
    const low = T.catalog.lowStockAt;
    if (size) {
      const n = T.stockOf(p, c, size);
      if (!n) return { cls: "out", text: `Size ${size} is sold out` };
      if (n <= low) return { cls: "low", text: `Only ${n} left in ${size}` };
      return { cls: "", text: "In stock, ready to ship" };
    }
    const total = T.totalStock(p, c);
    if (!total) return { cls: "out", text: "Sold out in this color" };
    if (p.sizes.some((s) => { const n = T.stockOf(p, c, s); return n > 0 && n <= low; })) return { cls: "low", text: "Low stock in some sizes" };
    return { cls: "", text: "In stock" };
  }

  function related(p) {
    const others = T.catalog.products.filter((x) => x.id !== p.id && x.status === "available");
    others.sort((a, b) => (b.gender === p.gender) - (a.gender === p.gender));
    return others.slice(0, 3);
  }

  function mount(root, opts) {
    const p = opts.product;
    const st = { color: T.color(p, opts.color).id, size: null, qty: 1, view: "front" };
    const c = () => T.color(p, st.color);
    const page = opts.mode === "page";

    root.innerHTML = `
      <div class="stage-view">
        ${page ? `<a class="back-to-rack" href="index.html">${icon.left} Back to rack</a>` : `<button class="back-to-rack" type="button" data-back>${icon.left} Back to rack</button>`}
        <div class="stage-rail" aria-hidden="true"></div>
        <div class="stage-garment" data-zoom-open title="Click to zoom">
          <div class="g-swing" data-swing>
            <div class="flip" data-flip>
              <div class="face front" data-front></div>
              <div class="face rear" data-rear></div>
            </div>
          </div>
        </div>
        <div class="view-toggle" role="group" aria-label="View">
          <button type="button" data-view="front" aria-pressed="true">Front</button>
          <button type="button" data-view="back" aria-pressed="false">Back</button>
        </div>
        ${opts.onNav ? `<div class="stage-arrows"><button class="round-btn" type="button" data-nav="-1" aria-label="Previous garment">${icon.left}</button><button class="round-btn" type="button" data-nav="1" aria-label="Next garment">${icon.right}</button></div>` : ""}
      </div>
      <div class="stage-panel" tabindex="-1">
        <span class="eyebrow">${esc(T.genderLabel(p.gender))} · ${esc(p.category)}</span>
        ${page ? `<h1 class="pdp-name">${esc(p.name)}</h1>` : `<h2 class="pdp-name" id="stage-title">${esc(p.name)}</h2>`}
        <div class="pdp-price"><span>${money(p.price)}</span><span class="avail" data-avail></span></div>
        <p class="pdp-desc">${esc(p.description)}</p>
        <div class="opt">
          <div class="opt-head"><span>Color</span><span class="val" data-color-name></span></div>
          <div class="swatches" role="radiogroup" aria-label="Color">
            ${p.colors.map((x) => `<button type="button" role="radio" class="swatch" style="background:${x.swatch}" aria-label="${esc(x.name)}" data-color="${x.id}"></button>`).join("")}
          </div>
        </div>
        <div class="opt">
          <div class="opt-head"><span>Size</span><button type="button" class="link" data-size-guide>Size guide</button></div>
          <div class="sizes" role="radiogroup" aria-label="Size" data-sizes></div>
          <div class="size-note" data-size-note aria-live="polite"></div>
        </div>
        <div class="qty-row">
          <div class="qty" aria-label="Quantity"><button type="button" data-q="-1" aria-label="Decrease quantity">−</button><output data-qv>1</output><button type="button" data-q="1" aria-label="Increase quantity">+</button></div>
          <button class="btn" type="button" data-add data-magnetic>Add to bag</button>
        </div>
        <button class="btn btn-ghost btn-block buy-now" type="button" data-buy>Buy now</button>
        <form class="notify" data-notify hidden><label class="sr-only" for="notify-email">Email for restock alert</label><input id="notify-email" type="email" placeholder="Email me when it's back" required><button class="btn" type="submit">Notify me</button></form>
        <div class="ship-line">
          <div>${icon.truck}<span>Free US shipping on orders over ${money(T.catalog.freeShippingThreshold)}. Otherwise ${money(T.catalog.flatShipping)} flat.</span></div>
          <div>${icon.ret}<span>Easy returns within 30 days on unworn pieces.</span></div>
          <div>${icon.lock}<span>Secure checkout through Stripe.</span></div>
        </div>
        <div class="acc">
          <details open><summary>Design details</summary><div class="acc-body"><ul>${p.details.map((d) => `<li>${esc(d)}</li>`).join("")}</ul></div></details>
          <details><summary>Fit</summary><div class="acc-body">${esc(p.fit || "True to size.")}</div></details>
          <details><summary>Shipping &amp; returns</summary><div class="acc-body">Orders ship from the US within 1–3 business days. Returns are accepted within 30 days for unworn items with tags. <a href="shipping-returns.html">Full policy</a></div></details>
        </div>
        <div class="related"><span class="eyebrow">Pairs with</span>
          <div class="related-grid">${related(p).map((r) => page
            ? `<a href="product.html?id=${r.id}"><img src="${T.thumb(r.colors[0].front)}" alt=""><b>${esc(r.name.replace(/^TEMPO /, ""))}</b><span>${money(r.price)}</span></a>`
            : `<button type="button" data-switch="${r.id}"><img src="${T.thumb(r.colors[0].front)}" alt=""><b>${esc(r.name.replace(/^TEMPO /, ""))}</b><span>${money(r.price)}</span></button>`).join("")}
          </div>
        </div>
      </div>
      <div class="sticky-buy"><div class="meta">${esc(p.name.replace(/^TEMPO /, ""))}<span data-sticky-sub></span></div><button class="btn" type="button" data-add>Add to bag</button></div>
      <div class="zoom" data-zoom aria-hidden="true"><img alt="" data-zoom-img></div>`;

    const $ = (s) => root.querySelector(s);
    const $$ = (s) => Array.from(root.querySelectorAll(s));

    function paintGarment(animate) {
      const col = c();
      const doPaint = () => {
        $("[data-front]").innerHTML = T.garmentHTML(col.front, `${p.name} in ${col.name}, front view`, true);
        $("[data-rear]").innerHTML = T.garmentHTML(col.back, `${p.name} in ${col.name}, back view`, true);
      };
      if (!animate || T.reduced) return doPaint();
      root.classList.add("swapping");
      setTimeout(() => { doPaint(); requestAnimationFrame(() => root.classList.remove("swapping")); }, 220);
    }
    function paintOptions() {
      const col = c();
      $$("[data-color]").forEach((b) => b.setAttribute("aria-checked", String(b.dataset.color === col.id)));
      $("[data-color-name]").textContent = col.name;
      $("[data-sizes]").innerHTML = p.sizes.map((s) => {
        const n = T.stockOf(p, col, s);
        return `<button type="button" role="radio" class="size${n ? "" : " soldout"}" aria-checked="${st.size === s}" aria-label="${s}${n ? (n <= T.catalog.lowStockAt ? `, only ${n} left` : "") : ", sold out"}" data-size="${s}">${s}${n && n <= T.catalog.lowStockAt ? '<span class="dot"></span>' : ""}</button>`;
      }).join("");
      const a = availability(p, col, st.size);
      const av = $("[data-avail]"); av.className = "avail " + a.cls; av.textContent = a.text;
      const soldSel = st.size && !T.stockOf(p, col, st.size);
      $$("[data-add]").forEach((b) => { b.disabled = !!soldSel || !T.totalStock(p, col); b.textContent = soldSel || !T.totalStock(p, col) ? "Sold out" : "Add to bag"; });
      $("[data-buy]").disabled = !!soldSel || !T.totalStock(p, col);
      $("[data-notify]").hidden = !(soldSel || !T.totalStock(p, col));
      $("[data-qv]").textContent = st.qty;
      $("[data-sticky-sub]").textContent = `${money(p.price)} · ${col.name}${st.size ? " · " + st.size : ""}`;
      const note = $("[data-size-note]");
      if (st.size && !soldSel) { note.className = "size-note"; note.textContent = a.text; }
    }
    function setView(v) {
      st.view = v;
      $("[data-flip]").classList.toggle("back", v === "back");
      $$("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === v)));
    }
    function add(goCheckout, fromEl) {
      const note = $("[data-size-note]");
      if (!st.size) {
        note.className = "size-note warn"; note.textContent = "Pick a size first.";
        $(".sizes .size:not(.soldout)") && $(".sizes .size:not(.soldout)").focus();
        if (innerWidth <= 900) $("[data-sizes]").scrollIntoView({ behavior: T.reduced ? "auto" : "smooth", block: "center" });
        return;
      }
      const n = T.addToBag(p.id, st.color, st.size, st.qty);
      if (!n) { note.className = "size-note warn"; note.textContent = "You already have every one we have in this size in your bag."; return; }
      if (goCheckout) { location.href = "checkout.html"; return; }
      if (n < st.qty) T.toast(`Only ${n} more available, added ${n}.`);
      T.flyToBag(T.thumb(c().front), fromEl || $(".stage-garment"));
      setTimeout(T.openBag, T.reduced ? 0 : 750);
    }

    root.addEventListener("click", (e) => {
      const t = e.target;
      const b = (s) => t.closest(s);
      if (b("[data-back]")) return opts.onBack && opts.onBack();
      if (b("[data-nav]")) return opts.onNav(parseInt(b("[data-nav]").dataset.nav, 10));
      if (b("[data-view]")) return setView(b("[data-view]").dataset.view);
      if (b("[data-color]")) {
        const id = b("[data-color]").dataset.color; if (id === st.color) return;
        st.color = id; paintGarment(true); paintOptions(); opts.onColor && opts.onColor(id); return;
      }
      if (b("[data-size]")) {
        st.size = b("[data-size]").dataset.size; st.qty = 1;
        const n = T.stockOf(p, c(), st.size);
        paintOptions();
        root.querySelector(`[data-size="${st.size}"]`).focus();
        if (!n) { const note = $("[data-size-note]"); note.className = "size-note"; note.textContent = "Sold out. Leave your email and we'll tell you when it's back."; }
        return;
      }
      if (b("[data-q]")) {
        const max = st.size ? Math.max(1, Math.min(10, T.stockOf(p, c(), st.size))) : 10;
        st.qty = Math.max(1, Math.min(max, st.qty + parseInt(b("[data-q]").dataset.q, 10))); $("[data-qv]").textContent = st.qty; return;
      }
      if (b("[data-add]")) return add(false, b("[data-add]"));
      if (b("[data-buy]")) return add(true);
      if (b("[data-size-guide]")) return T.sizeGuide(p);
      if (b("[data-switch]")) return opts.onSwitch && opts.onSwitch(b("[data-switch]").dataset.switch);
      if (b("[data-zoom-open]") && !b(".view-toggle")) return openZoom();
      if (b("[data-zoom]")) return closeZoom();
    });
    root.querySelector("[data-notify]").addEventListener("submit", (e) => {
      e.preventDefault();
      const email = e.target.querySelector("input").value.trim();
      if (T.subscribe(email, `restock:${p.id}:${st.color}:${st.size || "any"}`)) { e.target.innerHTML = `<p style="margin:0">Got it. We'll email ${esc(email)} when it's back.</p>`; }
      else T.toast("Enter a valid email address.");
    });
    // Arrow keys: switch views in the garment area
    root.querySelector(".stage-view").addEventListener("keydown", (e) => {
      if (e.target.closest("input")) return;
      if (e.key === "ArrowLeft" && opts.onNav) opts.onNav(-1);
      if (e.key === "ArrowRight" && opts.onNav) opts.onNav(1);
    });

    // Zoom: full-screen image that pans with the pointer
    function openZoom() {
      const z = $("[data-zoom]"), img = $("[data-zoom-img]");
      img.src = st.view === "back" ? c().back : c().front;
      z.classList.add("open"); z.setAttribute("aria-hidden", "false");
    }
    function closeZoom() { const z = $("[data-zoom]"); z.classList.remove("open"); z.setAttribute("aria-hidden", "true"); }
    $("[data-zoom]").addEventListener("pointermove", (e) => {
      const img = $("[data-zoom-img]");
      const x = (e.clientX / innerWidth - 0.5) * -60, y = (e.clientY / innerHeight - 0.5) * -60;
      img.style.transform = `translate(calc(-50% + ${x}%), calc(-50% + ${y}%))`;
    });

    paintGarment(false); paintOptions(); setView("front");
    T.initMagnetic(root);
    return {
      swing() { const s = $("[data-swing]"); s.classList.remove("swing"); void s.offsetWidth; if (!T.reduced) s.classList.add("swing"); },
      frontImg() { return $("[data-front] img"); },
      get color() { return st.color; },
      closeZoom,
    };
  }

  function productLD(p) {
    return {
      "@context": "https://schema.org", "@type": "ProductGroup", name: p.name, description: p.description,
      brand: { "@type": "Brand", name: "TEMPO" }, productGroupID: p.id, variesBy: ["https://schema.org/color", "https://schema.org/size"],
      hasVariant: p.colors.flatMap((c) => p.sizes.map((s) => ({
        "@type": "Product", name: `${p.name} ${c.name} ${s}`, sku: `${p.id}-${c.id}-${s}`, color: c.name, size: s,
        image: new URL(c.front, location.href).href,
        offers: { "@type": "Offer", price: p.price.toFixed(2), priceCurrency: "USD",
          availability: T.stockOf(p, c, s) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          url: new URL(`product.html?id=${p.id}&c=${c.id}`, location.href).href },
      }))),
    };
  }

  T.PDP = { mount, productLD };
})();
