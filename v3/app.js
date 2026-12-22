/* Hope Care v3 · interface layer: loader, menu, clocks, text effects, cursor,
   hover images, pinned services, WhatsApp links and the enquiry form.
   The WebGL world lives in world.js and reads window.HC (shared state). */

const root = document.documentElement;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
if (reduced) root.classList.add("reduced");

const HC = (window.HC = window.HC || {});
HC.mouse = { x: 0, y: 0, nx: 0, ny: 0 };
HC.scene = 0;
HC.velocity = 0;

const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;

/* ---------- Loader ---------- */
(function loader() {
  const pct = $("[data-loader-pct]");
  const text = $("[data-loader-text]");
  const lines = ["Lighting the lamp", "Checking on Kolkata", "Leaving a light on"];
  let p = 0, done = false, li = 0;
  const start = performance.now();
  const lineTimer = setInterval(() => { li = (li + 1) % lines.length; text.textContent = lines[li]; }, 900);
  const finish = () => {
    if (done) return; done = true;
    clearInterval(lineTimer);
    pct.textContent = "100";
    setTimeout(() => {
      root.classList.add("is-loaded");
      HC.onIntro && HC.onIntro();
      document.dispatchEvent(new Event("hc:intro"));
    }, 250);
  };
  HC.loaderFinish = finish;
  (function tick() {
    if (done) return;
    const t = (performance.now() - start) / 1000;
    const target = HC.worldReady ? 100 : Math.min(92, t * 60);
    p = lerp(p, target, 0.12);
    pct.textContent = String(Math.round(p)).padStart(2, "0");
    if (p > 99 || t > 4.5) return finish();
    requestAnimationFrame(tick);
  })();
  if (reduced) finish();
})();

/* ---------- Clocks (Kolkata + visitor) and the hero's "right now" line ---------- */
(function clocks() {
  const fmt = (tz) => new Intl.DateTimeFormat("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, ...(tz ? { timeZone: tz } : {}) });
  const kFmt = fmt("Asia/Kolkata"), lFmt = fmt();
  const kHour = () => +new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }).format(new Date()) % 24;
  const kPretty = () => new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" }).format(new Date()).replace(/\s?(am|pm)/i, (m) => " " + m.trim().toLowerCase());
  const heroTime = $("[data-hero-time]"), heroMood = $("[data-hero-mood]"), diffEl = $("[data-clock-diff]");

  function moodFor(h) {
    if (h >= 5 && h < 11) return "Morning medicines, breakfast, a short walk. Who’s there with them?";
    if (h >= 11 && h < 16) return "The long, quiet middle of the day. Someone kind could drop by.";
    if (h >= 16 && h < 20) return "Evening tea is better with someone to talk to.";
    return "If they need help tonight, someone answers. 24x7.";
  }
  function update() {
    const now = new Date();
    $$('[data-clock="kolkata"]').forEach((el) => (el.textContent = kFmt.format(now)));
    $$('[data-clock="local"]').forEach((el) => (el.textContent = lFmt.format(now)));
    HC.kolkataHour = kHour();
    if (heroTime) heroTime.textContent = `It’s ${kPretty()} in Kolkata.`;
    if (heroMood) heroMood.textContent = moodFor(HC.kolkataHour);
    if (diffEl) {
      const diff = 330 + now.getTimezoneOffset(); // minutes Kolkata is ahead of the visitor
      if (diff === 0) diffEl.textContent = "You’re on Kolkata time. Our emergency line is open 24x7.";
      else {
        const a = Math.abs(diff), h = Math.floor(a / 60), m = a % 60;
        const span = `${h ? h + " h" : ""}${h && m ? " " : ""}${m ? m + " min" : ""}`;
        diffEl.textContent = `Kolkata is ${span} ${diff > 0 ? "ahead of" : "behind"} you. Our emergency line is open 24x7, whatever the time.`;
      }
    }
  }
  update();
  setInterval(update, 15000);
})();

/* ---------- WhatsApp links ---------- */
function waLinks() {
  const cfg = window.HOPECARE_CONFIG || {};
  const num = cfg.whatsappNumber || "918240065815";
  const msgs = cfg.whatsappMessages || {};
  $$("[data-whatsapp]").forEach((a) => {
    const msg = msgs[a.dataset.whatsapp] || msgs.default || "";
    a.href = `https://wa.me/${num}?text=${encodeURIComponent(msg)}`;
    a.target = "_blank"; a.rel = "noopener";
  });
}
if (window.HOPECARE_CONFIG) waLinks(); else addEventListener("DOMContentLoaded", waLinks);

/* ---------- Header + menu ---------- */
(function header() {
  const hdr = $(".hdr"), btn = $(".hdr__menu"), menu = $("#menu"), label = $(".hdr__menu-text");
  let last = 0;
  addEventListener("scroll", () => {
    const y = scrollY;
    hdr.classList.toggle("is-scrolled", y > 40);
    hdr.classList.toggle("is-hidden", y > last && y > 400 && !root.classList.contains("menu-open"));
    last = y;
  }, { passive: true });

  function setOpen(open) {
    btn.setAttribute("aria-expanded", String(open));
    label.textContent = open ? "Close" : "Menu";
    root.classList.toggle("menu-open", open);
    if (open) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add("is-open")); setTimeout(() => $("a", menu).focus(), 300); }
    else { menu.classList.remove("is-open"); setTimeout(() => { if (!menu.classList.contains("is-open")) menu.hidden = true; }, 800); }
  }
  btn.addEventListener("click", () => setOpen(btn.getAttribute("aria-expanded") !== "true"));
  addEventListener("keydown", (e) => { if (e.key === "Escape" && root.classList.contains("menu-open")) { setOpen(false); btn.focus(); } });
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) setOpen(false); });
  $("[data-to-top]").addEventListener("click", () => scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }));
})();

/* ---------- Split headings into words for the line reveal ---------- */
$$(".split").forEach((el) => {
  let i = 0;
  const walk = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((part) => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(" "); return; }
          const w = document.createElement("span"); w.className = "w";
          const s = document.createElement("span"); s.textContent = part; s.style.setProperty("--i", i++);
          w.append(s); frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
  };
  el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
  walk(el);
  $$(".w", el).forEach((w) => w.setAttribute("aria-hidden", "true"));
});

/* Reveal on view */
const io = new IntersectionObserver((entries) => {
  entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); } });
}, { rootMargin: "0px 0px -12% 0px" });
$$(".split, .step, .plan, .why__grid li, .roads__list li, .guides__list li, .promise li, .clocks, .story, .faq details, .form, .contact__list").forEach((el) => {
  if (!el.classList.contains("split") && !el.classList.contains("step")) el.classList.add("reveal");
  io.observe(el);
});
/* hero title shows after the intro */
const heroTitle = $(".hero__title");
heroTitle && io.unobserve(heroTitle);
document.addEventListener("hc:intro", () => setTimeout(() => heroTitle.classList.add("is-in"), 500));

/* ---------- Eyebrow text scramble ---------- */
(function scramble() {
  if (reduced) return;
  const glyphs = "▪︎·•✦*+×/<>—ABCDEFGHKMNRSTXZ";
  const sio = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return; sio.unobserve(e.target);
    const el = e.target, final = el.textContent; let f = 0; const total = 26;
    el.setAttribute("aria-label", final);
    const id = setInterval(() => {
      f++;
      el.textContent = final.split("").map((c, i) => (c === " " || i < (f / total) * final.length) ? c : glyphs[(Math.random() * glyphs.length) | 0]).join("");
      if (f >= total) { el.textContent = final; clearInterval(id); }
    }, 32);
  }), { rootMargin: "0px 0px -10% 0px" });
  $$("[data-scramble]").forEach((el) => sio.observe(el));
})();

/* ---------- Manifesto: words light up with scroll ---------- */
const manifesto = $("[data-light-words]");
let lightWords = [];
if (manifesto) {
  const words = manifesto.textContent.trim().split(/\s+/);
  manifesto.setAttribute("aria-label", words.join(" "));
  manifesto.innerHTML = words.map((w) => `<span class="lw" aria-hidden="true">${w}</span>`).join(" ");
  lightWords = $$(".lw", manifesto);
  const hot = /^(One|Every|Whatever|wherever)/i;
  lightWords.forEach((w) => { if (hot.test(w.textContent)) w.dataset.hot = "1"; });
}

/* ---------- Pinned horizontal services ---------- */
const orbit = $(".orbit"), pin = $(".hpin"), track = $(".hpin__track");
const pinN = $("[data-hpin-n]"), pinBar = $("[data-hpin-bar]");
let pinOn = false, pinDist = 0, trackX = 0;
function setupPin() {
  pinOn = !reduced && innerWidth >= 1000 && innerHeight >= 560;
  orbit.classList.toggle("is-pinned", pinOn);
  if (!pinOn) { track.style.transform = ""; pin.style.removeProperty("--pin-h"); return; }
  pinDist = Math.max(0, track.scrollWidth - innerWidth);
  pin.style.setProperty("--pin-h", `${innerHeight + pinDist}px`);
}
setupPin();
addEventListener("resize", () => { setupPin(); });
addEventListener("load", setupPin);

/* ---------- Scene tracking for the WebGL world ---------- */
const sceneEls = $$("[data-scene]");
function sceneValue() {
  const vh = innerHeight, mid = vh * 0.5;
  for (let i = 0; i < sceneEls.length; i++) {
    const r = sceneEls[i].getBoundingClientRect();
    if (r.top <= mid && r.bottom > mid) {
      const s = +sceneEls[i].dataset.scene;
      const next = sceneEls[i + 1] ? +sceneEls[i + 1].dataset.scene : s;
      const zone = Math.min(vh * 0.7, r.height * 0.5);
      const f = clamp((mid - (r.bottom - zone)) / zone);
      return s + (next - s) * f;
    }
  }
  return scrollY < 10 ? 0 : +sceneEls[sceneEls.length - 1].dataset.scene;
}

/* ---------- Main loop: scroll-linked effects ---------- */
let lastY = scrollY;
function frame() {
  const y = scrollY;
  HC.velocity = lerp(HC.velocity, y - lastY, 0.15);
  lastY = y;
  HC.scene = sceneValue();

  // manifesto words
  if (lightWords.length && !reduced) {
    const r = manifesto.getBoundingClientRect();
    const p = clamp((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35));
    const n = p * lightWords.length * 1.05;
    lightWords.forEach((w, i) => {
      const lit = i < n;
      w.classList.toggle("is-lit", lit);
      w.classList.toggle("is-hot", lit && w.dataset.hot === "1");
    });
  }

  // pinned track
  if (pinOn) {
    const r = pin.getBoundingClientRect();
    const p = clamp(-r.top / Math.max(1, r.height - innerHeight));
    trackX = lerp(trackX, -p * pinDist, 0.14);
    track.style.transform = `translate3d(${trackX.toFixed(1)}px,0,0)`;
    pinN.textContent = String(Math.min(6, 1 + Math.floor(p * 6.2))).padStart(2, "0");
    pinBar.style.width = `${p * 100}%`;
  }

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

/* ---------- Pointer: custom cursor, magnetic buttons, hover images, tilt ---------- */
addEventListener("pointermove", (e) => {
  HC.mouse.x = e.clientX; HC.mouse.y = e.clientY;
  HC.mouse.nx = (e.clientX / innerWidth) * 2 - 1;
  HC.mouse.ny = -(e.clientY / innerHeight) * 2 + 1;
}, { passive: true });

if (finePointer && !reduced) {
  root.classList.add("has-cursor");
  const cur = $(".cursor"), dot = $(".cursor__dot"), ring = $(".cursor__ring"), label = $(".cursor__label");
  let rx = innerWidth / 2, ry = innerHeight / 2;
  addEventListener("pointermove", () => cur.classList.add("is-live"), { once: true });
  document.addEventListener("pointerleave", () => cur.classList.remove("is-live"));
  document.addEventListener("pointerenter", () => cur.classList.add("is-live"));
  (function loop() {
    dot.style.transform = `translate3d(${HC.mouse.x}px,${HC.mouse.y}px,0)`;
    rx = lerp(rx, HC.mouse.x, 0.18); ry = lerp(ry, HC.mouse.y, 0.18);
    ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
    requestAnimationFrame(loop);
  })();
  document.addEventListener("pointerover", (e) => {
    const t = e.target.closest("[data-cursor]");
    cur.classList.toggle("is-active", !!t);
    label.textContent = t ? t.dataset.cursor : "";
  });

  // magnetic
  $$(".magnetic").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
      el.style.transform = `translate(${dx * 0.25}px, ${dy * 0.35}px)`;
    });
    el.addEventListener("pointerleave", () => { el.style.transform = ""; });
  });

  // hover image that trails the cursor
  const img = $(".hover-img");
  let ix = 0, iy = 0, active = false, tilt = 0, lastX = 0;
  $$(".hover-list a[data-img]").forEach((a) => {
    const pre = new Image(); pre.src = a.dataset.img;
    a.addEventListener("pointerenter", () => { img.src = a.dataset.img; img.classList.add("is-on"); active = true; });
    a.addEventListener("pointerleave", () => { img.classList.remove("is-on"); active = false; });
  });
  (function imgLoop() {
    ix = lerp(ix, HC.mouse.x + 40, 0.12); iy = lerp(iy, HC.mouse.y, 0.12);
    tilt = lerp(tilt, clamp((HC.mouse.x - lastX) * 0.6, -14, 14), 0.1); lastX = HC.mouse.x;
    if (active || img.classList.contains("is-on")) img.style.transform = `translate3d(${ix}px,${iy}px,0) translate(-10%,-50%) rotate(${tilt}deg) scale(${active ? 1 : 0.6})`;
    requestAnimationFrame(imgLoop);
  })();

  // 3D tilt cards
  $$(".tilt").forEach((el) => {
    el.addEventListener("pointermove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--ry", `${((e.clientX - r.left) / r.width - 0.5) * 12}deg`);
      el.style.setProperty("--rx", `${-((e.clientY - r.top) / r.height - 0.5) * 12}deg`);
    });
    el.addEventListener("pointerleave", () => { el.style.setProperty("--rx", "0deg"); el.style.setProperty("--ry", "0deg"); });
  });
}

/* ---------- Plan links pre-fill the form message ---------- */
$$("[data-plan]").forEach((a) => a.addEventListener("click", () => {
  const msg = $("#f-msg");
  if (msg && !msg.value) msg.value = `I'd like to know more about the ${a.dataset.plan} plan.`;
}));

/* ---------- Enquiry form (honest: never fakes a success) ---------- */
(function form() {
  const f = $("[data-enquiry]"); if (!f) return;
  const status = $(".form__status", f);
  const messages = {
    name: "Please tell us your name.",
    phone: "Please add a phone or WhatsApp number we can call.",
    who: "Please choose who needs care.",
    service: "Please choose a service, or “Not sure yet”.",
    city: "Please tell us where you live."
  };
  function check(el) {
    const err = $(`#${el.id}-err`);
    let msg = "";
    if (el.required && !el.value.trim()) msg = messages[el.name] || "This field is required.";
    else if (el.name === "phone" && el.value.replace(/\D/g, "").length < 7) msg = "That number looks too short. Please check it.";
    el.setAttribute("aria-invalid", msg ? "true" : "false");
    if (err) err.textContent = msg;
    return !msg;
  }
  $$("[required]", f).forEach((el) => el.addEventListener("blur", () => el.value && check(el)));
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    status.textContent = "";
    if (f.website.value) return; // honeypot
    const bad = $$("[required]", f).filter((el) => !check(el));
    if (bad.length) { bad[0].focus(); return; }
    const cfg = window.HOPECARE_CONFIG || {};
    if (!cfg.formEndpoint) {
      status.textContent = "This form is not connected yet, so nothing was sent. Please call +91 82400 65815 or WhatsApp us and a care manager will help straight away.";
      return;
    }
    const btn = $("button[type=submit]", f);
    btn.disabled = true; btn.textContent = "Sending…";
    try {
      const res = await fetch(cfg.formEndpoint, { method: "POST", body: new FormData(f) });
      if (!res.ok) throw new Error(res.status);
      location.href = cfg.thankYouUrl || "/thank-you/";
    } catch {
      btn.disabled = false; btn.textContent = "Book a free assessment";
      status.textContent = "Sorry, something went wrong and your details were not sent. Please call +91 82400 65815 or WhatsApp us.";
    }
  });
})();
