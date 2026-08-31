/* Portal de Partners — réplica completa del portal original (docs + calculadora + gestión) */
(function () {
  "use strict";

  var token = localStorage.getItem("zrn_partner_token");
  if (!token) { window.location.href = "/partner/login"; return; }

  function api(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({}, opts.headers || {});
    opts.headers["Authorization"] = "Bearer " + token;
    return fetch(API_BASE + path, opts).then(function (r) {
      if (r.status === 401) { localStorage.removeItem("zrn_partner_token"); window.location.href = "/partner/login"; throw new Error("auth"); }
      return r.json().then(function (d) {
        if (!r.ok) { var e = new Error(d && typeof d.detail === "string" ? d.detail : "Error"); e.status = r.status; throw e; }
        return d;
      });
    });
  }

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function usd(v) { return "$" + Number(v || 0).toFixed(2); }
  function humanSize(b) { if (!b) return ""; if (b < 1024) return b + " B"; if (b < 1024 * 1024) return (b / 1024).toFixed(0) + " KB"; return (b / 1024 / 1024).toFixed(1) + " MB"; }
  function fmtDate(v) { return v ? new Date(v).toLocaleDateString("es-AR", { day: "2-digit", month: "long", year: "numeric" }) : "—"; }

  var me = null;
  var docs = [];
  var pricing = null;
  var tab = "docs";
  var adminTab = "docs";

  /* ── calcQuote (port de lib/partnerPricing.ts) ── */
  function calcQuote(cfg, input) {
    var effUsers = Math.max(input.users, cfg.min_users);
    var effCompanies = Math.max(input.companies, 1);
    var usersCost = 0, companiesCost = 0, pricePerUser = 0, modulesCount = 0;
    if (input.mode === "complete") {
      usersCost = effUsers * cfg.complete_per_user;
      companiesCost = effCompanies * cfg.company_complete;
      pricePerUser = cfg.complete_per_user;
    } else {
      modulesCount = input.moduleKeys.length;
      usersCost = modulesCount * effUsers * cfg.module_per_user;
      companiesCost = modulesCount * effCompanies * cfg.company_per_module;
      pricePerUser = cfg.module_per_user;
    }
    var subscriptionMonthly = usersCost + companiesCost;
    var subscriptionAnnual = subscriptionMonthly * cfg.annual_months;
    var implementationTotal = input.implementation.reduce(function (s, k) { return s + (cfg.implementation_fees[k] || 0); }, 0);
    return {
      usersCost: usersCost, companiesCost: companiesCost,
      subscriptionMonthly: subscriptionMonthly, subscriptionAnnual: subscriptionAnnual,
      implementationTotal: implementationTotal,
      totalMonthly: subscriptionMonthly + implementationTotal,
      totalAnnual: subscriptionAnnual + implementationTotal,
      perUserMonthlyBreakdown: { users: effUsers, pricePerUser: pricePerUser },
      modulesCount: modulesCount,
      partnerCommission: {
        subscription20: subscriptionMonthly * (cfg.partner_commission_pct / 100),
        implementation80: implementationTotal * (cfg.partner_implementation_commission_pct / 100),
      },
    };
  }

  /* ── Estado de la calculadora ── */
  var calc = { mode: "complete", modules: [], users: 5, companies: 1, billing: "monthly", implementation: [] };

  /* ── Carga inicial ── */
  function loadAll() {
    api("/partner/me").then(function (p) {
      me = p;
      document.getElementById("pHello").textContent = "Hola, " + p.nombre + " " + p.apellido;
      document.getElementById("pCompany").textContent = p.empresa || "";
      if (p.is_admin) document.getElementById("tabAdmin").style.display = "";
    }).catch(function () {});
    api("/partner/documents").then(function (d) { docs = d || []; renderDocs(); }).catch(function () {});
    api("/partner/pricing").then(function (cfg) {
      pricing = cfg || {};
      renderCalculator();
    }).catch(function () { pricing = null; renderCalculator(); });
  }

  /* ── Tabs ── */
  document.querySelectorAll(".pp-seg button[data-tab]").forEach(function (b) {
    b.addEventListener("click", function () {
      tab = b.dataset.tab;
      document.querySelectorAll(".pp-seg button[data-tab]").forEach(function (x) { x.classList.toggle("on", x === b); });
      document.getElementById("tab-docs").style.display = tab === "docs" ? "" : "none";
      document.getElementById("tab-calc").style.display = tab === "calc" ? "" : "none";
      document.getElementById("tab-admin").style.display = tab === "admin" ? "" : "none";
      var titles = { docs: ["Documentos", "Material exclusivo para partners de ZRN360°."], calc: ["Calculadora de pricing", "Estimá el costo de ZRN360° para tu cliente y tu comisión."], admin: ["Gestión de Partners", "Cargá documentos y administrá las cuentas de partners."] };
      document.getElementById("ppTitle").textContent = titles[tab][0];
      document.getElementById("ppSub").textContent = titles[tab][1];
      if (tab === "admin") loadAdmin();
    });
  });

  /* ── Documentos ── */
  function renderDocs() {
    var grid = document.getElementById("docsGrid");
    grid.innerHTML = "";
    if (!docs.length) { document.getElementById("docsEmpty").style.display = ""; return; }
    document.getElementById("docsEmpty").style.display = "none";
    docs.forEach(function (d) {
      var card = document.createElement("div");
      card.className = "pp-doc";
      card.innerHTML =
        '<div style="display:flex;align-items:flex-start;gap:14px;margin-bottom:10px">' +
        '<div class="pp-doc-icon">📄</div>' +
        '<div style="min-width:0">' +
        '<h3>' + esc(d.name) + "</h3>" +
        (d.description ? '<p class="desc">' + esc(d.description) + "</p>" : "") +
        "</div></div>" +
        '<div class="meta">' +
        '<span class="pp-note" style="margin:0">' + fmtDate(d.updated_at) + " · " + humanSize(d.file_size) + "</span>" +
        '<button class="pp-btn primary" data-dl="' + d.id + '">⬇ Descargar</button>' +
        "</div>";
      grid.appendChild(card);
    });
    grid.querySelectorAll("button[data-dl]").forEach(function (b) {
      b.addEventListener("click", function () { downloadDoc(Number(b.dataset.dl), b); });
    });
  }

  function downloadDoc(id, btn) {
    btn.disabled = true;
    var old = btn.textContent;
    btn.textContent = "Descargando…";
    fetch(API_BASE + "/partner/documents/" + id + "/download", { headers: { "Authorization": "Bearer " + token } })
      .then(function (r) { if (!r.ok) throw new Error("error"); return r.blob(); })
      .then(function (blob) {
        var doc = docs.find(function (x) { return x.id === id; });
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = (doc ? doc.name : "documento") + ".pdf";
        document.body.appendChild(a); a.click(); a.remove();
        URL.revokeObjectURL(url);
      })
      .catch(function () { notice("No pudimos descargar el documento. Intentalo de nuevo.", true); })
      .finally(function () { btn.disabled = false; btn.textContent = old; });
  }

  /* ── Calculadora ── */
  function renderCalculator() {
    var wrap = document.getElementById("calcWrap");
    var loading = document.getElementById("calcLoading");
    if (!pricing) { loading.style.display = ""; wrap.style.display = "none"; return; }
    loading.style.display = "none";
    wrap.style.display = "";
    if (!pricing.modules) pricing.modules = [];

    document.getElementById("calcUsers").min = pricing.min_users || 1;
    document.getElementById("calcUsersNote").textContent = "Mínimo " + (pricing.min_users || 1) + ".";

    /* módulos */
    var ml = document.getElementById("modulesList");
    ml.innerHTML = "";
    pricing.modules.forEach(function (m) {
      var lbl = document.createElement("label");
      lbl.className = "pp-check";
      lbl.innerHTML = '<span style="display:inline-flex;align-items:center;gap:8px"><input type="checkbox" value="' + esc(m.key) + '" /> <span style="font-weight:500">' + esc(m.label) + "</span></span>";
      lbl.querySelector("input").addEventListener("change", function (e) {
        calc.modules = e.target.checked ? calc.modules.concat([m.key]) : calc.modules.filter(function (k) { return k !== m.key; });
        refreshQuote();
      });
      ml.appendChild(lbl);
    });

    /* implementación */
    var impl = document.getElementById("implList");
    impl.innerHTML = "";
    [["contabilidad", "Contabilidad"], ["arca", "ARCA"], ["rrhh", "RRHH"]].forEach(function (pair) {
      var lbl = document.createElement("label");
      lbl.className = "pp-check";
      lbl.innerHTML = '<span style="display:inline-flex;align-items:center;gap:8px"><input type="checkbox" value="' + pair[0] + '" /> <span style="font-weight:500">' + pair[1] + "</span></span>" +
        '<span class="fee">' + usd((pricing.implementation_fees || {})[pair[0]] || 0) + "</span>";
      lbl.querySelector("input").addEventListener("change", function (e) {
        calc.implementation = e.target.checked ? calc.implementation.concat([pair[0]]) : calc.implementation.filter(function (k) { return k !== pair[0]; });
        refreshQuote();
      });
      impl.appendChild(lbl);
    });

    refreshQuote();
  }

  function refreshQuote() {
    var cfg = pricing;
    calc.users = Math.max(Number(document.getElementById("calcUsers").value) || 1, 1);
    calc.companies = Math.max(Number(document.getElementById("calcCompanies").value) || 1, 1);
    var q = calcQuote(cfg, calc);

    var monthly = calc.billing === "monthly" ? q.subscriptionMonthly : q.subscriptionAnnual;
    var total = calc.billing === "monthly" ? q.totalMonthly : q.totalAnnual;
    var lbl = calc.billing === "monthly" ? "/ mes" : "/ año";
    var perUserPrice = calc.mode === "complete" ? cfg.complete_per_user : (q.modulesCount > 0 ? cfg.module_per_user * q.modulesCount : 0);
    var perCompanyPrice = calc.mode === "complete" ? cfg.company_complete : (q.modulesCount > 0 ? cfg.company_per_module * q.modulesCount : 0);
    var commSub = calc.billing === "monthly" ? q.partnerCommission.subscription20 : q.partnerCommission.subscription20 * cfg.annual_months;

    var rows = document.getElementById("quoteRows");
    rows.innerHTML =
      '<div class="pp-row"><span>Usuarios: ' + q.perUserMonthlyBreakdown.users + " × " + usd(perUserPrice) + '</span><span class="v">' + usd(q.usersCost) + "</span></div>" +
      '<div class="pp-row"><span>Empresas: ' + Math.max(calc.companies, 1) + " × " + usd(perCompanyPrice) + '</span><span class="v">' + usd(q.companiesCost) + "</span></div>" +
      '<div class="pp-row total" style="border:none;margin-top:8px"><span style="font-weight:600">Suscripción</span><span class="v" style="font-weight:600;font-size:15px">' + usd(monthly) + lbl + "</span></div>" +
      (q.implementationTotal > 0 ? '<div class="pp-row"><span>Implementación</span><span class="v">' + usd(q.implementationTotal) + "</span></div>" : "") +
      '<div class="pp-row total"><span style="font-family:var(--font-display);font-weight:800">Total</span><span class="v">' + usd(total) + lbl + "</span></div>";

    document.getElementById("commissionTotal").textContent = usd(commSub + q.partnerCommission.implementation80);
    document.getElementById("commissionDetail").textContent =
      cfg.partner_commission_pct + "% suscripción: " + usd(commSub) + " · " +
      cfg.partner_implementation_commission_pct + "% implementación: " + usd(q.partnerCommission.implementation80);
  }

  document.querySelectorAll("button[data-mode]").forEach(function (b) {
    b.addEventListener("click", function () {
      calc.mode = b.dataset.mode;
      document.querySelectorAll("button[data-mode]").forEach(function (x) { x.classList.toggle("on", x === b); });
      document.getElementById("modulesCard").style.display = calc.mode === "modules" ? "" : "none";
      refreshQuote();
    });
  });
  document.querySelectorAll("button[data-billing]").forEach(function (b) {
    b.addEventListener("click", function () {
      calc.billing = b.dataset.billing;
      document.querySelectorAll("button[data-billing]").forEach(function (x) { x.classList.toggle("on", x === b); });
      refreshQuote();
    });
  });
  document.getElementById("calcUsers").addEventListener("input", refreshQuote);
  document.getElementById("calcCompanies").addEventListener("input", refreshQuote);

  /* ── Gestión (admin) ── */
  var adminDocs = [], accounts = [];

  function loadAdmin() {
    if (!me || !me.is_admin) return;
    document.getElementById("adminLoading").style.display = "";
    Promise.all([api("/partner-admin/documents"), api("/partner-admin/accounts")])
      .then(function (res) {
        adminDocs = res[0]; accounts = res[1];
        renderAdminDocs(); renderAccounts();
      })
      .catch(function () { adminNotice("No pudimos cargar la gestión. Verificá tus permisos.", true); })
      .finally(function () { document.getElementById("adminLoading").style.display = "none"; });
  }

  document.querySelectorAll("button[data-atab]").forEach(function (b) {
    b.addEventListener("click", function () {
      adminTab = b.dataset.atab;
      document.querySelectorAll("button[data-atab]").forEach(function (x) { x.classList.toggle("on", x === b); });
      document.getElementById("atab-docs").style.display = adminTab === "docs" ? "" : "none";
      document.getElementById("atab-accounts").style.display = adminTab === "accounts" ? "" : "none";
      document.getElementById("atab-precios").style.display = adminTab === "precios" ? "" : "none";
      if (adminTab === "precios") renderPrecios();
    });
  });

  function badge(active) {
    return '<span class="pp-badge ' + (active ? "ok" : "no") + '"><span class="dot"></span>' + (active ? "Activo" : "Inactivo") + "</span>";
  }

  function renderAdminDocs() {
    var wrap = document.getElementById("adminDocsList");
    wrap.innerHTML = "";
    if (!adminDocs.length) { wrap.innerHTML = '<div class="pp-empty">No hay documentos cargados todavía.</div>'; return; }
    adminDocs.forEach(function (doc) {
      var row = document.createElement("div");
      row.className = "pp-card";
      row.style.display = "flex";
      row.style.flexWrap = "wrap";
      row.style.alignItems = "center";
      row.style.justifyContent = "space-between";
      row.style.gap = "14px";
      row.innerHTML =
        '<div style="min-width:0">' +
        '<p style="font-size:14px;font-weight:700;color:#fff">' + esc(doc.name) + "</p>" +
        '<p style="font-size:12px;color:var(--muted);margin-top:4px">' + fmtDate(doc.updated_at) + " · " + humanSize(doc.file_size) + " · " + badge(doc.is_active) + "</p>" +
        "</div>" +
        '<div style="display:flex;gap:8px">' +
        '<button class="pp-btn" data-toggle="' + doc.id + '">' + (doc.is_active ? "Desactivar" : "Activar") + "</button>" +
        '<button class="pp-btn danger" data-del="' + doc.id + '">🗑 Eliminar</button>' +
        "</div>";
      wrap.appendChild(row);
    });
    wrap.querySelectorAll("button[data-toggle]").forEach(function (b) {
      b.addEventListener("click", function () {
        var doc = adminDocs.find(function (x) { return x.id === Number(b.dataset.toggle); });
        api("/partner-admin/documents/" + doc.id, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !doc.is_active }) })
          .then(function () { adminNotice("Documento actualizado."); loadAdmin(); });
      });
    });
    wrap.querySelectorAll("button[data-del]").forEach(function (b) {
      b.addEventListener("click", function () {
        var doc = adminDocs.find(function (x) { return x.id === Number(b.dataset.del); });
        if (!confirm('¿Eliminar el documento "' + doc.name + '"?')) return;
        api("/partner-admin/documents/" + doc.id, { method: "DELETE" })
          .then(function () { adminNotice("Documento eliminado."); loadAdmin(); });
      });
    });
  }

  document.getElementById("uploadBtn").addEventListener("click", function () {
    document.getElementById("uploadFile").click();
  });
  document.getElementById("uploadFile").addEventListener("change", function (e) {
    var file = e.target.files[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".pdf")) { adminNotice("Solo se permiten archivos PDF.", true); return; }
    if (file.size > 10 * 1024 * 1024) { adminNotice("El archivo supera los 10 MB.", true); return; }
    var fd = new FormData();
    fd.append("file", file);
    fd.append("name", document.getElementById("uploadName").value.trim() || file.name.replace(/\.pdf$/i, ""));
    fd.append("sort_order", "0");
    api("/partner-admin/documents", { method: "POST", body: fd })
      .then(function () { adminNotice("Documento cargado correctamente."); document.getElementById("uploadName").value = ""; e.target.value = ""; loadAdmin(); })
      .catch(function (err) { adminNotice("No pudimos cargar el documento.", true); });
  });

  function renderAccounts() {
    var wrap = document.getElementById("accountsList");
    wrap.innerHTML = "";
    if (!accounts.length) { wrap.innerHTML = '<div class="pp-empty">No hay cuentas de partners registradas.</div>'; return; }
    accounts.forEach(function (acc) {
      var row = document.createElement("div");
      row.className = "pp-card";
      row.style.display = "flex";
      row.style.flexWrap = "wrap";
      row.style.alignItems = "center";
      row.style.justifyContent = "space-between";
      row.style.gap = "14px";
      row.innerHTML =
        '<div style="min-width:0;flex:1">' +
        '<p style="font-size:14px;font-weight:700;color:#fff">' + esc(acc.nombre + " " + acc.apellido + " · " + acc.empresa) + "</p>" +
        '<p style="font-size:12px;color:var(--muted);margin-top:3px">' + esc(acc.email) + "</p>" +
        '<p style="font-size:12px;color:var(--muted-2);margin-top:3px">CUIT: ' + esc(acc.cuit || "—") + " · Tel: " + esc(acc.telefono || "—") + " · " + esc(acc.provincia) + ", " + esc(acc.pais) + "</p>" +
        '<p style="font-size:12px;color:var(--muted-2);margin-top:3px">Alta: ' + fmtDate(acc.created_at) + " · Último acceso: " + fmtDate(acc.last_login_at) + " · " + badge(acc.is_active) + "</p>" +
        "</div>" +
        '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        '<button class="pp-btn" data-dls="' + acc.id + '">⬇ Descargas</button>' +
        '<button class="pp-btn" data-toggle="' + acc.id + '">' + (acc.is_active ? "Desactivar" : "Activar") + "</button>" +
        '<button class="pp-btn" data-reset="' + acc.id + '">🔑 Resetear clave</button>' +
        "</div>";
      wrap.appendChild(row);
    });
    wrap.querySelectorAll("button[data-toggle]").forEach(function (b) {
      b.addEventListener("click", function () {
        var acc = accounts.find(function (x) { return x.id === Number(b.dataset.toggle); });
        api("/partner-admin/accounts/" + acc.id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !acc.is_active }) })
          .then(function () { adminNotice("Cuenta actualizada."); loadAdmin(); });
      });
    });
    wrap.querySelectorAll("button[data-reset]").forEach(function (b) {
      b.addEventListener("click", function () {
        var acc = accounts.find(function (x) { return x.id === Number(b.dataset.reset); });
        if (!confirm("¿Resetear la contraseña de " + acc.email + "?")) return;
        api("/partner-admin/accounts/" + acc.id + "/reset-password", { method: "POST" })
          .then(function (d) {
            document.getElementById("newPasswordEmail").textContent = acc.email;
            document.getElementById("newPasswordValue").textContent = d.password;
            document.getElementById("newPasswordBox").style.display = "";
          });
      });
    });
    wrap.querySelectorAll("button[data-dls]").forEach(function (b) {
      b.addEventListener("click", function () {
        var acc = accounts.find(function (x) { return x.id === Number(b.dataset.dls); });
        openDownloads(acc);
      });
    });
  }

  function openDownloads(acc) {
    document.getElementById("dlEmail").textContent = acc.email;
    document.getElementById("dlBody").innerHTML = '<p style="color:var(--muted);font-size:14px;padding:20px 0;text-align:center">Cargando…</p>';
    document.getElementById("dlModal").style.display = "";
    api("/partner-admin/accounts/" + acc.id + "/downloads")
      .then(function (rows) {
        if (!rows.length) {
          document.getElementById("dlBody").innerHTML = '<p style="color:var(--muted);font-size:14px;padding:30px 0;text-align:center">Este partner todavía no descargó ningún documento.</p>';
          return;
        }
        var html = '<table class="pp-table"><thead><tr><th>Documento</th><th style="text-align:center">Cantidad</th><th style="text-align:right">Última vez</th></tr></thead><tbody>';
        rows.forEach(function (r) {
          html += "<tr><td>" + esc(r.name) + '</td><td style="text-align:center"><span class="pp-badge ok">' + r.downloads + '</span></td><td style="text-align:right;font-size:12px;color:var(--muted)">' + fmtDate(r.last_downloaded_at) + "</td></tr>";
        });
        html += "</tbody></table>";
        document.getElementById("dlBody").innerHTML = html;
      })
      .catch(function () { document.getElementById("dlBody").innerHTML = '<p style="color:var(--muted);font-size:14px">No pudimos cargar las descargas.</p>'; });
  }
  document.getElementById("dlClose").addEventListener("click", function () { document.getElementById("dlModal").style.display = "none"; });
  document.getElementById("dlModal").addEventListener("click", function (e) { if (e.target === this) this.style.display = "none"; });

  /* ── Precios ── */
  function renderPrecios() {
    var fields = [
      ["complete_per_user", "Suscripción completa / usuario (USD)", "0.01"],
      ["module_per_user", "Suscripción por módulo / usuario (USD)", "0.01"],
      ["company_complete", "Empresa adicional completa (USD)", "0.01"],
      ["company_per_module", "Empresa adicional por módulo (USD)", "0.01"],
      ["min_users", "Usuarios mínimos", "1"],
      ["annual_months", "Meses que cubre el pago anual", "1"],
      ["partner_commission_pct", "% comisión partner (suscripción)", "1"],
      ["partner_implementation_commission_pct", "% comisión partner (implementación)", "1"],
    ];
    var wrap = document.getElementById("preciosFields");
    wrap.innerHTML = "";
    fields.forEach(function (f) {
      var div = document.createElement("div");
      div.innerHTML = '<p class="pp-label">' + f[1] + '</p>';
      var input = document.createElement("input");
      input.type = "number"; input.step = f[2]; input.min = "0"; input.className = "pp-input"; input.value = String(pricing[f[0]]);
      input.dataset.key = f[0];
      div.appendChild(input);
      wrap.appendChild(div);
    });
    var fees = document.getElementById("preciosFees");
    fees.innerHTML = "";
    [["contabilidad", "Contabilidad"], ["arca", "ARCA"], ["rrhh", "RRHH"]].forEach(function (pair) {
      var div = document.createElement("div");
      div.innerHTML = '<p class="pp-label">' + pair[1] + "</p>";
      var input = document.createElement("input");
      input.type = "number"; input.step = "0.01"; input.min = "0"; input.className = "pp-input";
      input.value = String((pricing.implementation_fees || {})[pair[0]] || 0);
      input.dataset.fee = pair[0];
      div.appendChild(input);
      fees.appendChild(div);
    });
  }

  document.getElementById("savePrecios").addEventListener("click", function () {
    var cfg = JSON.parse(JSON.stringify(pricing));
    document.querySelectorAll("#preciosFields input").forEach(function (i) { cfg[i.dataset.key] = Number(i.value); });
    cfg.implementation_fees = cfg.implementation_fees || {};
    document.querySelectorAll("#preciosFees input").forEach(function (i) { cfg.implementation_fees[i.dataset.fee] = Number(i.value); });
    api("/partner-admin/pricing-config", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(cfg) })
      .then(function (res) { pricing = res; adminNotice("Precios actualizados correctamente."); })
      .catch(function () { adminNotice("No pudimos guardar los precios.", true); });
  });

  /* ── Notices ── */
  function notice(text, isErr) {
    var el = document.getElementById("notice");
    el.textContent = text;
    el.className = "pp-notice " + (isErr ? "err" : "ok");
    el.style.display = "";
    setTimeout(function () { el.style.display = "none"; }, 5000);
  }
  function adminNotice(text, isErr) {
    var el = document.getElementById("adminNotice");
    el.textContent = text;
    el.className = "pp-notice " + (isErr ? "err" : "ok");
    el.style.display = "";
    setTimeout(function () { el.style.display = "none"; }, 5000);
  }

  /* ── Logout ── */
  document.getElementById("logoutBtn").addEventListener("click", function () {
    localStorage.removeItem("zrn_partner_token");
    window.location.href = "/partner/login";
  });

  loadAll();
})();
