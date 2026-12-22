/* Visual polish: scroll reveal and the Kolkata / local time clocks in the NRI banner.
   Content is never hidden without JS: the hidden state only applies under html.js (set inline in <head>). */
(function () {
  "use strict";
  var root = document.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* ---- Scroll reveal ---- */
  var items = Array.prototype.slice.call(document.querySelectorAll(".reveal"));
  if (reduce.matches || !("IntersectionObserver" in window)) {
    items.forEach(function (el) { el.classList.add("is-visible"); });
  } else {
    /* Stagger siblings that enter together */
    var io = new IntersectionObserver(function (entries) {
      var batch = entries.filter(function (e) { return e.isIntersecting; });
      batch.forEach(function (e, i) {
        e.target.style.transitionDelay = Math.min(i * 80, 400) + "ms";
        e.target.classList.add("is-visible");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    items.forEach(function (el) { io.observe(el); });
    /* Once revealed, drop the reveal classes so hover transforms work again */
    items.forEach(function (el) {
      el.addEventListener("transitionend", function done(ev) {
        if (ev.target !== el || ev.propertyName !== "opacity" || !el.classList.contains("is-visible")) return;
        el.classList.remove("reveal", "is-visible");
        el.style.transitionDelay = "";
        el.removeEventListener("transitionend", done);
      });
    });
    /* Safety net: anything still hidden after load (e.g. printed, anchored) becomes visible */
    window.addEventListener("beforeprint", function () {
      items.forEach(function (el) { el.classList.add("is-visible"); });
    });
  }
  root.classList.add("reveal-ready");

  /* ---- Clocks ---- */
  var box = document.querySelector("[data-clocks]");
  if (!box || !window.Intl || !Intl.DateTimeFormat) return;

  var localZone;
  try { localZone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { localZone = null; }
  var youCard = box.querySelector(".clock--you");
  var label = box.querySelector("[data-clock-local-label]");

  if (!localZone || localZone === "Asia/Kolkata" || localZone === "Asia/Calcutta") {
    /* Visitor is in India: show one clock only */
    if (youCard) youCard.hidden = true;
    box.classList.add("clock-card--single");
  } else if (label) {
    var city = localZone.split("/").pop().replace(/_/g, " ");
    label.textContent = "You (" + city + ")";
  }

  function fmt(zone, opts) {
    var o = Object.assign({}, opts);
    if (zone !== "local") o.timeZone = zone;
    return new Intl.DateTimeFormat("en-IN", o).format(new Date());
  }

  function partOfDay(zone) {
    var h = parseInt(fmt(zone, { hour: "numeric", hourCycle: "h23" }), 10);
    if (h < 5) return "Night";
    if (h < 12) return "Morning";
    if (h < 17) return "Afternoon";
    if (h < 21) return "Evening";
    return "Night";
  }

  function tick() {
    box.querySelectorAll("[data-clock]").forEach(function (el) {
      var z = el.getAttribute("data-clock");
      el.textContent = fmt(z, { hour: "numeric", minute: "2-digit", hour12: true });
    });
    box.querySelectorAll("[data-clock-day]").forEach(function (el) {
      var z = el.getAttribute("data-clock-day");
      el.textContent = partOfDay(z) + ", " + fmt(z, { weekday: "short" });
    });
  }
  tick();
  setInterval(tick, 30000);
})();
