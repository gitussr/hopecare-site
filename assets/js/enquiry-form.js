/* Enquiry form: inline validation, honest submit states.
   - No endpoint configured: nothing is sent; a notice says so and offers call/WhatsApp.
   - Endpoint configured: loading state, POST FormData, then redirect to the thank-you page. */
(function () {
  "use strict";
  var form = document.querySelector("[data-enquiry-form]");
  if (!form) return;
  var cfg = window.HOPECARE_CONFIG || {};
  var status = form.querySelector("[data-form-status]");
  var submit = form.querySelector('button[type="submit"]');
  var attempted = false;

  var rules = {
    name: function (v) { return v.trim().length >= 2 ? "" : "Please enter your name."; },
    phone: function (v) {
      if (!v.trim()) return "Please enter a phone or WhatsApp number.";
      var digits = v.replace(/\D/g, "");
      return /^[+\d\s().-]+$/.test(v.trim()) && digits.length >= 8 && digits.length <= 15
        ? "" : "Please enter a valid phone number, with the country code if outside India.";
    },
    who: function (v) { return v ? "" : "Please choose who needs care."; },
    service: function (v) { return v ? "" : "Please choose a service, or “Not sure yet”."; },
    city: function (v) { return v.trim().length >= 2 ? "" : "Please tell us your city and country."; }
  };

  var icon = '<svg class="icon" aria-hidden="true"><use href="#i-circle-alert"/></svg>';

  function check(field) {
    var rule = rules[field.name];
    if (!rule) return true;
    var msg = rule(field.value);
    var err = document.getElementById(field.id + "-error");
    field.setAttribute("aria-invalid", msg ? "true" : "false");
    if (err) {
      err.hidden = !msg;
      err.innerHTML = msg ? icon + "<span>" + msg + "</span>" : "";
    }
    return !msg;
  }

  function show(type, html) {
    status.className = "form-status form-status--" + type;
    var name = type === "error" ? "i-circle-alert" : type === "success" ? "i-check" : "i-circle-alert";
    status.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#' + name + '"/></svg><div>' + html + "</div>";
    status.setAttribute("role", type === "error" ? "alert" : "status");
    status.hidden = false;
  }

  Object.keys(rules).forEach(function (n) {
    var f = form.elements[n];
    f.addEventListener("blur", function () { if (attempted || f.value) check(f); });
    f.addEventListener("input", function () { if (f.getAttribute("aria-invalid") === "true") check(f); });
    f.addEventListener("change", function () { if (attempted) check(f); });
  });

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    attempted = true;
    var firstBad = null;
    Object.keys(rules).forEach(function (n) {
      var f = form.elements[n];
      if (!check(f) && !firstBad) firstBad = f;
    });

    if (firstBad) {
      var count = form.querySelectorAll('[aria-invalid="true"]').length;
      show("error", "<strong>Please check " + (count === 1 ? "1 field" : count + " fields") + ".</strong>The form has not been sent yet.");
      firstBad.focus();
      return;
    }

    /* Honeypot filled: almost certainly a bot. Do nothing visible. */
    if (form.elements.website && form.elements.website.value) return;

    var phone = cfg.phone || "+918240065815";
    if (!cfg.formEndpoint) {
      show("info",
        "<strong>This form is not connected yet, so nothing was sent.</strong>" +
        'Please call <a href="tel:' + phone + '">+91 82400 65815</a> or message us on WhatsApp and a care manager will help you.');
      status.focus();
      return;
    }

    submit.setAttribute("aria-busy", "true");
    submit.disabled = true;
    show("info", "<strong>Sending your details…</strong>");

    fetch(cfg.formEndpoint, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
      .then(function (res) {
        if (!res.ok) throw new Error("HTTP " + res.status);
        show("success", "<strong>Thank you. Your details have been sent.</strong>Taking you to the next step…");
        window.location.href = cfg.thankYouUrl || "/thank-you/";
      })
      .catch(function () {
        submit.removeAttribute("aria-busy");
        submit.disabled = false;
        show("error",
          "<strong>Sorry, your details could not be sent.</strong>" +
          'Please try again, or call <a href="tel:' + phone + '">+91 82400 65815</a>.');
        status.focus();
      });
  });
})();
