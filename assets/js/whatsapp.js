/* Builds every WhatsApp link from config, with a message that fits its context (data-wa-msg).
   Also reveals the Google reviews button once a profile URL is configured. */
(function () {
  "use strict";
  var cfg = window.HOPECARE_CONFIG || {};
  var msgs = cfg.whatsappMessages || {};
  var number = String(cfg.whatsappNumber || "").replace(/\D/g, "");

  if (number) {
    document.querySelectorAll("[data-wa]").forEach(function (a) {
      var key = a.getAttribute("data-wa-msg") || "default";
      var text = msgs[key] || msgs["default"] || "";
      a.href = "https://wa.me/" + number + (text ? "?text=" + encodeURIComponent(text) : "");
    });
  }

  if (cfg.googleReviewsUrl) {
    document.querySelectorAll("[data-google-reviews]").forEach(function (a) {
      a.href = cfg.googleReviewsUrl;
      a.hidden = false;
    });
    document.querySelectorAll(".reviews-card__pending").forEach(function (el) { el.hidden = true; });
  }
})();
