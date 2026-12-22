/* Mobile sticky bar: hides while a form field has focus (on-screen keyboard open). */
(function () {
  "use strict";
  var bar = document.querySelector("[data-sticky-bar]");
  if (!bar) return;
  var isField = function (el) { return el && el.matches && el.matches("input, select, textarea"); };

  document.addEventListener("focusin", function (e) {
    if (isField(e.target)) bar.classList.add("is-hidden");
  });
  document.addEventListener("focusout", function () {
    setTimeout(function () {
      if (!isField(document.activeElement)) bar.classList.remove("is-hidden");
    }, 50);
  });
})();
