(function () {
  "use strict";
  var LANG = (document.documentElement.lang || "es").toLowerCase().startsWith("en") ? "en" : "es";
  var T = {
    es: {
      locale: "es-AR",
      usersWord: "usuarios",
      companiesWord: "empresas",
      allModules: "todos los módulos",
      perMonthWord: "mes",
      perYearWord: "año",
      monthsWord: "meses",
      tokensIncluded: "tokens de IA incluidos/mes",
      approxArs: "≈ tu moneda local ",
      customNoModules: "Elegí al menos un módulo en el modo personalizado",
      pricingError: "No se pudieron cargar las tarifas. Reintentá en unos minutos.",
      submitting: "Redirigiendo a Mercado Pago…",
      payButton: "Pagar con Mercado Pago",
      paymentCreateError: "No se pudo crear el pago",
      usersLabel: "Usuarios ({n} USD/mes c/u)",
      companiesLabel: "Empresas ({n} USD/mes c/u)",
    },
    en: {
      locale: "en-US",
      usersWord: "users",
      companiesWord: "companies",
      allModules: "all modules",
      perMonthWord: "mo",
      perYearWord: "yr",
      monthsWord: "months",
      tokensIncluded: "AI tokens included/mo",
      approxArs: "≈ your local currency ",
      customNoModules: "Select at least one module in custom mode",
      pricingError: "Could not load pricing. Try again in a few minutes.",
      submitting: "Redirecting to Mercado Pago…",
      payButton: "Pay with Mercado Pago",
      paymentCreateError: "Could not create the payment",
      usersLabel: "Users ({n} USD/mo each)",
      companiesLabel: "Companies ({n} USD/mo each)",
    },
  };
  var API_BASE_W = "https://zeron360.net/api/v1";
  var form = document.getElementById("signupForm");
  if (!form) return;

  var pricing = null;
  var totalEl = document.getElementById("signupTotal");
  var arsEl = document.getElementById("signupTotalArs");
  var msgEl = document.getElementById("signupMsg");
  var customBlock = document.getElementById("customBlock");
  var extraUsers = document.getElementById("extra_users");
  var extraCompanies = document.getElementById("extra_companies");
  var extraUsersLabel = document.getElementById("extraUsersLabel");
  var extraCompaniesLabel = document.getElementById("extraCompaniesLabel");
  var modBoxes = document.getElementById("moduleCheckboxes");
  var comboCards = document.getElementById("comboCards");

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmt(v) { return "$" + Number(v || 0).toLocaleString(T[LANG].locale); }

  function isCustom() { return (form.querySelector("input[name=plan]:checked") || {}).value === "custom"; }
  function isAnnual() { return (form.querySelector("input[name=cycle]:checked") || {}).value === "annual"; }

  function checkedModules() {
    return Array.prototype.slice.call(modBoxes.querySelectorAll("input[type=checkbox]:checked")).map(function (c) { return c.value; });
  }

  function toggleCustom() {
    var custom = isCustom();
    customBlock.style.display = custom ? "" : "none";
    extraUsers.disabled = !custom;
    extraCompanies.disabled = !custom;
    if (custom) {
      if (!parseInt(extraUsers.value || "0", 10) || parseInt(extraUsers.value, 10) < 1) extraUsers.value = "3";
      if (!parseInt(extraCompanies.value || "0", 10) || parseInt(extraCompanies.value, 10) < 1) extraCompanies.value = "1";
    }
  }

  function comboCardHTML(key, combo, isFirst) {
    return (
      '<label class="pp-plan-card pp-card" style="display:block;cursor:pointer">' +
      '<input type="radio" name="plan" value="combo:' + esc(key) + '"' + (isFirst ? " checked" : "") + ' style="margin-bottom:10px" />' +
      '<b style="display:block;font-size:17px;font-weight:800;color:#fff">' + esc(combo.label || key) + "</b>" +
      '<span class="plan-desc" style="display:block;font-size:13px;color:var(--muted);margin-top:4px">' +
      esc(combo.users) + " " + T[LANG].usersWord + " · " + esc(combo.companies) + " " + T[LANG].companiesWord + " · " + T[LANG].allModules + "</span>" +
      '<span class="plan-price" style="display:block;font-family:var(--font-mono);color:var(--blue);margin-top:8px">—</span>' +
      '<span class="plan-tokens" style="display:block;font-size:12px;color:var(--muted);margin-top:4px"></span>' +
      "</label>"
    );
  }

  function buildComboCards() {
    var customCard = comboCards.querySelector('input[value="custom"]') ? comboCards.querySelector('input[value="custom"]').closest(".pp-plan-card") : null;
    comboCards.querySelectorAll(".pp-plan-card[data-dynamic]").forEach(function (el) { el.remove(); });
    var keys = Object.keys(pricing.combos || {});
    if (!keys.length) {
      if (customCard) customCard.querySelector("input").checked = true;
      return;
    }
    keys.forEach(function (key, i) {
      var el = document.createElement("div");
      el.innerHTML = comboCardHTML(key, pricing.combos[key], i === 0);
      var card = el.firstChild;
      card.setAttribute("data-dynamic", "1");
      if (customCard) {
        comboCards.insertBefore(card, customCard);
      } else {
        comboCards.appendChild(card);
      }
    });
  }

  function updateCardPrices() {
    if (!pricing) return;
    var annual = isAnnual();
    var months = pricing.annual_months || 10;
    comboCards.querySelectorAll("input[name=plan]").forEach(function (el) {
      var card = el.closest(".pp-plan-card");
      if (!card || el.value === "custom") return;
      var key = el.value.split(":")[1];
      var combo = (pricing.combos || {})[key];
      if (!combo) return;
      var tokensEl = card.querySelector(".plan-tokens");
      if (tokensEl) tokensEl.textContent = combo.tokens ? Number(combo.tokens).toLocaleString(T[LANG].locale) + " " + T[LANG].tokensIncluded : "";
      var priceEl = card.querySelector(".plan-price");
      if (priceEl) {
        priceEl.textContent = annual
          ? fmt(combo.price_monthly_usd) + " × " + months + " = " + fmt(combo.price_monthly_usd * months) + " USD / " + T[LANG].perYearWord
          : fmt(combo.price_monthly_usd) + " USD / " + T[LANG].perMonthWord;
      }
    });
  }

  function computeTotal() {
    if (!pricing) return;
    var custom = isCustom();
    var annual = isAnnual();
    var months = annual ? (pricing.annual_months || 10) : 1;
    var monthly = 0;
    if (custom) {
      var u = Math.max(parseInt(extraUsers.value || "0", 10) || 0, 1);
      var e = Math.max(parseInt(extraCompanies.value || "0", 10) || 0, 1);
      var mods = checkedModules().length;
      monthly = u * (pricing.per_user_monthly_usd || 0) + e * (pricing.per_company_monthly_usd || 0) + mods * (pricing.per_module_usd || 0) * u * e;
    } else {
      var plan = (form.querySelector("input[name=plan]:checked") || {}).value || "";
      var combo = (pricing.combos || {})[plan.split(":")[1]];
      monthly = combo ? combo.price_monthly_usd : 0;
    }
    var total = monthly * months;
    totalEl.textContent = fmt(total) + (annual ? " (" + months + " " + T[LANG].monthsWord + ")" : "");
    arsEl.textContent = T[LANG].approxArs + fmt(Math.round(total * (pricing.usd_to_ars_rate || 0)));
    return total;
  }

  fetch(API_BASE_W + "/tenant-space/signup/pricing")
    .then(function (r) { return r.json(); })
    .then(function (p) {
      pricing = p;
      if (extraUsersLabel) extraUsersLabel.textContent = T[LANG].usersLabel.replace("{n}", p.per_user_monthly_usd);
      if (extraCompaniesLabel) extraCompaniesLabel.textContent = T[LANG].companiesLabel.replace("{n}", p.per_company_monthly_usd);
      modBoxes.innerHTML = (p.modules_catalog || []).map(function (slug) {
        return '<label class="pp-check"><input type="checkbox" value="' + esc(slug) + '" /><span>' + esc(slug) + " — " + Number(p.per_module_usd || 0) + " USD/u/e</span></label>";
      }).join("");
      buildComboCards();
      updateCardPrices();
      toggleCustom();
      computeTotal();
    })
    .catch(function () {
      msgEl.textContent = T[LANG].pricingError;
    });

  comboCards.addEventListener("change", function (ev) {
    if (ev.target && ev.target.name === "plan") { toggleCustom(); computeTotal(); }
  });
  form.querySelectorAll("input[name=cycle]").forEach(function (el) {
    el.addEventListener("change", function () { updateCardPrices(); computeTotal(); });
  });
  form.addEventListener("change", computeTotal);
  form.addEventListener("input", computeTotal);

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    msgEl.textContent = "";
    msgEl.className = "form-msg";
    var custom = isCustom();
    if (custom && !checkedModules().length) {
      msgEl.className = "form-msg err";
      msgEl.textContent = T[LANG].customNoModules;
      return;
    }
    var btn = form.querySelector("button[type=submit]");
    btn.disabled = true;
    btn.textContent = T[LANG].submitting;
    var payload = {
      company_name: form.company_name.value.trim(),
      email: form.email.value.trim(),
      password: form.password.value,
      plan: (form.querySelector("input[name=plan]:checked") || {}).value,
      cycle: (form.querySelector("input[name=cycle]:checked") || {}).value || "monthly",
      extra_users: custom ? Math.max(parseInt(extraUsers.value || "0", 10) || 0, 1) : 0,
      extra_companies: custom ? Math.max(parseInt(extraCompanies.value || "0", 10) || 0, 1) : 0,
      modules: custom ? checkedModules() : [],
    };
    fetch(API_BASE_W + "/tenant-space/signup/checkout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    })
      .then(function (r) {
        return r.json().then(function (d) {
          if (!r.ok) throw new Error(d.detail && typeof d.detail === "string" ? d.detail : T[LANG].paymentCreateError);
          return d;
        });
      })
      .then(function (d) { window.location.href = d.init_point; })
      .catch(function (e) { msgEl.className = "form-msg err"; msgEl.textContent = e.message; })
      .finally(function () { btn.disabled = false; btn.textContent = T[LANG].payButton; });
  });

  toggleCustom();
})();
