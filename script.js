// Booster — site interactions (no dependencies)

// ---- Komerza checkout configuration (Embed SDK) ----
const KOMERZA_PRODUCTS = {
  base: {
    productId: "0ff1128d-ff0e-4ae8-be1f-b7baa988a7fa", // Booster $9.99
    // variantId: "", // Optional: add a variant ID to skip Komerza's variant picker
  },
  pro: {
    productId: "0f94688c-d7a1-4ed7-999b-29cf3a1c38fc",  // Booster AI Pro $14.99
    // variantId: "", // Optional: add a variant ID to skip Komerza's variant picker
  },
};

// Optional fallback URLs if the Embed SDK script fails to load
const BUY_LINKS = {
  base: "#",
  pro: "#",
};

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Bind Komerza Embed SDK to buy buttons (opens checkout modal on-site)
  const hasKomerza = typeof window.Komerza !== "undefined";
  $$(".buy").forEach((el) => {
    const plan = el.dataset.plan;
    const product = KOMERZA_PRODUCTS[plan];
    if (hasKomerza && product?.productId) {
      el.dataset.kmrzaProductId = product.productId;
      if (product.variantId) el.dataset.kmrzaVariantId = product.variantId;
      el.dataset.kmrzaQuantity = "1";
      el.dataset.kmrzaTheme = "dark";
    } else {
      const url = BUY_LINKS[plan];
      if (url && url !== "#") {
        el.addEventListener("click", () => window.open(url, "_blank", "noopener"));
      }
    }
  });
  if (hasKomerza) window.Komerza.init();

  // ---- Smooth anchor scrolling (custom easing, works even with OS animations off) ----
  const nav = $(".nav");
  let scrollRaf = null;
  const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const smoothScrollTo = (targetY) => {
    cancelAnimationFrame(scrollRaf);
    const startY = scrollY;
    const dist = targetY - startY;
    const dur = Math.min(1200, Math.max(500, Math.abs(dist) * 0.45));
    const t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur);
      scrollTo(0, startY + dist * easeInOutCubic(k));
      if (k < 1) scrollRaf = requestAnimationFrame(step);
    };
    scrollRaf = requestAnimationFrame(step);
  };
  // stop the animation if the user scrolls manually
  ["wheel", "touchstart", "keydown"].forEach((ev) =>
    addEventListener(ev, () => cancelAnimationFrame(scrollRaf), { passive: true }));

  $$('a[href^="#"]').forEach((a) => a.addEventListener("click", (e) => {
    const id = a.getAttribute("href");
    if (id.length < 2 && id !== "#") return;
    if (a.classList.contains("buy")) return; // placeholder buy links
    const target = id === "#" || id === "#top" ? document.body : $(id);
    if (!target) return;
    e.preventDefault();
    const y = target === document.body ? 0 : target.getBoundingClientRect().top + scrollY - nav.offsetHeight + 1;
    smoothScrollTo(Math.max(0, y));
    history.replaceState(null, "", id === "#" ? location.pathname : id);
  }));

  // ---- Reveal on scroll (staggered per parent) ----
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        const siblings = $$(":scope > .reveal", e.target.parentElement);
        const i = Math.max(0, siblings.indexOf(e.target));
        e.target.style.setProperty("--d", `${Math.min(i, 6) * 70}ms`);
        e.target.classList.add("in");
        io.unobserve(e.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add("in"));
  }

  // ---- Nav: border on scroll + active section ----
  const onScroll = () => nav.classList.toggle("scrolled", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const navLinks = $$(".nav-tabs a");
  if ("IntersectionObserver" in window) {
    const so = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${e.target.id}`));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    navLinks.forEach((a) => { const s = $(a.getAttribute("href")); if (s) so.observe(s); });
  }

  // ---- Hero 3D tilt following the cursor ----
  const tilt = $("#tilt");
  const hero = $(".hero");
  if (tilt && finePointer) {
    const REST = { rx: 3, ry: -7 };      // resting pose (deg)
    const MAX = 12;                       // max tilt (deg)
    const cur = { rx: REST.rx, ry: REST.ry, mx: 50, my: 30 };
    const goal = { ...cur };
    let raf = null;

    const loop = () => {
      let moving = false;
      for (const k of ["rx", "ry", "mx", "my"]) {
        cur[k] += (goal[k] - cur[k]) * 0.1;
        if (Math.abs(goal[k] - cur[k]) > 0.01) moving = true;
      }
      tilt.style.setProperty("--rx", `${cur.rx.toFixed(2)}deg`);
      tilt.style.setProperty("--ry", `${cur.ry.toFixed(2)}deg`);
      tilt.style.setProperty("--mx", `${cur.mx.toFixed(1)}%`);
      tilt.style.setProperty("--my", `${cur.my.toFixed(1)}%`);
      raf = moving ? requestAnimationFrame(loop) : null;
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };

    hero.addEventListener("pointermove", (e) => {
      const r = tilt.getBoundingClientRect();
      // -1..1 relative to the image centre (clamped)
      const x = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
      const y = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
      // the side under the cursor bends away from the viewer
      goal.ry = x * MAX;
      goal.rx = -y * MAX * 0.8;
      goal.mx = 50 + x * 50;
      goal.my = 50 + y * 50;
      tilt.style.setProperty("--go", "1");
      kick();
    });
    hero.addEventListener("pointerleave", () => {
      goal.rx = REST.rx; goal.ry = REST.ry;
      tilt.style.setProperty("--go", "0");
      kick();
    });
  }

  // ---- Showcase slider (arrows + swipe, directional transition) ----
  const captions = [
    "Your live dashboard: earnings, orders, engine status and incoming requests.",
    "63 games ready to go. Enable the ones you boost with one click.",
    "Set base price, minimum, delivery, duo multiplier and per-service prices.",
    "AI Studio: control Booster AI and train it with your own playbook.",
    "Every paid order in one place, with AI-extracted in-game IDs.",
  ];
  const slides = $$(".slide");
  const caption = $("#caption");
  const count = $("#count");
  const pad = (n) => String(n).padStart(2, "0");
  let current = 0, timer = null, busy = false;

  const go = (dir) => {
    if (busy) return;
    busy = true;
    const prev = slides[current];
    current = (current + dir + slides.length) % slides.length;
    const next = slides[current];

    // place the incoming slide off to the side, then animate it in
    next.style.transition = "none";
    next.style.transform = `translateX(${dir * 12}%) scale(1.04)`;
    next.style.clipPath = dir > 0 ? "inset(0 0 0 35%)" : "inset(0 35% 0 0)";
    next.offsetWidth; // reflow
    next.style.transition = "";
    next.classList.add("is-on");
    next.style.transform = "";
    next.style.clipPath = "inset(0 0 0 0)";

    // push the outgoing slide the other way
    prev.classList.remove("is-on");
    prev.style.transform = `translateX(${-dir * 8}%) scale(.96)`;

    caption.style.opacity = 0;
    setTimeout(() => {
      caption.textContent = captions[current];
      count.textContent = `${pad(current + 1)} / ${pad(slides.length)}`;
      caption.style.opacity = 1;
    }, 200);

    setTimeout(() => {
      prev.style.transition = "none";
      prev.style.transform = "";
      prev.style.clipPath = "";
      prev.offsetWidth;
      prev.style.transition = "";
      busy = false;
    }, 800);
  };
  caption.style.transition = "opacity .25s";

  const stop = () => { clearInterval(timer); timer = null; };
  const start = () => { if (!timer) timer = setInterval(() => go(1), 5500); };
  let touched = false;
  const user = (dir) => { touched = true; stop(); go(dir); };

  $(".arrow.prev").addEventListener("click", () => user(-1));
  $(".arrow.next").addEventListener("click", () => user(1));

  // swipe on touch screens
  const slidesBox = $(".slides");
  let sx = null, sy = null, swiped = false;
  slidesBox.addEventListener("touchstart", (e) => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; swiped = false; }, { passive: true });
  slidesBox.addEventListener("touchend", (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { swiped = true; user(dx < 0 ? 1 : -1); }
    sx = null;
  });

  // keyboard arrows while the showcase is on screen
  const stage = $(".stage");
  let stageVisible = false;
  addEventListener("keydown", (e) => {
    if (!stageVisible || lb.open) return;
    if (e.key === "ArrowRight") user(1);
    if (e.key === "ArrowLeft") user(-1);
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([e]) => {
      stageVisible = e.isIntersecting;
      e.isIntersecting && !touched ? start() : stop();
    }, { threshold: 0.4 }).observe(stage);
  }

  // ---- Lightbox ----
  const lb = $("#lightbox");
  const lbImg = $("img", lb);
  slidesBox.addEventListener("click", () => {
    if (swiped) { swiped = false; return; }
    const img = $("img", slides[current]);
    lbImg.src = img.currentSrc || img.src;
    lbImg.alt = img.alt;
    stop();
    lb.showModal();
  });
  $(".lb-close").addEventListener("click", () => lb.close());
  lb.addEventListener("click", (e) => { if (e.target === lb) lb.close(); });

  // ---- Earnings calculator ----
  const rOrders = $("#r-orders"), rAvg = $("#r-avg");
  const oOrders = $("#o-orders"), oAvg = $("#o-avg");
  const total = $("#calc-total"), note = $("#calc-note");
  const fmt = (n) => "$" + Math.round(n).toLocaleString("en-US");
  let shown = 900, raf = null;

  const fill = (r) => r.style.setProperty("--p", `${((r.value - r.min) / (r.max - r.min)) * 100}%`);
  const animateTo = (target) => {
    cancelAnimationFrame(raf);
    const from = shown, t0 = performance.now(), dur = 450;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - k, 3);
      shown = from + (target - from) * ease;
      total.textContent = fmt(shown);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  const update = () => {
    const orders = +rOrders.value, avg = +rAvg.value;
    oOrders.textContent = orders;
    oAvg.textContent = "$" + avg;
    fill(rOrders); fill(rAvg);
    animateTo(orders * avg * 30);
    const n = Math.ceil(14.99 / avg);
    note.innerHTML = `AI Pro pays for itself after <b>${n} order${n > 1 ? "s" : ""}</b>.`;
  };
  [rOrders, rAvg].forEach((r) => r.addEventListener("input", update));
  update();
})();
