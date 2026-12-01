// Shop page. Renders GET /api/shop/products (the Worker's src/shop-catalog.js) plus a static printed-card listing
// that links to the Proof of Walk page (/proof-of-walk/#your-cards). The card itself is not sold through this checkout.
// Copy rules (Grant): no odds, luck, win, bet, worth, value, prize, "limited edition", valuable or resale wording;
// no statue imagery in listing images.
(function () {
  var API = "https://api.satoshistatues.workers.dev";
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var money = function (cents) { return "$" + (cents % 100 ? (cents / 100).toFixed(2) : String(cents / 100)); };
  var q = new URLSearchParams(location.search);
  if (q.get("ordered")) $("banner").innerHTML = '<div class="shop-banner ok"><strong>Thank you, your order is in.</strong> Each piece is printed to order, so please allow about a week before it ships.</div>';
  else if (q.get("canceled")) $("banner").innerHTML = '<div class="shop-banner info">Checkout was canceled. Nothing was charged.</div>';

  function card(p) {
    var sizes = p.variants.map(function (v, i) {
      return '<label><input type="radio" name="size-' + esc(p.id) + '" value="' + esc(v.key) + '"' + (v.key === "M" || (i === 0 && !p.variants.some(function (x) { return x.key === "M"; })) ? " checked" : "") + '><span>' + esc(v.label) + '</span></label>';
    }).join("");
    var details = (p.details || []).map(function (d) { return "<li>" + esc(d) + "</li>"; }).join("");
    var ships = p.ship_countries && p.ship_countries.length === 1 && p.ship_countries[0] === "US" ? "Ships within the US." : "Ships to " + esc((p.ship_countries || []).join(", ")) + ".";
    return '<article class="item" data-id="' + esc(p.id) + '">' +
      '<div class="media" data-3d="tee"><img class="static" src="' + esc(p.mockup) + '" alt="' + esc(p.short_name) + ', front and back" width="1024" height="768" loading="lazy"></div>' +
      '<div><h2>' + esc(p.name) + '</h2>' +
      '<div class="price">' + money(p.price_cents) + ' <small>shipped</small></div>' +
      '<p class="desc">' + esc(p.description) + '</p>' +
      (details ? '<ul class="details">' + details + '</ul>' : "") +
      '<fieldset class="sizes"><legend>Size</legend>' + sizes + '</fieldset>' +
      '<button class="buy" type="button">Buy · ' + money(p.price_cents) + ' shipped</button>' +
      '<div class="err" role="status"></div>' +
      '<p class="fine">' + ships + ' Secure checkout by Stripe. Shipping is included in the price.</p></div></article>';
  }

  function wire(el, p) {
    var btn = el.querySelector(".buy"), err = el.querySelector(".err");
    btn.addEventListener("click", function () {
      var sel = el.querySelector('input[type=radio]:checked');
      if (!sel) { err.textContent = "Pick a size."; return; }
      btn.disabled = true; err.textContent = "";
      fetch(API + "/api/shop/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ product_id: p.id, variant: sel.value }) })
        .then(function (r) { return r.json().catch(function () { return {}; }); })
        .then(function (j) {
          if (j && j.ok && j.checkout_url) { location.href = j.checkout_url; return; }
          err.textContent = (j && j.message) || "Checkout isn’t available right now."; btn.disabled = false;
        })
        .catch(function () { err.textContent = "Couldn’t reach checkout. Please try again."; btn.disabled = false; });
    });
  }

  // Printed card is not a Stripe/Printful shop item: the walker orders from the card on their passport.
  function printListing() {
    return '<article class="item" data-id="printed-card">' +
      '<div class="media dark" data-3d="card"><img class="static" src="/shop/img/printed-card.jpg" alt="Proof of Walk card back, Common, card 01 of 21" width="1152" height="864" loading="lazy"></div>' +
      '<div><h2>Physical printed card</h2>' +
      '<div class="price">$21 <small>shipped</small></div>' +
      '<p class="desc">Order a printed copy of a card you already earned on a Proof of Walk. You choose the card from your Proof of Walk.</p>' +
      '<ul class="details">' +
        '<li>Cards 17–21 (Rare, Ultra rare and Legendary) print on holographic foil.</li>' +
        '<li>Cards 1–16 (Common and Uncommon) print on standard card stock, without foil.</li>' +
        '<li>One physical print per earned card.</li>' +
        '<li>Optional commemorative keepsake. Ordering doesn’t change your rank or your card.</li>' +
      '</ul>' +
      '<a class="buy" href="/proof-of-walk/#your-cards">See which cards you can print</a>' +
      '<p class="fine">Open your Proof of Walk to see the cards you’ve earned and order a print from the card. Shipping is included in the $21 price.</p></div></article>';
  }

  // 3D view (drag or swipe to rotate): loaded only when a picture is near the screen, and only where it can work.
  // Static images stay for reduced-motion, old browsers and any load failure.
  function load3d(cb) {
    if (window.ShopView3D) return cb();
    if (load3d.q) { load3d.q.push(cb); return; }
    load3d.q = [cb];
    var s = document.createElement("script"); s.src = "/shop/view3d.js?v=3";
    s.onload = function () { load3d.q.forEach(function (f) { f(); }); };
    document.head.appendChild(s);
  }
  function lazy3d() {
    var hosts = [].slice.call(document.querySelectorAll(".media[data-3d]"));
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var ok = window.IntersectionObserver && window.PointerEvent && window.CSS && CSS.supports && CSS.supports("transform-style", "preserve-3d");
    if (!hosts.length || reduced || !ok) return;
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        load3d(function () { window.ShopView3D.mount(e.target); });
      });
    }, { rootMargin: "300px" });
    hosts.forEach(function (h) { io.observe(h); });
  }

  function show(list) {
    var empty = !list.length ? '<p class="sub">The tee isn’t listed right now. You can still order a printed card from your Proof of Walk.</p>' : '';
    $("items").innerHTML = empty + printListing() + list.map(card).join("");
    list.forEach(function (p) { wire(document.querySelector('.item[data-id="' + p.id + '"]'), p); });
    lazy3d();
  }

  fetch(API + "/api/shop/products").then(function (r) { return r.json(); }).then(function (j) {
    show((j && j.enabled && j.products) || []);
  }).catch(function () { show([]); });
})();
