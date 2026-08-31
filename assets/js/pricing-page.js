/* Precios públicos — render desde la config viva (zrn360.io/precios) */
(function () {
  "use strict";
  var LANG = (document.documentElement.lang || "es").toLowerCase().startsWith("en") ? "en" : "es";
  var T = {
    es: {
      locale: "es-AR",
      allModules: "Todos",
      monthWord: "mes",
      usersUnit: "USD {n} por usuario por mes.",
      companiesUnit: "USD {n} por empresa por mes.",
      modulesUnit: "USD {n} por usuario por empresa por mes (individuales o combos).",
      annualUnit: "Pagás {n} meses: el descuento aplica a todo.",
      loadError: "No se pudieron cargar las tarifas. Reintentá en unos minutos.",
    },
    en: {
      locale: "en-US",
      allModules: "All",
      monthWord: "mo",
      usersUnit: "USD {n} per user per month.",
      companiesUnit: "USD {n} per company per month.",
      modulesUnit: "USD {n} per user per company per month (individual or bundles).",
      annualUnit: "Pay {n} months: the discount applies to everything.",
      loadError: "Could not load pricing. Try again in a few minutes.",
    },
  };

  var tbody = document.getElementById("combosTable");
  if (!tbody) return;

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function fmt(v) { return "USD " + Number(v || 0).toLocaleString(T[LANG].locale); }
  function setText(id, text) {
    var el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  fetch("https://zeron360.net/api/v1/tenant-space/signup/pricing")
    .then(function (r) { return r.json(); })
    .then(function (p) {
      var rows = "";
      Object.keys(p.combos || {}).forEach(function (key) {
        var c = p.combos[key] || {};
        rows +=
          "<tr><td>" + esc(c.label || key) + "</td>" +
          "<td>" + esc(c.users) + "</td>" +
          "<td>" + esc(c.companies) + "</td>" +
          "<td>" + T[LANG].allModules + "</td>" +
          "<td>" + (c.tokens ? Number(c.tokens).toLocaleString(T[LANG].locale) : "—") + "</td>" +
          "<td>" + fmt(c.price_monthly_usd) + " / " + T[LANG].monthWord + "</td></tr>";
      });
      tbody.innerHTML = rows;

      setText("unitUser", T[LANG].usersUnit.replace("{n}", p.per_user_monthly_usd));
      setText("unitCompany", T[LANG].companiesUnit.replace("{n}", p.per_company_monthly_usd));
      setText("unitModule", T[LANG].modulesUnit.replace("{n}", p.per_module_usd));
      setText("unitAnnual", T[LANG].annualUnit.replace("{n}", p.annual_months));
    })
    .catch(function () {
      tbody.innerHTML = '<tr><td colspan="6">' + T[LANG].loadError + "</td></tr>";
    });
})();
