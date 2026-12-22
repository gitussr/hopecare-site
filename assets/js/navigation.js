/* Header: scrolled shadow, desktop Services dropdown, mobile drawer + Services submenu. */
(function () {
  "use strict";
  var header = document.querySelector("[data-header]");
  if (!header) return;

  /* Shadow once the page has scrolled */
  var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 4); };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* Desktop dropdown */
  header.querySelectorAll("[data-dropdown]").forEach(function (item) {
    var btn = item.querySelector("button[aria-controls]");
    var menu = document.getElementById(btn.getAttribute("aria-controls"));
    var set = function (open) {
      btn.setAttribute("aria-expanded", String(open));
      menu.hidden = !open;
    };
    btn.addEventListener("click", function () { set(btn.getAttribute("aria-expanded") !== "true"); });
    item.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") { set(false); btn.focus(); }
    });
    item.addEventListener("focusout", function (e) {
      if (!item.contains(e.relatedTarget)) set(false);
    });
    document.addEventListener("click", function (e) { if (!item.contains(e.target)) set(false); });
  });

  /* Mobile drawer */
  var toggle = header.querySelector("[data-menu-toggle]");
  var drawer = document.getElementById("mobile-menu");
  if (!toggle || !drawer) return;

  var setDrawer = function (open, restoreFocus) {
    toggle.setAttribute("aria-expanded", String(open));
    toggle.querySelector(".visually-hidden").textContent = open ? "Close menu" : "Menu";
    drawer.hidden = !open;
    document.body.classList.toggle("is-locked", open);
    if (!open && restoreFocus) toggle.focus();
  };

  toggle.addEventListener("click", function () { setDrawer(toggle.getAttribute("aria-expanded") !== "true"); });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !drawer.hidden) setDrawer(false, true);
  });

  /* Close on in-page links (e.g. Book a free assessment) */
  drawer.addEventListener("click", function (e) {
    var a = e.target.closest("a");
    if (a) setDrawer(false);
  });

  /* Close if resized up to the desktop nav */
  window.matchMedia("(min-width: 1280px)").addEventListener("change", function (mq) {
    if (mq.matches) setDrawer(false);
  });

  drawer.querySelectorAll("[data-submenu-toggle]").forEach(function (btn) {
    var sub = document.getElementById(btn.getAttribute("aria-controls"));
    btn.addEventListener("click", function () {
      var open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      sub.hidden = !open;
    });
  });
})();
