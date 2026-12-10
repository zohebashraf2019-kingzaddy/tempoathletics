/* TEMPO — shared shell: header, menu, search, catalog, bag drawer, product cards, reveals.
   Every page loads this first. Product data comes from data/products.json. */
(function () {
  // ---- Site settings (edit before launch) ----
  const CONFIG = {
    contactEmail: "hello@tempoathletics.com",
    ga4Id: "",        // e.g. "G-XXXXXXXXXX" — loads only after the visitor accepts cookies
    metaPixelId: "",  // e.g. "1234567890"   — loads only after the visitor accepts cookies
  };

  const BAG_KEY = "tempo-bag-v2";
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const state = { catalog: null };
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const money = (n) => "$" + Number(n).toFixed(2).replace(/\.00$/, "");

  // ---------- Catalog ----------
  async function loadCatalog() {
    if (state.catalog) return state.catalog;
    const res = await fetch("data/products.json", { cache: "no-cache" });
    if (!res.ok) throw new Error("Catalog unavailable");
    state.catalog = await res.json();
    return state.catalog;
  }
  const product = (id) => state.catalog && state.catalog.products.find((p) => p.id === id);
  const color = (p, cid) => (p && (p.colors.find((c) => c.id === cid) || p.colors[0])) || null;
  const stockOf = (p, c, size) => (c && c.stock ? Number(c.stock[size] || 0) : 10);
  const totalStock = (p, c) => p.sizes.reduce((s, z) => s + stockOf(p, c, z), 0);
  const thumb = (src) => src.replace(/\.webp$/, "-sm.webp");
  const genderLabel = (g) => ({ men: "Men", women: "Women", unisex: "Unisex" }[g] || "");

  // ---------- Bag ----------
  function readBag() { try { return JSON.parse(localStorage.getItem(BAG_KEY)) || []; } catch (e) { return []; } }
  function writeBag(items) {
    try { localStorage.setItem(BAG_KEY, JSON.stringify(items)); } catch (e) {}
    renderBag();
    document.dispatchEvent(new CustomEvent("bag:change", { detail: items }));
  }
  const same = (a, b) => a.id === b.id && a.color === b.color && a.size === b.size;
  function inBag(id, cid, size) { const h = readBag().find((i) => same(i, { id, color: cid, size })); return h ? h.qty : 0; }
  // Returns how many were actually added (capped by stock and 10 per line).
  function addToBag(id, cid, size, qty = 1) {
    const p = product(id), c = color(p, cid);
    if (!p || !c) return 0;
    const items = readBag();
    const line = { id, color: c.id, size };
    const hit = items.find((i) => same(i, line));
    const have = hit ? hit.qty : 0;
    const cap = Math.min(10, stockOf(p, c, size));
    const add = Math.max(0, Math.min(qty, cap - have));
    if (!add) return 0;
    if (hit) hit.qty += add; else items.push({ ...line, qty: add });
    writeBag(items);
    track("add_to_cart", { id, color: c.id, size, qty: add, price: p.price });
    return add;
  }
  function setQty(key, qty) {
    const [id, cid, size] = key.split("|");
    let items = readBag();
    const p = product(id), c = color(p, cid);
    const max = Math.min(10, stockOf(p, c, size));
    if (qty <= 0) items = items.filter((i) => !same(i, { id, color: cid, size }));
    else items.forEach((i) => { if (same(i, { id, color: cid, size })) i.qty = Math.min(max, qty); });
    writeBag(items);
  }
  function clearBag() { writeBag([]); }
  function totals(items) {
    const c = state.catalog;
    const subtotal = items.reduce((s, i) => { const p = product(i.id); return p ? s + p.price * i.qty : s; }, 0);
    const shipping = subtotal === 0 || subtotal >= c.freeShippingThreshold ? 0 : c.flatShipping;
    return { subtotal, shipping, total: subtotal + shipping, count: items.reduce((s, i) => s + i.qty, 0) };
  }

  // ---------- Icons ----------
  const icon = {
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>',
    user: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M5 8h14l-1 13H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M3 7h18M3 12h18M3 17h12"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    left: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m9 5 7 7-7 7"/></svg>',
    truck: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 6h12v10H2zM14 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/></svg>',
    ret: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 12a8 8 0 1 0 3-6.3"/><path d="M4 4v4h4"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="11" width="14" height="10"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
  };

  // Matte-black hanger, drawn once and reused on the rack and product stage.
  const HANGER = `<span class="hanger" aria-hidden="true"><svg viewBox="0 0 200 110">
    <defs><linearGradient id="hg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#3a3b3d"/><stop offset="1" stop-color="#0d0d0e"/></linearGradient></defs>
    <path d="M100 44 V27 C100 18 108 12 116 13 C125 14 128 24 121 29" fill="none" stroke="#9ea3a8" stroke-width="4.5" stroke-linecap="round"/>
    <path d="M100 44 L14 95 Q5 101 14 104 L186 104 Q195 101 186 95 Z" fill="none" stroke="url(#hg)" stroke-width="7" stroke-linejoin="round"/>
    <rect x="93" y="38" width="14" height="12" rx="4" fill="#111"/>
  </svg></span>`;
  const garmentHTML = (src, alt, eager) =>
    `${HANGER}<span class="g-img"><img src="${esc(src)}" alt="${esc(alt)}" draggable="false" decoding="async"${eager ? "" : ' loading="lazy"'}></span>`;

  // ---------- Shell ----------
  function header(active) {
    const a = (href, label, key) => `<a href="${href}"${active === key ? ' aria-current="page"' : ""}>${label}</a>`;
    return `
    <a class="sr-only" href="#main">Skip to content</a>
    <header class="site-header" data-site-header>
      <div class="bar">
        <nav class="nav-left" aria-label="Main">
          <button class="icon-btn menu-btn" type="button" data-menu aria-label="Open menu" aria-expanded="false">${icon.menu}</button>
          ${a("shop.html", "Shop", "shop")}${a("shop.html?c=men", "Men", "men")}${a("shop.html?c=women", "Women", "women")}${a("collections.html", "Collections", "collections")}
        </nav>
        <a class="brand" href="index.html" aria-label="TEMPO home"><img src="assets/logos/tempo-oval-black.png" alt="TEMPO" width="77" height="40"></a>
        <div class="nav-right">
          <button class="icon-btn" type="button" data-search aria-label="Search">${icon.search}</button>
          <a class="icon-btn hide-m" href="account.html" aria-label="Account">${icon.user}</a>
          <button class="icon-btn" type="button" data-open-bag aria-label="Shopping bag">${icon.bag}<span class="bag-count" data-bag-count data-n="0">0</span></button>
        </div>
      </div>
    </header>
    <nav class="mobile-menu" aria-label="Mobile" data-mobile-menu>
      <button class="icon-btn close" type="button" data-menu-close aria-label="Close menu">${icon.close}</button>
      <a class="big" href="shop.html">Shop</a><a class="big" href="shop.html?c=men">Men</a><a class="big" href="shop.html?c=women">Women</a><a class="big" href="collections.html">Collections</a>
      <div class="small"><a href="account.html">Account</a><a href="track.html">Track order</a><a href="about.html">About</a><a href="faq.html">FAQ</a><a href="contact.html">Contact</a></div>
    </nav>`;
  }

  function footer() {
    return `
    <footer class="site-footer">
      <div class="wrap">
        <div class="foot-grid">
          <div class="foot-brand"><img src="assets/logos/tempo-runner-wordmark-white.png" alt="TEMPO" width="140" height="54"><p>Built for motion. Move at your own pace.</p></div>
          <div><h4>Shop</h4><ul><li><a href="shop.html">Shop all</a></li><li><a href="shop.html?c=men">Men</a></li><li><a href="shop.html?c=women">Women</a></li><li><a href="collections.html">Collections</a></li></ul></div>
          <div><h4>Help</h4><ul><li><a href="size-guide.html">Size guide</a></li><li><a href="shipping-returns.html">Shipping &amp; returns</a></li><li><a href="track.html">Track an order</a></li><li><a href="faq.html">FAQ</a></li><li><a href="contact.html">Contact</a></li></ul></div>
          <div><h4>TEMPO</h4><ul><li><a href="about.html">About TEMPO</a></li><li><a href="account.html">Account</a></li><li><a href="privacy.html">Privacy policy</a></li><li><a href="terms.html">Terms</a></li></ul></div>
        </div>
        <div class="foot-base"><span>© ${new Date().getFullYear()} TEMPO Athletics. Find your tempo.</span><button type="button" data-consent-open>Cookie settings</button></div>
      </div>
      <div class="foot-word" aria-hidden="true">TEMPO</div>
    </footer>`;
  }

  function overlays() {
    return `
    <div class="scrim" data-scrim></div>
    <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="bag-title" aria-hidden="true" data-drawer>
      <div class="drawer-head"><h2 id="bag-title">Your bag <span data-bag-count-text></span></h2>
        <button class="icon-btn" type="button" data-close-bag aria-label="Close bag">${icon.close}</button></div>
      <div class="drawer-body" data-bag-body></div>
      <div class="drawer-foot" data-bag-foot></div>
    </aside>
    <div class="search" role="dialog" aria-modal="true" aria-label="Search" data-search-panel>
      <div class="search-row">${icon.search.replace("<svg", '<svg width="24" height="24"')}
        <label class="sr-only" for="q">Search products</label>
        <input id="q" type="search" placeholder="Search TEMPO" autocomplete="off" data-search-input>
        <button class="icon-btn" type="button" data-search-close aria-label="Close search">${icon.close}</button></div>
      <div class="search-results" data-search-results></div>
    </div>
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" data-modal>
      <div class="modal-card"><button class="icon-btn" type="button" data-modal-close aria-label="Close">${icon.close}</button><div data-modal-body></div></div>
    </div>
    <div class="consent" role="dialog" aria-label="Cookie preferences" data-consent>
      <strong>Cookies</strong><p style="margin:6px 0 0">We use analytics and advertising cookies only if you allow them. Essential storage (your bag) always stays on.</p>
      <div class="btns"><button class="btn btn-light" type="button" data-consent-yes>Allow</button><button class="btn btn-outline-light" type="button" data-consent-no>Essential only</button></div>
    </div>
    <div class="toast" role="status" aria-live="polite" data-toast></div>`;
  }

  // ---------- Bag drawer ----------
  function lineItemHTML(i, editable = true) {
    const p = product(i.id), c = color(p, i.color);
    if (!p || !c) return "";
    const key = `${i.id}|${c.id}|${i.size}`;
    return `
      <div class="line-item">
        <a href="product.html?id=${p.id}&c=${c.id}"><img src="${thumb(c.front)}" alt=""></a>
        <div>
          <div class="li-name">${esc(p.name)}</div>
          <div class="li-sub">${esc(c.name)} · Size ${esc(i.size)}</div>
          ${editable ? `
          <div style="display:flex;align-items:center">
            <div class="qty" aria-label="Quantity for ${esc(p.name)}">
              <button type="button" data-qty="${key}|${i.qty - 1}" aria-label="Decrease quantity">−</button>
              <span>${i.qty}</span>
              <button type="button" data-qty="${key}|${i.qty + 1}" aria-label="Increase quantity">+</button>
            </div>
            <button type="button" class="remove" data-qty="${key}|0">Remove</button>
          </div>` : `<div class="li-sub">Qty ${i.qty}</div>`}
        </div>
        <div><strong>${money(p.price * i.qty)}</strong></div>
      </div>`;
  }
  function renderBag() {
    if (!state.catalog) return;
    // Drop lines whose product or color was removed from the catalog.
    const items = readBag().filter((i) => { const p = product(i.id); return p && p.colors.some((c) => c.id === i.color); });
    const t = totals(items);
    $$("[data-bag-count]").forEach((el) => { el.textContent = t.count; el.dataset.n = t.count; });
    const ct = $("[data-bag-count-text]"); if (ct) ct.textContent = t.count ? `(${t.count})` : "";
    const body = $("[data-bag-body]"), foot = $("[data-bag-foot]");
    if (!body) return;
    if (!items.length) {
      body.innerHTML = `<div class="empty"><img src="assets/logos/tempo-runner-black.png" alt=""><p><strong>Your bag is empty.</strong><br>Pull something off the rack.</p><a class="btn" href="index.html">Back to the rack</a></div>`;
      foot.innerHTML = ""; return;
    }
    body.innerHTML = items.map((i) => lineItemHTML(i, true)).join("");
    const th = state.catalog.freeShippingThreshold, left = th - t.subtotal;
    foot.innerHTML = `
      <div class="ship-meter">${left > 0 ? `You're ${money(left)} away from free shipping` : "Free shipping unlocked"}<div class="bar"><span style="width:${Math.min(100, (t.subtotal / th) * 100)}%"></span></div></div>
      <div class="totals"><div><span>Subtotal</span><span>${money(t.subtotal)}</span></div><div><span>Shipping</span><span>${t.shipping ? money(t.shipping) : "Free"}</span></div><div><span>Tax &amp; discount codes</span><span>At payment</span></div>
      <div class="grand"><span>Total</span><span>${money(t.total)}</span></div></div>
      <a class="btn btn-block" href="checkout.html">Checkout</a>`;
  }

  // ---------- Panels ----------
  let lastFocus = null;
  function openBag() {
    lastFocus = document.activeElement;
    document.body.classList.add("bag-open");
    $("[data-drawer]").setAttribute("aria-hidden", "false");
    setTimeout(() => $("[data-close-bag]").focus(), 60);
  }
  function closeBag() {
    document.body.classList.remove("bag-open");
    $("[data-drawer]").setAttribute("aria-hidden", "true");
    if (lastFocus) lastFocus.focus();
  }
  function openSearch() { document.body.classList.add("search-open"); setTimeout(() => $("[data-search-input]").focus(), 80); runSearch(""); }
  function closeSearch() { document.body.classList.remove("search-open"); }
  function runSearch(q) {
    const box = $("[data-search-results]"); if (!box || !state.catalog) return;
    q = q.trim().toLowerCase();
    const hits = [];
    state.catalog.products.forEach((p) => p.colors.forEach((c) => {
      const hay = `${p.name} ${c.name} ${p.category} ${genderLabel(p.gender)} ${p.description}`.toLowerCase();
      if (!q || q.split(/\s+/).every((w) => hay.includes(w))) hits.push({ p, c });
    }));
    box.innerHTML = hits.length ? hits.map(({ p, c }) => `<a href="product.html?id=${p.id}&c=${c.id}"><img src="${thumb(c.front)}" alt=""><b>${esc(p.name)}</b><span>${esc(c.name)} · ${money(p.price)}</span></a>`).join("")
      : `<p style="grid-column:1/-1;color:var(--mute)">Nothing matches “${esc(q)}”. Try “jersey”, “tank” or “shorts”.</p>`;
  }
  function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    document.body.classList.toggle("locked", open);
    const b = $("[data-menu]"); if (b) b.setAttribute("aria-expanded", String(open));
  }
  function modal(html) { $("[data-modal-body]").innerHTML = html; $("[data-modal]").classList.add("open"); setTimeout(() => $("[data-modal-close]").focus(), 40); }
  function closeModal() { $("[data-modal]").classList.remove("open"); }
  function sizeGuide(p) {
    const chart = p && p.sizeChart;
    modal(`<span class="eyebrow">Size guide</span><h2 id="modal-title" class="h2" style="margin:10px 0 8px">${esc(p ? p.name : "TEMPO sizing")}</h2>
      ${p ? `<p style="color:var(--mute);margin:0">${esc(p.fit || "")}</p>` : ""}
      ${chart ? `<table class="chart"><thead><tr>${chart.headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${chart.rows.map((r) => `<tr>${r.map((v) => `<td>${esc(v)}</td>`).join("")}</tr>`).join("")}</tbody></table>
        <p class="fine">Garment measurements, laid flat. Measure a piece you love and compare.</p>`
      : `<p style="margin-top:16px">Detailed measurements for this piece are coming soon. Between sizes? <a href="contact.html">Ask us</a> and we'll help you pick.</p>`}
      <p style="margin-top:16px"><a href="size-guide.html">See the full size guide</a></p>`);
  }
  let toastTimer;
  function toast(msg) { const el = $("[data-toast]"); el.textContent = msg; el.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove("show"), 2400); }

  // Animate a thumbnail from a point on the page into the bag icon, then bump the icon.
  function flyToBag(src, fromEl) {
    const bag = $("[data-open-bag]");
    const done = () => { bag.classList.remove("bag-bump"); void bag.offsetWidth; bag.classList.add("bag-bump"); };
    if (reduced || !fromEl) return done();
    const a = fromEl.getBoundingClientRect(), b = bag.getBoundingClientRect();
    const img = document.createElement("img"); img.src = src; img.className = "fly-dot"; img.alt = "";
    img.style.left = a.left + a.width / 2 - 32 + "px"; img.style.top = a.top + a.height / 2 - 32 + "px";
    document.body.appendChild(img);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
    img.animate([{ transform: "translate(0,0) scale(1.6)", opacity: 1 }, { transform: `translate(${dx * 0.5}px,${dy - 80}px) scale(1)`, opacity: 1, offset: 0.5 }, { transform: `translate(${dx}px,${dy}px) scale(.2)`, opacity: 0.3 }],
      { duration: 750, easing: "cubic-bezier(.5,0,.3,1)" }).onfinish = () => { img.remove(); done(); };
  }

  // ---------- Product cards (featured, shop, related) ----------
  function cardHTML(p, cid) {
    const c = color(p, cid);
    const left = totalStock(p, c);
    const badge = left === 0 ? '<span class="badge out">Sold out</span>' : left <= state.catalog.lowStockAt * 2 ? '<span class="badge">Low stock</span>' : "";
    return `
    <article class="card" data-card="${p.id}" data-color="${c.id}">
      <a class="card-media" href="product.html?id=${p.id}&c=${c.id}" aria-label="${esc(p.name)}, ${esc(c.name)}">
        ${badge}<img class="main" src="${thumb(c.front)}" alt="${esc(p.name)} in ${esc(c.name)}, front" loading="lazy"><img class="alt" src="${thumb(c.back)}" alt="" loading="lazy">
      </a>
      <div class="quick" aria-label="Quick add">${quickHTML(p, c)}</div>
      <div class="card-info"><a href="product.html?id=${p.id}&c=${c.id}">${esc(p.name.replace(/^TEMPO /, ""))}</a><span class="p">${money(p.price)}</span></div>
      ${p.colors.length > 1 ? `<div class="dots" role="group" aria-label="Colors">${p.colors.map((x) => `<button type="button" style="background:${x.swatch}" aria-label="${esc(x.name)}" aria-pressed="${x.id === c.id}" data-card-color="${x.id}"></button>`).join("")}</div>` : `<div class="dots"><span style="font-size:12px;color:var(--mute)">${esc(c.name)}</span></div>`}
    </article>`;
  }
  function quickHTML(p, c) {
    return `<span class="lbl">Quick add · ${esc(c.name)}</span><div class="sizes">${p.sizes.map((s) => { const n = stockOf(p, c, s); return `<button type="button" class="size${n ? "" : " soldout"}" ${n ? "" : "disabled"} data-quick="${p.id}|${c.id}|${s}" aria-label="Add size ${s}${n ? "" : ", sold out"}">${s}</button>`; }).join("")}</div>`;
  }

  // ---------- Motion helpers ----------
  function initReveals(root = document) {
    const els = $$(".reveal, .split-line", root);
    if (reduced || !("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    els.forEach((e) => io.observe(e));
  }
  function initMagnetic(root = document) {
    if (reduced || !matchMedia("(pointer:fine)").matches) return;
    $$("[data-magnetic]", root).forEach((el) => {
      el.addEventListener("pointermove", (e) => {
        const r = el.getBoundingClientRect();
        el.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.22}px, ${(e.clientY - r.top - r.height / 2) * 0.3}px)`;
      });
      el.addEventListener("pointerleave", () => (el.style.transform = ""));
    });
  }
  function initHeader() {
    const h = $("[data-site-header]");
    const solidAlways = document.body.dataset.header !== "clear";
    const upd = () => h.classList.toggle("solid", solidAlways || scrollY > innerHeight * 0.85 || document.body.classList.contains("stage-open"));
    upd(); addEventListener("scroll", upd, { passive: true });
    document.addEventListener("stage:change", upd);
  }

  // ---------- Consent-gated analytics ----------
  const CONSENT_KEY = "tempo-consent";
  function track(name, data) {
    try {
      if (window.gtag) gtag("event", name, data);
      if (window.fbq) fbq("track", name === "add_to_cart" ? "AddToCart" : name, data);
    } catch (e) {}
  }
  function loadAnalytics() {
    if (CONFIG.ga4Id && !window.gtag) {
      const s = document.createElement("script"); s.async = true; s.src = `https://www.googletagmanager.com/gtag/js?id=${CONFIG.ga4Id}`; document.head.appendChild(s);
      window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); }; gtag("js", new Date()); gtag("config", CONFIG.ga4Id);
    }
    if (CONFIG.metaPixelId && !window.fbq) {
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
      fbq("init", CONFIG.metaPixelId); fbq("track", "PageView");
    }
  }
  function initConsent() {
    const box = $("[data-consent]");
    const hasTrackers = CONFIG.ga4Id || CONFIG.metaPixelId;
    let v = null; try { v = localStorage.getItem(CONSENT_KEY); } catch (e) {}
    if (v === "yes") loadAnalytics();
    if (hasTrackers && !v) box.classList.add("show");
    const set = (val) => { try { localStorage.setItem(CONSENT_KEY, val); } catch (e) {} box.classList.remove("show"); if (val === "yes") loadAnalytics(); };
    $("[data-consent-yes]").onclick = () => set("yes");
    $("[data-consent-no]").onclick = () => set("no");
    document.addEventListener("click", (e) => { if (e.target.closest("[data-consent-open]")) box.classList.add("show"); });
  }

  // Email signups (newsletter, back-in-stock). Saved in this browser until an email provider is connected — see README.
  function subscribe(email, topic) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false;
    try { const k = "tempo-signups"; const all = JSON.parse(localStorage.getItem(k) || "[]"); all.push({ email, topic, at: Date.now() }); localStorage.setItem(k, JSON.stringify(all)); } catch (e) {}
    track("sign_up", { method: topic });
    return true;
  }

  // ---------- Init ----------
  async function init() {
    const active = document.body.dataset.page || "";
    document.body.insertAdjacentHTML("afterbegin", header(active));
    if (!document.body.hasAttribute("data-no-footer")) document.body.insertAdjacentHTML("beforeend", footer());
    document.body.insertAdjacentHTML("beforeend", overlays());
    initHeader(); initConsent();

    document.addEventListener("click", (e) => {
      const t = e.target;
      if (t.closest("[data-open-bag]")) { e.preventDefault(); openBag(); return; }
      if (t.closest("[data-close-bag]") || (t.closest("[data-scrim]") && document.body.classList.contains("bag-open"))) { closeBag(); return; }
      if (t.closest("[data-scrim]") || t.closest("[data-search-close]")) { closeSearch(); return; }
      if (t.closest("[data-search]")) { openSearch(); return; }
      if (t.closest("[data-menu]")) { setMenu(true); return; }
      if (t.closest("[data-menu-close]") || (t.closest(".mobile-menu a"))) { setMenu(false); }
      if (t.closest("[data-modal-close]") || t.matches("[data-modal]")) { closeModal(); return; }
      const q = t.closest("[data-qty]");
      if (q) { const parts = q.dataset.qty.split("|"); setQty(parts.slice(0, 3).join("|"), parseInt(parts[3], 10)); return; }
      const quick = t.closest("[data-quick]");
      if (quick) {
        const [id, cid, size] = quick.dataset.quick.split("|");
        const n = addToBag(id, cid, size, 1);
        if (n) { flyToBag(thumb(color(product(id), cid).front), quick); toast(`Added ${product(id).name.replace(/^TEMPO /, "")} · ${size}`); setTimeout(openBag, reduced ? 0 : 700); }
        else toast("That's all we have in that size.");
        return;
      }
      const dot = t.closest("[data-card-color]");
      if (dot) {
        const card = dot.closest("[data-card]"); const p = product(card.dataset.card);
        card.outerHTML = cardHTML(p, dot.dataset.cardColor);
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if ($("[data-modal]").classList.contains("open")) closeModal();
      else if (document.body.classList.contains("bag-open")) closeBag();
      else if (document.body.classList.contains("search-open")) closeSearch();
      else if (document.body.classList.contains("menu-open")) setMenu(false);
    });
    document.addEventListener("input", (e) => { if (e.target.matches("[data-search-input]")) runSearch(e.target.value); });

    try {
      await loadCatalog();
    } catch (err) {
      toast("We couldn't load the collection. Refresh to try again.");
      return;
    }
    renderBag();
    initReveals(); initMagnetic();
    document.dispatchEvent(new CustomEvent("catalog:ready", { detail: state.catalog }));
  }

  window.Tempo = {
    CONFIG, reduced, $, $$, esc, money, icon, HANGER, garmentHTML, thumb,
    loadCatalog, product, color, stockOf, totalStock, genderLabel,
    readBag, inBag, addToBag, setQty, clearBag, totals, lineItemHTML,
    openBag, closeBag, toast, flyToBag, sizeGuide, modal, cardHTML, initReveals, initMagnetic, subscribe, track,
    get catalog() { return state.catalog; },
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
