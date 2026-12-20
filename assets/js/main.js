/* Harding Accounting & Consulting: navigation, in-page focus handling and enquiry form. */
(function () {
  "use strict";

  document.documentElement.classList.remove("no-js");

  /* ---------- Current year ---------- */
  document.querySelectorAll("[data-year]").forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });

  /* ---------- Mobile menu ---------- */
  var toggle = document.querySelector(".menu-toggle");
  var nav = document.getElementById("site-nav");
  var desktop = window.matchMedia("(min-width: 1024px)");

  function setMenu(open, returnFocus) {
    if (!toggle || !nav) return;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.querySelector(".menu-toggle-label").textContent = open ? "Close" : "Menu";
    nav.classList.toggle("is-open", open);
    if (!open && returnFocus) toggle.focus();
  }

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      setMenu(toggle.getAttribute("aria-expanded") !== "true");
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") setMenu(false, true);
    });
    document.addEventListener("click", function (e) {
      if (toggle.getAttribute("aria-expanded") === "true" && !nav.contains(e.target) && !toggle.contains(e.target)) {
        setMenu(false);

    // "Enquire" links preselect the matching service in the form.
    var service = link.getAttribute("data-service");
    var select = document.getElementById("service");
    if (service && select) select.value = service;
      }
    });
    desktop.addEventListener("change", function () { setMenu(false); });
  }

  /* ---------- In-page links: scroll (CSS handles smoothness) and move focus ---------- */
  document.addEventListener("click", function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link) return;
    var id = link.getAttribute("href").slice(1);
    var target = id ? document.getElementById(id) : null;
    if (!target) return;

    setMenu(false);

    // "Enquire" links preselect the matching service in the form.
    var service = link.getAttribute("data-service");
    var select = document.getElementById("service");
    if (service && select) select.value = service;

    // "#top" is the header; send focus to the start of the page content instead.
    var focusTarget = id === "top" ? document.getElementById("main") : target;
    e.preventDefault();
    if (id === "top") {
      window.scrollTo({ top: 0 });
    } else {
      target.scrollIntoView();
    }
    if (focusTarget) {
      if (!focusTarget.hasAttribute("tabindex")) focusTarget.setAttribute("tabindex", "-1");
      focusTarget.focus({ preventScroll: true });
    }
    if (history.pushState) history.pushState(null, "", "#" + id);
  });

  /* ---------- Enquiry form ---------- */
  var form = document.getElementById("enquiry-form");
  if (!form) return;

  var status = document.getElementById("form-status");
  var button = form.querySelector('button[type="submit"]');
  var buttonLabel = button.querySelector(".btn-label");
  var started = document.getElementById("started");
  var submitting = false;

  if (started) started.value = String(Date.now());

  var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  var PHONE_RE = /^[0-9+()\-\s]{7,20}$/;

  var rules = {
    name: function (v) { return v ? "" : "Enter your full name."; },
    email: function (v) {
      if (!v) return "Enter your email address.";
      return EMAIL_RE.test(v) ? "" : "Enter an email address in the correct format, like name@example.com.";
    },
    phone: function (v) {
      return !v || PHONE_RE.test(v) ? "" : "Enter a valid phone number, or leave this field blank.";
    },
    message: function (v) {
      if (!v) return "Enter a message so we know how we can help.";
      return v.length < 10 ? "Your message should be at least 10 characters." : "";
    }
  };

  function showFieldError(name, message) {
    var input = form.elements[name];
    var error = document.getElementById(name + "-error");
    if (!input || !error) return;
    if (message) {
      // Prefix with "Error:" so the problem is not conveyed by colour alone.
      error.innerHTML = "<strong>Error:</strong>&nbsp;";
      error.appendChild(document.createTextNode(message));
      error.hidden = false;
      input.setAttribute("aria-invalid", "true");
      input.setAttribute("aria-describedby", name + "-error");
    } else {
      error.hidden = true;
      error.textContent = "";
      input.removeAttribute("aria-invalid");
      input.removeAttribute("aria-describedby");
    }
  }

  function validate() {
    var firstInvalid = null;
    Object.keys(rules).forEach(function (name) {
      var input = form.elements[name];
      var message = rules[name](input.value.trim());
      showFieldError(name, message);
      if (message && !firstInvalid) firstInvalid = input;
    });
    return firstInvalid;
  }

  // Re-validate a field once the visitor has corrected it.
  Object.keys(rules).forEach(function (name) {
    var input = form.elements[name];
    input.addEventListener("blur", function () {
      if (input.getAttribute("aria-invalid") === "true") showFieldError(name, rules[name](input.value.trim()));
    });
  });

  function showStatus(type, title, text) {
    status.className = "form-status form-status--" + type;
    status.setAttribute("role", type === "error" ? "alert" : "status");
    status.innerHTML = "";
    var strong = document.createElement("strong");
    strong.textContent = title;
    status.appendChild(strong);
    status.appendChild(document.createTextNode(text));
    status.hidden = false;
    status.focus();
  }

  function setSubmitting(state) {
    submitting = state;
    button.disabled = state;
    button.setAttribute("aria-disabled", String(state));
    buttonLabel.textContent = state ? "Sending\u2026" : "Send enquiry";
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (submitting) return; // prevent duplicate submissions

    status.hidden = true;
    var firstInvalid = validate();
    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    var data = {};
    new FormData(form).forEach(function (value, key) { data[key] = typeof value === "string" ? value.trim() : value; });

    setSubmitting(true);

    fetch(form.getAttribute("action"), {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(data)
    })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (body) {
          return { ok: res.ok, status: res.status, body: body };
        });
      })
      .then(function (result) {
        if (result.ok) {
          form.reset();
          if (started) started.value = String(Date.now());
          showStatus("success", "Thank you, your enquiry has been sent.", " We will be in touch soon.");
          return;
        }
        // Server-side validation errors are returned per field.
        if (result.status === 422 && result.body && result.body.errors) {
          var first = null;
          Object.keys(result.body.errors).forEach(function (name) {
            showFieldError(name, result.body.errors[name]);
            if (!first && form.elements[name]) first = form.elements[name];
          });
          showStatus("error", "Please check the form.", " Some details need correcting before we can send your enquiry.");
          return;
        }
        throw new Error("Request failed");
      })
      .catch(function () {
        showStatus(
          "error",
          "Sorry, your enquiry could not be sent.",
          " Please try again in a moment. If the problem continues, contact us by email or telephone."
        );
      })
      .then(function () { setSubmitting(false); });
  });
})();
