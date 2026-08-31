/* Espacio de clientes — login + panel (zrn360.io) */
(function () {
  "use strict";

  var API_BASE_W = "https://zeron360.net/api/v1";
  var TOKEN_KEY = "zrn_space_token";
  var LANG = (document.documentElement.lang || "es").toLowerCase().startsWith("en") ? "en" : "es";
  var T = {
    es: {
      locale: "es-AR",
      loading: "Cargando tu servicio…",
      logout: "Salir",
      yourService: "Tu servicio",
      whatYouHave: "Lo que tenés contratado",
      changeService: "Cambiar mi servicio",
      historyTitle: "Historial de compras",
      yourCurrentPlan: "Tu plan actual",
      customPlan: "Plan personalizado",
      customDesc: "Agregá módulos puntuales y usuarios o empresas extra",
      comboWord: "Combo",
      planWord: "Plan",
      usersWord: "usuarios",
      companiesWord: "empresas",
      monthWord: "mes",
      allModulesShort: "todos los módulos",
      allModulesIncluded: "Todos los módulos (N) incluidos",
      modulesCount: "N módulos",
      unlimited: "Ilimitado",
      users: "Usuarios",
      companies: "Empresas",
      modules: "Módulos",
      projects: "Proyectos",
      accounts: "Cuentas",
      invoicing: "Facturación",
      opportunities: "Oportunidades",
      aiTokens: "Tokens IA",
      tokensIA: "tokens IA",
      cycleMonthly: "Facturación mensual",
      cycleAnnual: "Facturación anual (N meses)",
      noExpiry: "Sin vencimiento",
      expiresOn: "Vence el",
      expiresIn: "Vence en N días",
      expiredAgo: "Vencida hace N días",
      summary: "Resumen",
      total: "Total",
      payButton: "Pagar con Mercado Pago",
      paying: "Redirigiendo a Mercado Pago…",
      payNote: "Cambiar de plan renueva 30 días. Adicionales no modifican el vencimiento.",
      customModsHint: "Si pasás de un combo a personalizado, conservás solo los módulos que marques.",
      emptyCart: "Agregá al menos un módulo o un extra.",
      selectPlan: "Seleccioná un plan",
      extraUsers: "+ Usuarios",
      extraCompanies: "+ Empresas",
      perUnitMonth: "por unidad",
      approxLocal: "≈ tu moneda local ",
      plusUsers: "+N usuarios",
      plusCompanies: "+N empresas",
      moduleLine: "Módulo ",
      planLine: "Plan ",
      historyEmpty: "Todavía no realizaste compras en este espacio.",
      thDate: "Fecha",
      thConcept: "Concepto",
      thAmount: "Monto",
      thStatus: "Estado",
      statusApproved: "Aprobado",
      errorGeneric: "Ocurrió un error",
    },
    en: {
      locale: "en-US",
      loading: "Loading your service…",
      logout: "Log out",
      yourService: "Your service",
      whatYouHave: "What you have",
      changeService: "Change my service",
      historyTitle: "Purchase history",
      yourCurrentPlan: "Your current plan",
      customPlan: "Custom plan",
      customDesc: "Add specific modules and extra users or companies",
      comboWord: "Combo",
      planWord: "Plan",
      usersWord: "users",
      companiesWord: "companies",
      monthWord: "mo",
      allModulesShort: "all modules",
      allModulesIncluded: "All modules (N) included",
      modulesCount: "N modules",
      unlimited: "Unlimited",
      users: "Users",
      companies: "Companies",
      modules: "Modules",
      projects: "Projects",
      accounts: "Accounts",
      invoicing: "Invoicing",
      opportunities: "Opportunities",
      aiTokens: "AI tokens",
      tokensIA: "AI tokens",
      cycleMonthly: "Billing: monthly",
      cycleAnnual: "Billing: annual (N months)",
      noExpiry: "No expiration",
      expiresOn: "Expires on",
      expiresIn: "Expires in N days",
      expiredAgo: "Expired N days ago",
      summary: "Summary",
      total: "Total",
      payButton: "Pay with Mercado Pago",
      paying: "Redirecting to Mercado Pago…",
      payNote: "Changing plans renews 30 days. Add-ons do not change the expiry.",
      customModsHint: "Switching from a bundle to custom keeps only the modules you select.",
      emptyCart: "Add at least one module or an extra.",
      selectPlan: "Select a plan",
      extraUsers: "+ Users",
      extraCompanies: "+ Companies",
      perUnitMonth: "each",
      approxLocal: "≈ your local currency ",
      plusUsers: "+N users",
      plusCompanies: "+N companies",
      moduleLine: "Module ",
      planLine: "Plan ",
      historyEmpty: "No purchases in this space yet.",
      thDate: "Date",
      thConcept: "Item",
      thAmount: "Amount",
      thStatus: "Status",
      statusApproved: "Approved",
      errorGeneric: "Something went wrong",
    },
  };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function ars(v) { return "$" + Number(v || 0).toLocaleString("es-AR"); }
  function fmtUSD(v) { return "USD " + Number(v || 0).toFixed(2); }
  function fmtLocal(v) { return "$" + Number(v || 0).toLocaleString(T[LANG].locale); }

  /* ═══ LOGIN ═══ */
  var loginForm = document.getElementById("spaceLogin");
  if (loginForm) {
    loginForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var msg = document.getElementById("loginMsg");
      var btn = loginForm.querySelector("button[type=submit]");
      msg.className = "form-msg";
      btn.disabled = true;
      btn.textContent = "Ingresando…";
      fetch(API_BASE_W + "/tenant-space/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginForm.email.value.trim(), password: loginForm.password.value })
      })
        .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.detail && typeof d.detail === "string" ? d.detail : "Credenciales inválidas"); return d; }); })
        .then(function (d) {
          localStorage.setItem(TOKEN_KEY, d.access_token);
          window.location.href = "/espacio/panel";
        })
        .catch(function (e) { msg.className = "form-msg err"; msg.textContent = e.message; })
        .finally(function () { btn.disabled = false; btn.textContent = "Ingresar"; });
    });
  }

  /* ═══ PANEL ═══ */
  var token = localStorage.getItem(TOKEN_KEY);
  if (!loginForm && !token) { window.location.href = "/espacio/"; return; }

  if (!loginForm && token) {
    var me = null;
    var calc = null;

    function api(path, opts) {
      opts = opts || {};
      opts.headers = Object.assign({}, opts.headers || {});
      opts.headers["Authorization"] = "Bearer " + token;
      return fetch(API_BASE_W + path, opts).then(function (r) {
        if (r.status === 401) { localStorage.removeItem(TOKEN_KEY); window.location.href = "/espacio/"; throw new Error("auth"); }
        return r.json().then(function (d) {
          if (!r.ok) { var e = new Error(d && typeof d.detail === "string" ? d.detail : T[LANG].errorGeneric); e.status = r.status; throw e; }
          return d;
        });
      });
    }

    function daysLeft(iso) {
      if (!iso) return null;
      var d = (new Date(iso).getTime() - Date.now()) / 86400000;
      return Math.ceil(d);
    }

    function fail(msg) {
      var notice = document.getElementById("notice");
      notice.hidden = false;
      notice.className = "pp-notice err";
      notice.textContent = msg;
      setTimeout(function () { notice.hidden = true; }, 6000);
    }

    /* ── Tu servicio ── */
    function renderSummary() {
      document.getElementById("tName").textContent = me.name || "—";
      var isCalc = me.pricing_model === "calculator";
      var acq = me.modules_acquisition || {};
      var label;
      if (isCalc) {
        if (acq.mode === "combo") {
          var combo = ((me.calc_pricing || {}).combos || {})[acq.combo] || {};
          label = T[LANG].comboWord + " " + (combo.label || acq.combo || "");
        } else {
          label = T[LANG].customPlan;
        }
      } else {
        label = T[LANG].planWord + " " + (me.plan || "—");
      }
      document.getElementById("planBadge").innerHTML = '<span class="pp-badge ok"><span class="dot"></span>' + esc(label) + "</span>";

      var months = ((me.calc_pricing || {}).annual_months) || 10;
      document.getElementById("tCycle").textContent = me.billing_cycle === "annual"
        ? T[LANG].cycleAnnual.replace("N", months)
        : T[LANG].cycleMonthly;

      var dl = daysLeft(me.expires_at);
      var html;
      if (!me.expires_at) {
        html = '<span class="pp-badge ok"><span class="dot"></span>' + esc(T[LANG].noExpiry) + "</span>";
      } else if (dl < 0) {
        html = '<span class="pp-badge no"><span class="dot"></span>' + esc(T[LANG].expiredAgo.replace("N", Math.abs(dl))) + "</span>";
      } else if (dl <= 15) {
        html = '<span class="pp-badge no"><span class="dot"></span>' + esc(T[LANG].expiresIn.replace("N", dl)) + "</span>";
      } else {
        html = '<span class="pp-badge ok"><span class="dot"></span>' + esc(T[LANG].expiresOn + " " + new Date(me.expires_at).toLocaleDateString(T[LANG].locale)) + "</span>";
      }
      document.getElementById("tExpires").innerHTML = html;
    }

    /* ── Lo que tenés contratado ── */
    function renderItems() {
      var list = document.getElementById("itemsList");
      list.innerHTML = "";
      var isCalc = me.pricing_model === "calculator";
      var L = me.limits || {};
      var rows = [];
      function addRow(label, value) {
        rows.push('<li style="display:flex;justify-content:space-between;gap:16px;padding:6px 0;font-size:14px;color:var(--muted)">' +
          '<span><span style="color:var(--cyan);font-weight:700">✓</span> ' + esc(label) + "</span>" +
          '<span style="font-family:var(--font-mono);font-weight:600;color:#fff;font-variant-numeric:tabular-nums">' + value + "</span></li>");
      }

      addRow(T[LANG].users, esc((L.users_used || 0) + " / " + (L.max_users || 0)));
      if (isCalc) addRow(T[LANG].companies, esc((me.companies_used || 0) + " / " + (me.max_companies || 0)));

      var acq = me.modules_acquisition || {};
      if (isCalc) {
        if (acq.mode === "combo") {
          addRow(T[LANG].modules, esc(T[LANG].allModulesIncluded.replace("N", ((me.calc_pricing || {}).modules_catalog || []).length)));
        } else {
          addRow(T[LANG].modules, esc(T[LANG].modulesCount.replace("N", Object.keys(acq.modules || {}).length)));
        }
      } else {
        var legacyMods = (me.modules_enabled || []).length;
        if (legacyMods) addRow(T[LANG].modules, esc(T[LANG].modulesCount.replace("N", legacyMods)));
      }

      if (!isCalc) addRow(T[LANG].projects, esc((L.projects_used || 0) + " / " + (L.max_projects || 0)));
      if (isCalc && me.unlimited_accounts) {
        addRow(T[LANG].accounts, esc(T[LANG].unlimited));
        addRow(T[LANG].invoicing, esc(T[LANG].unlimited));
        addRow(T[LANG].opportunities, esc(T[LANG].unlimited));
      } else {
        addRow(T[LANG].accounts, esc((L.accounts_used || 0) + " / " + (L.max_accounts || 0)));
      }
      var tok = me.ai_tokens || {};
      addRow(T[LANG].aiTokens, esc(Number(tok.balance || 0).toLocaleString(T[LANG].locale)));

      list.innerHTML = rows.join("");

      var detail = document.getElementById("modulesDetail");
      detail.innerHTML = "";
      detail.hidden = true;
      if (isCalc && acq.mode === "individual") {
        var mods = acq.modules || {};
        detail.innerHTML = Object.keys(mods).map(function (slug) {
          var m = mods[slug] || {};
          return '<div style="display:flex;justify-content:space-between;gap:16px;padding:2px 0;font-size:13px;color:var(--muted)">' +
            "<span>" + esc(slug) + "</span>" +
            '<span style="font-family:var(--font-mono);font-weight:600;color:#fff;font-variant-numeric:tabular-nums">' + esc(fmtUSD(m.price_monthly_usd) + " / " + T[LANG].monthWord) + "</span></div>";
        }).join("");
        detail.hidden = false;
      }
    }

    /* ── Historial ── */
    function renderHistory() {
      api("/tenant-space/purchases").then(function (rows) {
        var wrap = document.getElementById("purchasesList");
        wrap.innerHTML = "";
        if (!rows || !rows.length) {
          wrap.innerHTML = '<div class="pp-empty">' + esc(T[LANG].historyEmpty) + "</div>";
          return;
        }
        var html = '<table class="pp-table"><thead><tr><th>' + esc(T[LANG].thDate) + "</th><th>" + esc(T[LANG].thConcept) +
          '</th><th style="text-align:right">' + esc(T[LANG].thAmount) + "</th><th>" + esc(T[LANG].thStatus) + "</th></tr></thead><tbody>";
        rows.forEach(function (r) {
          var badge = r.status === "approved"
            ? '<span class="pp-badge ok"><span class="dot"></span>' + esc(T[LANG].statusApproved) + "</span>"
            : '<span class="pp-badge no"><span class="dot"></span>' + esc(r.status) + "</span>";
          var amount = r.currency === "USD" ? fmtUSD(r.amount) : ars(r.amount);
          html += "<tr><td>" + new Date(r.created_at).toLocaleDateString(T[LANG].locale) + "</td><td>" + esc(r.description) +
            '</td><td style="text-align:right;font-family:var(--font-mono);font-variant-numeric:tabular-nums">' + amount + "</td><td>" + badge + "</td></tr>";
        });
        wrap.innerHTML = html + "</tbody></table>";
      }).catch(function () {});
    }

    /* ── Upgrades legacy (ARS, comportamiento actual intacto) ── */
    function renderLegacyUpgrades() {
      var P = me.pricing || {};
      document.getElementById("upUserPrice").textContent = ars(P.per_user_monthly) + " / mes por usuario";
      document.getElementById("upProjPrice").textContent = ars(P.per_project_monthly) + " / mes por proyecto";

      var packs = P.token_packs || [];
      var sel = document.getElementById("upTokensSel");
      sel.innerHTML = "";
      packs.forEach(function (p) { sel.innerHTML += '<option value="' + p.tokens + '">' + p.tokens.toLocaleString("es-AR") + " tokens — " + ars(p.price) + "</option>"; });

      var planSel = document.getElementById("upPlanSel");
      planSel.innerHTML = "";
      Object.keys(P.plans || {}).forEach(function (k) {
        var pl = P.plans[k];
        planSel.innerHTML += '<option value="' + k + '">' + k.charAt(0).toUpperCase() + k.slice(1) + " — " + ars(pl.price_monthly) + " / mes</option>";
      });

      function legacyCheckout(payload) {
        api("/tenant-space/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
          .then(function (d) { window.location.href = d.init_point; })
          .catch(function (e) { fail(e.message); });
      }

      document.getElementById("payUsers").addEventListener("click", function () {
        legacyCheckout({ type: "users", quantity: parseInt(document.getElementById("upUsersQty").value, 10) || 1 });
      });
      document.getElementById("payProjects").addEventListener("click", function () {
        legacyCheckout({ type: "projects", quantity: parseInt(document.getElementById("upProjQty").value, 10) || 1 });
      });
      document.getElementById("payTokens").addEventListener("click", function () {
        legacyCheckout({ type: "tokens", tokens: parseInt(document.getElementById("upTokensSel").value, 10) });
      });
      document.getElementById("payPlan").addEventListener("click", function () {
        legacyCheckout({ type: "plan", plan: document.getElementById("upPlanSel").value });
      });
    }

    /* ── Selector calculadora (carrito) ── */
    function checkedCalcModules() {
      var wrap = document.getElementById("calcModuleChecks");
      return Array.prototype.slice.call(wrap.querySelectorAll('input[type="checkbox"]:checked')).map(function (c) { return c.value; });
    }

    function computeCart() {
      var linesEl = document.getElementById("calcCartLines");
      var totalEl = document.getElementById("calcCartTotal");
      var localEl = document.getElementById("calcTotalLocal");
      var payBtn = document.getElementById("calcPayBtn");
      var payNote = document.getElementById("payNote");
      var uQty = document.getElementById("calcUsersQty");
      var cQty = document.getElementById("calcCompaniesQty");
      var planCards = document.getElementById("planCards");

      var radio = planCards.querySelector('input[name="calcPlan"]:checked');
      var key = radio ? radio.value : null;
      var lines = [];
      var total = 0;

      payBtn.disabled = false;
      payNote.textContent = T[LANG].payNote;
      payNote.style.color = "";

      if (!key || !calc) {
        totalEl.textContent = "—";
        localEl.textContent = "";
        linesEl.innerHTML = "";
        if (!key) { payBtn.disabled = true; payNote.textContent = T[LANG].selectPlan; }
        return;
      }

      function addLine(label, price) { lines.push({ label: label, price: Number(price || 0) }); }

      if (key === "custom") {
        var u = Math.max(parseInt(uQty.value, 10) || 0, 0);
        var e = Math.max(parseInt(cQty.value, 10) || 0, 0);
        var mods = checkedCalcModules();
        if (u > 0) addLine(T[LANG].plusUsers.replace("N", u), u * calc.perUser);
        if (e > 0) addLine(T[LANG].plusCompanies.replace("N", e), e * calc.perCompany);
        mods.forEach(function (slug) {
          addLine(T[LANG].moduleLine + slug, calc.perModule * calc.maxU * calc.maxE);
        });
        if (!mods.length && u === 0 && e === 0) {
          payBtn.disabled = true;
          payNote.textContent = T[LANG].emptyCart;
          payNote.style.color = "#FCA5A5";
        }
      } else {
        var c = calc.combos[key] || {};
        addLine(T[LANG].planLine + (c.label || key), c.price_monthly_usd);
        var qu = Math.max(parseInt(uQty.value, 10) || 0, 0);
        var qe = Math.max(parseInt(cQty.value, 10) || 0, 0);
        if (qu > 0) addLine(T[LANG].plusUsers.replace("N", qu), qu * calc.perUser);
        if (qe > 0) addLine(T[LANG].plusCompanies.replace("N", qe), qe * calc.perCompany);
      }

      total = lines.reduce(function (acc, l) { return acc + l.price; }, 0);
      linesEl.innerHTML = lines.map(function (l) {
        return '<li class="pp-row" style="padding:4px 0;font-size:14px">' +
          '<span style="color:var(--muted)">' + esc(l.label) + "</span>" +
          '<span class="v" style="font-weight:600;font-variant-numeric:tabular-nums">' + esc(fmtUSD(l.price)) + "</span></li>";
      }).join("");
      totalEl.textContent = Number(total).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      localEl.textContent = T[LANG].approxLocal + "$" + Math.round(total * calc.rate).toLocaleString(T[LANG].locale);
    }

    function doCartCheckout() {
      var planCards = document.getElementById("planCards");
      var radio = planCards.querySelector('input[name="calcPlan"]:checked');
      var key = radio ? radio.value : null;
      if (!key || !calc) return;
      var uQty = document.getElementById("calcUsersQty");
      var cQty = document.getElementById("calcCompaniesQty");
      var items = [];

      if (key === "custom") {
        var u = Math.max(parseInt(uQty.value, 10) || 0, 0);
        var e = Math.max(parseInt(cQty.value, 10) || 0, 0);
        if (u > 0) items.push({ kind: "users", qty: u });
        if (e > 0) items.push({ kind: "companies", qty: e });
        checkedCalcModules().forEach(function (slug) { items.push({ kind: "module", module: slug }); });
      } else {
        items.push({ kind: "combo", plan: key });
        var qu = Math.max(parseInt(uQty.value, 10) || 0, 0);
        var qe = Math.max(parseInt(cQty.value, 10) || 0, 0);
        if (qu > 0) items.push({ kind: "users", qty: qu });
        if (qe > 0) items.push({ kind: "companies", qty: qe });
      }
      if (!items.length) return;

      var payBtn = document.getElementById("calcPayBtn");
      payBtn.disabled = true;
      payBtn.textContent = T[LANG].paying;
      api("/tenant-space/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "cart", items: items })
      })
        .then(function (d) { window.location.href = d.init_point; })
        .catch(function (e) {
          fail(e.message);
          payBtn.disabled = false;
          payBtn.textContent = T[LANG].payButton;
        });
    }

    function renderCalcSelector() {
      var cp = me.calc_pricing || {};
      var combos = cp.combos || {};
      var catalog = cp.modules_catalog || [];
      calc = {
        combos: combos,
        catalog: catalog,
        perUser: Number(cp.per_user_monthly_usd || 13.90),
        perCompany: Number(cp.per_company_monthly_usd || 20),
        perModule: Number(cp.per_module_usd || 2),
        rate: Number(cp.usd_to_ars_rate || 0),
        maxU: Math.max((me.limits || {}).max_users || 0, 1),
        maxE: Math.max(me.max_companies || 0, 1),
      };
      var acq = me.modules_acquisition || {};
      var isCustomCurrent = me.plan === "custom";
      var currentCustomMonthly = 0;
      if (acq.mode === "individual") {
        Object.keys(acq.modules || {}).forEach(function (slug) {
          currentCustomMonthly += Number(((acq.modules || {})[slug] || {}).price_monthly_usd || 0);
        });
      }

      var planCards = document.getElementById("planCards");
      planCards.innerHTML = "";

      function cardHtml(key, label, desc, price, isCurrent) {
        return '<label class="pp-card" style="display:block;cursor:pointer;transition:border-color .15s ease,background .15s ease">' +
          '<input type="radio" name="calcPlan" value="' + esc(key) + '"' + (isCurrent ? " checked" : "") + ' style="accent-color:#22D3EE" />' +
          '<span style="display:flex;justify-content:space-between;gap:8px;margin-top:8px">' +
          "<b style=\"font-size:15px;font-weight:700;color:#fff\">" + esc(label) + "</b>" +
          (isCurrent ? '<span class="pp-badge ok"><span class="dot"></span>' + esc(T[LANG].yourCurrentPlan) + "</span>" : "") +
          "</span>" +
          '<span style="display:block;font-size:13px;color:var(--muted);margin-top:4px">' + esc(desc) + "</span>" +
          '<span style="display:block;font-family:var(--font-mono);font-weight:600;font-variant-numeric:tabular-nums;color:var(--cyan);margin-top:8px">' +
          esc(price === null || price === undefined ? "—" : fmtUSD(price) + " / " + T[LANG].monthWord) + "</span></label>";
      }

      Object.keys(combos).forEach(function (key) {
        var c = combos[key] || {};
        var desc = (c.users || 0) + " " + T[LANG].usersWord + " · " + (c.companies || 0) + " " + T[LANG].companiesWord + " · " + T[LANG].allModulesShort;
        planCards.innerHTML += cardHtml(key, c.label || key, desc, c.price_monthly_usd, me.plan === key);
      });
      planCards.innerHTML += cardHtml("custom", T[LANG].customPlan, T[LANG].customDesc, isCustomCurrent ? currentCustomMonthly : null, isCustomCurrent);

      var modWrap = document.getElementById("calcModuleChecks");
      modWrap.innerHTML = "";
      var modFee = calc.perModule * calc.maxU * calc.maxE;
      catalog.forEach(function (slug) {
        modWrap.innerHTML += '<label class="pp-check">' +
          '<input type="checkbox" value="' + esc(slug) + '" />' +
          "<span>" + esc(slug) + '</span><span class="fee">' + esc(fmtUSD(modFee) + " / " + T[LANG].monthWord) + "</span></label>";
      });
      document.getElementById("customModsHint").textContent = T[LANG].customModsHint;

      document.getElementById("calcUsersHint").textContent = fmtUSD(calc.perUser) + " / " + T[LANG].monthWord + " " + T[LANG].perUnitMonth;
      document.getElementById("calcCompaniesHint").textContent = fmtUSD(calc.perCompany) + " / " + T[LANG].monthWord + " " + T[LANG].perUnitMonth;

      var uQty = document.getElementById("calcUsersQty");
      var cQty = document.getElementById("calcCompaniesQty");
      var customModules = document.getElementById("customModules");

      function syncSelection() {
        Array.prototype.forEach.call(planCards.querySelectorAll("label"), function (lb) {
          var on = lb.querySelector("input").checked;
          lb.style.borderColor = on ? "rgba(34,211,238,.5)" : "";
          lb.style.background = on ? "rgba(34,211,238,.08)" : "";
        });
      }

      function applyMode() {
        var custom = (planCards.querySelector('input[name="calcPlan"]:checked') || {}).value === "custom";
        customModules.hidden = !custom;
      }

      function syncModuleChecks() {
        Array.prototype.forEach.call(modWrap.querySelectorAll("label"), function (lb) {
          var on = lb.querySelector("input").checked;
          if (on) lb.classList.add("on");
          else lb.classList.remove("on");
        });
      }

      planCards.addEventListener("change", function () { applyMode(); syncSelection(); computeCart(); });
      modWrap.addEventListener("change", function () { syncModuleChecks(); computeCart(); });
      uQty.addEventListener("input", computeCart);
      cQty.addEventListener("input", computeCart);
      document.getElementById("calcPayBtn").addEventListener("click", doCartCheckout);

      applyMode();
      syncSelection();
      computeCart();
    }

    /* ── Boot ── */
    document.getElementById("logoutBtn").textContent = T[LANG].logout;
    document.getElementById("summaryTitle").textContent = T[LANG].yourService;
    document.getElementById("whatTitle").textContent = T[LANG].whatYouHave;
    document.getElementById("changeTitle").textContent = T[LANG].changeService;
    document.getElementById("historyTitle").textContent = T[LANG].historyTitle;
    document.getElementById("cartTitle").textContent = T[LANG].summary;
    document.getElementById("modsTitle").textContent = T[LANG].modules;
    document.getElementById("calcUsersLabel").textContent = T[LANG].extraUsers;
    document.getElementById("calcCompaniesLabel").textContent = T[LANG].extraCompanies;
    document.getElementById("payNote").textContent = T[LANG].payNote;
    document.getElementById("calcPayBtn").textContent = T[LANG].payButton;
    document.getElementById("totalLabel").textContent = T[LANG].total + ":";

    var notice = document.getElementById("notice");
    notice.hidden = false;
    notice.className = "pp-notice";
    notice.textContent = T[LANG].loading;

    document.getElementById("logoutBtn").addEventListener("click", function () {
      localStorage.removeItem(TOKEN_KEY);
      window.location.href = "/espacio/";
    });

    api("/tenant-space/me").then(function (d) {
      me = d;
      notice.hidden = true;
      renderSummary();
      renderItems();
      renderHistory();
      if (me.pricing_model === "calculator") {
        document.getElementById("selectorCalc").hidden = false;
        renderCalcSelector();
      } else {
        document.getElementById("selectorLegacy").hidden = false;
        renderLegacyUpgrades();
      }
    }).catch(function (e) {
      if (e.message !== "auth") { notice.className = "pp-notice err"; notice.textContent = e.message; notice.hidden = false; }
    });
  }
})();
