/* FAQ accordion: native buttons, aria-expanded, labelled regions. Several items may be open. */
(function () {
  "use strict";
  document.querySelectorAll("[data-accordion]").forEach(function (acc) {
    acc.querySelectorAll(".accordion__trigger").forEach(function (btn) {
      var panel = document.getElementById(btn.getAttribute("aria-controls"));
      btn.addEventListener("click", function () {
        var open = btn.getAttribute("aria-expanded") !== "true";
        btn.setAttribute("aria-expanded", String(open));
        panel.hidden = !open;
      });
    });
  });
})();
