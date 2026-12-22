/* Mobile slider (care plans, testimonials). Native scroll-snap + arrows and dots.
   No autoplay. On desktop the track becomes a grid and the controls are hidden by CSS. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  document.querySelectorAll("[data-carousel]").forEach(function (root) {
    var track = root.querySelector(".carousel__track");
    var slides = Array.prototype.slice.call(track.children);
    var label = root.getAttribute("data-label") || "item";
    if (slides.length < 2) return;

    var controls = document.createElement("div");
    controls.className = "carousel__controls";
    var prev = button("carousel__arrow", "Previous " + label, "#i-chevron-left");
    var next = button("carousel__arrow", "Next " + label, "#i-chevron-right");
    var dots = document.createElement("div");
    dots.className = "carousel__dots";
    var dotBtns = slides.map(function (s, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "carousel__dot";
      b.setAttribute("aria-label", "Show " + label + " " + (i + 1) + " of " + slides.length);
      b.addEventListener("click", function () { go(i); });
      dots.appendChild(b);
      return b;
    });
    controls.append(prev, dots, next);
    root.appendChild(controls);
    root.classList.add("is-ready");

    var current = 0;

    function button(cls, text, icon) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = cls;
      b.setAttribute("aria-label", text);
      b.innerHTML = '<svg class="icon" aria-hidden="true"><use href="' + icon + '"/></svg>';
      return b;
    }

    function offsetFor(i) {
      var s = slides[i];
      return s.offsetLeft - (track.clientWidth - s.offsetWidth) / 2;
    }

    function go(i, instant) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({ left: offsetFor(i), behavior: instant || reduce.matches ? "auto" : "smooth" });
      setCurrent(i);
    }

    function setCurrent(i) {
      current = i;
      dotBtns.forEach(function (b, n) {
        if (n === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
      });
      prev.disabled = i === 0;
      next.disabled = i === slides.length - 1;
    }

    prev.addEventListener("click", function () { go(current - 1); });
    next.addEventListener("click", function () { go(current + 1); });

    /* Track the slide nearest the centre while the user swipes */
    var ticking = false;
    track.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        var mid = track.scrollLeft + track.clientWidth / 2;
        var best = 0, bestD = Infinity;
        slides.forEach(function (s, n) {
          var d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid);
          if (d < bestD) { bestD = d; best = n; }
        });
        if (best !== current) setCurrent(best);
      });
    }, { passive: true });

    var start = parseInt(root.getAttribute("data-start") || "0", 10);
    setCurrent(start);
    /* Show the start slide (e.g. the centre plan) without animating */
    var applyStart = function () {
      var scrolls = track.scrollWidth > track.clientWidth + 1;
      /* A scrolling region needs to be reachable by keyboard (arrow keys scroll it) */
      if (scrolls) track.setAttribute("tabindex", "0"); else track.removeAttribute("tabindex");
      if (scrolls) go(start, true);
    };
    applyStart();
    window.addEventListener("load", applyStart, { once: true });
    window.matchMedia("(min-width: 1024px)").addEventListener("change", applyStart);
  });
})();
