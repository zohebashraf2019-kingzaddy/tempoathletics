/* TEMPO — homepage sections below the rack: collections, featured, ticker, shop the look, newsletter, parallax. */
(function () {
  const T = window.Tempo;
  const $ = (s) => document.querySelector(s);

  function collections(cat) {
    $("[data-collections]").innerHTML = cat.collections.map((c, i) => `
      <a class="coll reveal" style="transition-delay:${i * 0.08}s" href="shop.html?c=${c.filter}">
        <img src="${c.image}" alt="" loading="lazy">
        <div class="txt"><h3 class="display">${T.esc(c.name)}</h3><p>${T.esc(c.blurb)}</p><span class="go">Shop now ${T.icon.right.replace("<svg", '<svg width="14" height="14"')}</span></div>
      </a>`).join("");
  }

  function featured(cat) {
    $("[data-featured]").innerHTML = cat.products.filter((p) => p.status === "available").map((p) => T.cardHTML(p)).join("");
  }

  function ticker() {
    const words = ["Find your tempo.", "Built for motion.", "Move at your own pace.", "Performance meets identity."];
    const one = words.map((w) => `<span>${w}</span><img src="assets/logos/tempo-star-white.png" alt="">`).join("");
    $("[data-ticker]").innerHTML = one + one;
  }

  function looks(cat) {
    $("[data-looks]").innerHTML = cat.looks.map((l) => {
      const parts = l.items.map(([pid, cid]) => ({ p: T.product(pid), c: T.color(T.product(pid), cid) })).filter((x) => x.p);
      const total = parts.reduce((s, x) => s + x.p.price, 0);
      return `
      <article class="look reveal" data-look="${l.id}">
        <div class="look-photo" style="--img:url('${l.image}')"><img src="${l.image}" alt="${T.esc(l.name)}" loading="lazy"></div>
        <div class="look-body">
          <span class="eyebrow">Shop the look</span>
          <h3 class="display" style="font-size:clamp(44px,5vw,72px);margin-top:10px">${T.esc(l.name)}</h3>
          <p style="color:#2a2c2f;margin:10px 0 0">${T.esc(l.blurb)}</p>
          <div class="look-items">${parts.map(({ p, c }) => `
            <div class="look-item" data-li="${p.id}|${c.id}">
              <img src="${T.thumb(c.front)}" alt="${T.esc(p.name)}">
              <div><b>${T.esc(p.name.replace(/^TEMPO /, ""))}</b><span style="font-size:13px;color:var(--mute)">${T.esc(c.name)} · ${T.money(p.price)}</span>
                <div class="row">
                  <label class="sr-only" for="sz-${l.id}-${p.id}">Size for ${T.esc(p.name)}</label>
                  <select id="sz-${l.id}-${p.id}" data-look-size><option value="">Size</option>${p.sizes.map((s) => `<option value="${s}" ${T.stockOf(p, c, s) ? "" : "disabled"}>${s}${T.stockOf(p, c, s) ? "" : " (sold out)"}</option>`).join("")}</select>
                  <button class="btn btn-ghost" type="button" data-look-one>Add</button>
                  <a class="link" style="font-size:12px" href="product.html?id=${p.id}&c=${c.id}">Details</a>
                </div>
              </div>
            </div>`).join("")}
          </div>
          <div class="look-total"><span>Complete look <b>${T.money(total)}</b></span><button class="btn" type="button" data-look-all data-magnetic>Add complete look</button></div>
        </div>
      </article>`;
    }).join("");

    $("[data-looks]").addEventListener("click", (e) => {
      const one = e.target.closest("[data-look-one]"), all = e.target.closest("[data-look-all]");
      if (!one && !all) return;
      const rows = one ? [one.closest("[data-li]")] : Array.from(e.target.closest("[data-look]").querySelectorAll("[data-li]"));
      const missing = rows.find((r) => !r.querySelector("[data-look-size]").value);
      if (missing) { T.toast("Pick a size for each piece."); missing.querySelector("[data-look-size]").focus(); return; }
      let added = 0;
      rows.forEach((r) => { const [pid, cid] = r.dataset.li.split("|"); added += T.addToBag(pid, cid, r.querySelector("[data-look-size]").value, 1); });
      if (!added) return T.toast("Those sizes are already maxed out in your bag.");
      T.flyToBag(T.thumb(T.color(T.product(rows[0].dataset.li.split("|")[0]), rows[0].dataset.li.split("|")[1]).front), one || all);
      setTimeout(T.openBag, T.reduced ? 0 : 750);
    });
  }

  function newsletter() {
    $("[data-newsletter]").addEventListener("submit", (e) => {
      e.preventDefault();
      const input = e.target.querySelector("input"), msg = $("[data-nl-msg]");
      if (T.subscribe(input.value.trim(), "newsletter")) { e.target.innerHTML = `<p style="padding:16px 18px;margin:0;font-weight:600">You're on the list. Stay in motion.</p>`; msg.textContent = ""; }
      else { input.setAttribute("aria-invalid", "true"); msg.textContent = "Enter an email like name@example.com."; input.focus(); }
    });
  }

  function parallax() {
    const bg = document.querySelector("[data-parallax]");
    if (!bg || T.reduced) return;
    let raf = 0;
    const upd = () => {
      const r = bg.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      bg.style.transform = `translate3d(0, ${(r.top / innerHeight) * -60}px, 0) scale(1.04)`;
    };
    addEventListener("scroll", () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(upd); }, { passive: true });
    upd();
  }

  document.addEventListener("catalog:ready", (e) => {
    const cat = e.detail;
    collections(cat); featured(cat); ticker(); looks(cat); newsletter(); parallax();
    T.initReveals(document.querySelector("main")); T.initMagnetic(document.querySelector("main"));
  });
})();
