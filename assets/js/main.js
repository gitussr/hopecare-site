/* Page glue: enquiry links scroll to the form and move focus; footer year. */
(function () {
  "use strict";
  var form = document.getElementById("enquiry-form");
  var section = document.getElementById("enquiry");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  document.querySelectorAll("[data-enquire]").forEach(function (link) {
    link.addEventListener("click", function (e) {
      if (!form || !section) return;
      e.preventDefault();
      var target = document.getElementById(link.getAttribute("data-enquire-focus") || "enq-name");
      section.scrollIntoView({ behavior: reduce.matches ? "auto" : "smooth", block: "start" });
      /* Focus after the scroll starts, without a second jump */
      setTimeout(function () { if (target) target.focus({ preventScroll: true }); }, reduce.matches ? 0 : 450);
      var src = form.querySelector("[data-enquiry-source]");
      if (src) src.value = link.getAttribute("data-enquire-focus") === "enq-time" ? "homepage-nri-callback" : "homepage";
      if (history.replaceState) history.replaceState(null, "", "#enquiry");
    });
  });

  var year = document.querySelector("[data-year]");
  if (year) year.textContent = String(new Date().getFullYear());
})();
