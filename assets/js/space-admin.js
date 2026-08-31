/* Consola de administración — Clientes y suscripciones (zrn360.io/espacio/admin) */
(function () {
  "use strict";

  var API_BASE_W = "https://zeron360.net/api/v1";
  var TOKEN_KEY = "zrn_space_token";
  var LANG = (document.documentElement.lang || "es").toLowerCase().startsWith("en") ? "en" : "es";
  var T = {
    es: {
      invalidCredentials: "Credenciales inválidas",
      sessionExpired: "Tu sesión expiró. Volvé a ingresar.",
      restricted: "Acceso restringido: solo superadministradores pueden administrar clientes y precios",
      saved: "Guardado",
      saveError: "Error al guardar",
      loadError: "No se pudo cargar la información",
      catalogTitle: "Módulos del catálogo",
      comboKey: "Clave (slug)",
      comboName: "Nombre",
      comboUsers: "Usuarios",
      comboCompanies: "Empresas",
      comboPrice: "Precio (USD/mes)",
      comboTokens: "Tokens IA/mes",
      addCombo: "+ Agregar paquete",
      delete: "Eliminar",
      confirmDelete: "¿Eliminar?",
      keyRequired: "Todos los paquetes necesitan una clave",
      keyInvalid: "Claves válidas: minúsculas, números y guiones (ej. growth-pro)",
      keyDuplicate: "Hay claves de paquete duplicadas",
      labelRequired: "Todos los paquetes necesitan un nombre",
      fieldNumberInvalid: "Ingresá un número válido",
      fieldError: "Revisá «{field}» del paquete «{combo}»",
      pricePositive: "Precio (USD/mes) debe ser mayor a 0",
      usersNegative: "Usuarios no puede ser negativo",
      companiesNegative: "Empresas no puede ser negativo",
      tokensNegative: "Tokens IA no puede ser negativo",
      clientsTitle: "Clientes",
      plansTitle: "Planes y suscripciones",
      totalClients: "Clientes",
      activeClients: "Activos",
      expiredClients: "Vencidos",
      suspendedClients: "Suspendidos",
      searchPlaceholder: "Nombre o subdominio…",
      thCompany: "Empresa",
      thPlan: "Plan",
      thUsers: "Usuarios",
      thCompanies: "Empresas",
      thExpiry: "Vencimiento",
      thStatus: "Estado",
      active: "Activo",
      suspended: "Suspendido",
      suspend: "Suspender",
      activate: "Activar",
      confirmSuspend: "¿Suspender?",
      confirmActivate: "¿Activar?",
      noExpiry: "Sin vencimiento",
      expiresOn: "Vence el",
      expiresInDays: "Vence en {n} días",
      expiredDaysAgo: "Vencida hace {n} días",
      allModulesShort: "Todos los módulos ({n})",
      someModules: "{n} módulos",
      noClients: "No hay clientes para mostrar.",
      suspendError: "No se pudo actualizar el cliente",
      monthWord: "mes",
      yearWord: "año",
    },
    en: {
      invalidCredentials: "Invalid credentials",
      sessionExpired: "Your session expired. Log in again.",
      restricted: "Restricted access: only superadmins can manage clients and pricing",
      saved: "Saved",
      saveError: "Error saving",
      loadError: "Could not load the information",
      catalogTitle: "Catalog modules",
      comboKey: "Key (slug)",
      comboName: "Label",
      comboUsers: "Users",
      comboCompanies: "Companies",
      comboPrice: "Price (USD/mo)",
      comboTokens: "AI tokens/mo",
      addCombo: "+ Add bundle",
      delete: "Delete",
      confirmDelete: "Delete?",
      keyRequired: "Every bundle needs a key",
      keyInvalid: "Valid keys: lowercase, numbers and dashes (e.g. growth-pro)",
      keyDuplicate: "Duplicate bundle keys",
      labelRequired: "Every bundle needs a label",
      fieldNumberInvalid: "Enter a valid number",
      fieldError: "Check «{field}» of bundle «{combo}»",
      pricePositive: "Price (USD/mo) must be greater than 0",
      usersNegative: "Users cannot be negative",
      companiesNegative: "Companies cannot be negative",
      tokensNegative: "AI tokens cannot be negative",
      clientsTitle: "Clients",
      plansTitle: "Plans & subscriptions",
      totalClients: "Clients",
      activeClients: "Active",
      expiredClients: "Expired",
      suspendedClients: "Suspended",
      searchPlaceholder: "Name or subdomain…",
      thCompany: "Company",
      thPlan: "Plan",
      thUsers: "Users",
      thCompanies: "Companies",
      thExpiry: "Expiry",
      thStatus: "Status",
      active: "Active",
      suspended: "Suspended",
      suspend: "Suspend",
      activate: "Activate",
      confirmSuspend: "Suspend?",
      confirmActivate: "Activate?",
      noExpiry: "No expiration",
      expiresOn: "Expires on",
      expiresInDays: "Expires in {n} days",
      expiredDaysAgo: "Expired {n} days ago",
      allModulesShort: "All modules ({n})",
      someModules: "{n} modules",
      noClients: "No clients to show.",
      suspendError: "Could not update the client",
      monthWord: "mo",
      yearWord: "yr",
    },
  };

  var cfg = null;
  var clients = [];
  var comboCounter = 0;

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function num(v) {
    if (v == null) return NaN;
    var str = String(v).trim().replace(/\s/g, "");
    if (str === "") return NaN;
    if (str.indexOf(",") !== -1) {
      str = str.replace(/\./g, "").replace(",", ".");
    } else {
      var parts = str.split(".");
      if (parts.length > 2) return NaN;
      if (parts.length === 2 && parts[1].length === 3) str = str.replace(".", "");
    }
    var n = Number(str);
    return isNaN(n) ? NaN : n;
  }

  function showLogin() {
    $("restrictedNotice").hidden = true;
    $("adminConsole").hidden = true;
    $("adminLogin").hidden = false;
  }
  function showConsole() {
    $("restrictedNotice").hidden = true;
    $("adminLogin").hidden = true;
    $("adminConsole").hidden = false;
  }
  function showRestricted() {
    $("restrictedNotice").textContent = T[LANG].restricted;
    $("restrictedNotice").hidden = false;
    $("adminConsole").hidden = true;
    $("adminLogin").hidden = false;
  }
  function showLoginError(msg) {
    var m = $("loginMsg");
    m.textContent = msg;
    m.className = "form-msg err";
  }

  /* ═══════════════ Clientes ═══════════════ */

  function daysLeft(iso) {
    if (!iso) return null;
    return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
  }

  function expiryText(t) {
    var dl = daysLeft(t.expires_at);
    if (dl === null) return '<span class="mono" style="color:var(--muted)">' + T[LANG].noExpiry + "</span>";
    if (dl < 0) return '<span class="mono" style="color:#F87171">' + T[LANG].expiredDaysAgo.replace("{n}", Math.abs(dl)) + "</span>";
    if (dl <= 15) return '<span class="mono" style="color:#FBBF24">' + T[LANG].expiresInDays.replace("{n}", dl) + "</span>";
    return '<span class="mono" style="color:var(--muted)">' + T[LANG].expiresOn + " " + new Date(t.expires_at).toLocaleDateString(T[LANG].locale || "es-AR") + "</span>";
  }

  function modulesText(t) {
    if (t.pricing_model === "calculator" && t.modules_summary === "all") {
      return T[LANG].allModulesShort.replace("{n}", t.catalog_size);
    }
    var mods = Array.isArray(t.modules_summary) ? t.modules_summary : [];
    if (!mods.length) return "—";
    return T[LANG].someModules.replace("{n}", mods.length) + ': <span class="mono" style="font-size:11px">' + esc(mods.join(", ")) + "</span>";
  }

  function renderSummary() {
    var total = clients.length;
    var activeCount = clients.filter(function (c) { return c.is_active; }).length;
    var expired = clients.filter(function (c) { var d = daysLeft(c.expires_at); return c.is_active && d !== null && d < 0; }).length;
    var suspended = total - activeCount;
    $("clientsSummary").innerHTML =
      '<div class="stat"><b>' + total + "</b><span>" + T[LANG].totalClients + "</span></div>" +
      '<div class="stat"><b>' + activeCount + "</b><span>" + T[LANG].activeClients + "</span></div>" +
      '<div class="stat"><b>' + expired + "</b><span>" + T[LANG].expiredClients + "</span></div>" +
      '<div class="stat"><b>' + suspended + "</b><span>" + T[LANG].suspendedClients + "</span></div>";
  }

  function renderClients(filter) {
    filter = (filter || "").trim().toLowerCase();
    var rows = "";
    clients
      .filter(function (c) {
        return !filter || (c.name || "").toLowerCase().indexOf(filter) !== -1 || (c.subdomain || "").toLowerCase().indexOf(filter) !== -1;
      })
      .forEach(function (c) {
        var planLabel = c.plan_label || c.plan;
        var statusBadge = c.is_active
          ? '<span class="pp-badge ok"><span class="dot"></span>' + T[LANG].active + "</span>"
          : '<span class="pp-badge no"><span class="dot"></span>' + T[LANG].suspended + "</span>";
        rows +=
          "<tr>" +
          "<td><b style='color:#fff'>" + esc(c.name) + "</b><br /><span class='mono' style='font-size:11px;color:var(--muted)'>" + esc(c.subdomain) + "</span></td>" +
          "<td>" + esc(planLabel) + "</td>" +
          "<td class='mono'>" + esc(c.users_used) + " / " + esc(c.max_users) + "</td>" +
          "<td class='mono'>" + esc(c.companies_used) + " / " + esc(c.max_companies) + "</td>" +
          "<td>" + expiryText(c) + "</td>" +
          "<td>" + statusBadge + "</td>" +
          '<td style="text-align:right"><button type="button" class="pp-btn ' + (c.is_active ? "danger" : "primary") + ' toggle-btn" data-id="' + c.id + '" data-active="' + (c.is_active ? "1" : "0") + '">' +
          (c.is_active ? T[LANG].suspend : T[LANG].activate) + "</button></td>" +
          "</tr>";
      });
    $("clientsBody").innerHTML = rows || '<tr><td colspan="7" class="pp-meta">' + T[LANG].noClients + "</td></tr>";

    $("clientsBody").querySelectorAll(".toggle-btn").forEach(function (btn) {
      var id = btn.getAttribute("data-id");
      var currentlyActive = btn.getAttribute("data-active") === "1";
      var confirmText = currentlyActive ? T[LANG].confirmSuspend : T[LANG].confirmActivate;
      btn.addEventListener("click", function () {
        if (btn.textContent !== confirmText) {
          btn.textContent = confirmText;
          setTimeout(function () {
            if (btn.isConnected) btn.textContent = currentlyActive ? T[LANG].suspend : T[LANG].activate;
          }, 2500);
          return;
        }
        btn.disabled = true;
        fetch(API_BASE_W + "/tenant-space/admin/tenants/" + id, {
          method: "PATCH",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + localStorage.getItem(TOKEN_KEY) },
          body: JSON.stringify({ is_active: !currentlyActive }),
        })
          .then(function (r) {
            if (!r.ok) throw new Error(T[LANG].suspendError);
            return r.json();
          })
          .then(function () {
            var c = clients.find(function (x) { return String(x.id) === String(id); });
            if (c) c.is_active = !currentlyActive;
            renderSummary();
            renderClients($("searchInput").value);
          })
          .catch(function () {
            btn.disabled = false;
            btn.textContent = currentlyActive ? T[LANG].suspend : T[LANG].activate;
            $("restrictedNotice").textContent = T[LANG].suspendError;
            $("restrictedNotice").hidden = false;
          });
      });
    });
  }

  /* ═══════════════ Planes (ABM) ═══════════════ */

  function comboCardHTML(key, c) {
    var uniq = "combo_" + comboCounter++;
    return (
      '<div class="pp-card combo-edit" data-uniq="' + uniq + '">' +
      '<div class="combo-head">' +
      '<input type="text" class="combo-key-input" data-role="key" value="' + esc(key) + '" placeholder="ej. growth-pro" aria-label="' + T[LANG].comboKey + '" />' +
      '<button type="button" class="pp-btn danger combo-del" data-role="del">' + T[LANG].delete + "</button>" +
      "</div>" +
      '<div class="pp-grid c2">' +
      '<div class="field"><label>' + T[LANG].comboName + '</label><input type="text" data-role="label" value="' + esc(c.label) + '" /></div>' +
      '<div class="field"><label>' + T[LANG].comboPrice + '</label><input type="text" inputmode="decimal" autocomplete="off" data-role="price" value="' + esc(c.price_monthly_usd) + '" /></div>' +
      '<div class="field"><label>' + T[LANG].comboUsers + '</label><input type="text" inputmode="numeric" autocomplete="off" data-role="users" value="' + esc(c.users) + '" /></div>' +
      '<div class="field"><label>' + T[LANG].comboCompanies + '</label><input type="text" inputmode="numeric" autocomplete="off" data-role="companies" value="' + esc(c.companies) + '" /></div>' +
      '<div class="field"><label>' + T[LANG].comboTokens + '</label><input type="text" inputmode="numeric" autocomplete="off" data-role="tokens" value="' + esc(c.tokens == null ? "" : c.tokens) + '" /></div>' +
      "</div>" +
      "</div>"
    );
  }

  function renderCombos(combos) {
    var editor = $("combosEditor");
    editor.innerHTML = "";
    Object.keys(combos).forEach(function (key) {
      var el = document.createElement("div");
      el.innerHTML = comboCardHTML(key, combos[key]);
      editor.appendChild(el.firstChild);
    });
    bindComboCards();
  }

  function bindComboCards() {
    $("combosEditor").querySelectorAll(".combo-edit").forEach(function (card) {
      var del = card.querySelector("[data-role=del]");
      del.addEventListener("click", function () {
        if (del.textContent === T[LANG].confirmDelete) {
          card.remove();
        } else {
          del.textContent = T[LANG].confirmDelete;
          del.classList.add("confirm");
          setTimeout(function () {
            if (del.isConnected) {
              del.textContent = T[LANG].delete;
              del.classList.remove("confirm");
            }
          }, 2500);
        }
      });
    });
  }

  function addBlankCombo() {
    var editor = $("combosEditor");
    var el = document.createElement("div");
    el.innerHTML = comboCardHTML("", { label: "", users: 5, companies: 1, price_monthly_usd: 0 });
    editor.appendChild(el.firstChild);
    bindComboCards();
    editor.lastElementChild.querySelector("[data-role=label]").focus();
  }

  function fillForm(c) {
    $("fRate").value = c.usd_to_ars_rate;
    $("fUser").value = c.per_user_monthly_usd;
    $("fCompany").value = c.per_company_monthly_usd;
    $("fModule").value = c.per_module_usd;
    $("fAnnual").value = c.annual_months;
    renderCombos(c.combos || {});
    var mods = c.modules_catalog || [];
    $("catalogInfo").textContent = T[LANG].catalogTitle + " (" + mods.length + "): " + mods.join(", ");
  }

  function clearHighlights() {
    $("combosEditor").querySelectorAll(".invalid").forEach(function (el) {
      el.classList.remove("invalid");
    });
  }

  function fieldLabel(role) {
    return role === "price" ? T[LANG].comboPrice
      : role === "users" ? T[LANG].comboUsers
      : role === "companies" ? T[LANG].comboCompanies
      : role === "tokens" ? T[LANG].comboTokens
      : role;
  }

  function failCard(card, role, msg) {
    var input = card.querySelector('[data-role="' + role + '"]');
    if (input) input.classList.add("invalid");
    var comboName = (card.querySelector('[data-role="label"]').value || "").trim() ||
      (card.querySelector('[data-role="key"]').value || "").trim();
    return T[LANG].fieldError.replace("{field}", fieldLabel(role)).replace("{combo}", comboName || "—") + ": " + msg;
  }

  function collectAndValidate() {
    clearHighlights();
    var combos = {};
    var cards = $("combosEditor").querySelectorAll(".combo-edit");
    var seen = {};
    for (var i = 0; i < cards.length; i++) {
      var card = cards[i];
      var key = (card.querySelector('[data-role="key"]').value || "").trim().toLowerCase();
      var label = (card.querySelector('[data-role="label"]').value || "").trim();
      var users = num(card.querySelector('[data-role="users"]').value);
      var companies = num(card.querySelector('[data-role="companies"]').value);
      var price = num(card.querySelector('[data-role="price"]').value);
      var tokens = num(card.querySelector('[data-role="tokens"]').value);

      if (!key && !label && isNaN(users) && isNaN(companies) && isNaN(price) && isNaN(tokens)) {
        card.remove();
        continue;
      }
      if (!key) {
        card.querySelector('[data-role="key"]').classList.add("invalid");
        return { error: T[LANG].keyRequired };
      }
      if (!/^[a-z0-9_-]+$/.test(key)) {
        card.querySelector('[data-role="key"]').classList.add("invalid");
        return { error: T[LANG].keyInvalid };
      }
      if (seen[key]) {
        card.querySelector('[data-role="key"]').classList.add("invalid");
        return { error: T[LANG].keyDuplicate };
      }
      seen[key] = true;
      if (!label) {
        card.querySelector('[data-role="label"]').classList.add("invalid");
        return { error: T[LANG].labelRequired };
      }
      if (isNaN(users)) return { error: failCard(card, "users", T[LANG].fieldNumberInvalid) };
      if (users < 0) return { error: failCard(card, "users", T[LANG].usersNegative) };
      if (isNaN(companies)) return { error: failCard(card, "companies", T[LANG].fieldNumberInvalid) };
      if (companies < 0) return { error: failCard(card, "companies", T[LANG].companiesNegative) };
      if (isNaN(price)) return { error: failCard(card, "price", T[LANG].fieldNumberInvalid) };
      if (price <= 0) return { error: failCard(card, "price", T[LANG].pricePositive) };
      var entry = { label: label, users: users, companies: companies, price_monthly_usd: price };
      if (!isNaN(tokens)) {
        if (tokens < 0) return { error: failCard(card, "tokens", T[LANG].tokensNegative) };
        entry.tokens = Math.round(tokens);
      }
      combos[key] = entry;
    }
    return { combos: combos };
  }

  function buildConfig() {
    var out = JSON.parse(JSON.stringify(cfg));
    var nRate = num($("fRate").value);
    if (!isNaN(nRate)) out.usd_to_ars_rate = nRate;
    var nUser = num($("fUser").value);
    if (!isNaN(nUser)) out.per_user_monthly_usd = nUser;
    var nCompany = num($("fCompany").value);
    if (!isNaN(nCompany)) out.per_company_monthly_usd = nCompany;
    var nModule = num($("fModule").value);
    if (!isNaN(nModule)) out.per_module_usd = nModule;
    var nAnnual = num($("fAnnual").value);
    if (!isNaN(nAnnual)) out.annual_months = nAnnual;
    var collected = collectAndValidate();
    if (collected.error) return { error: collected.error };
    out.combos = collected.combos;
    return { config: out };
  }

  /* ═══════════════ Carga / login / tabs ═══════════════ */

  function loadAll() {
    return Promise.all([
      fetch(API_BASE_W + "/tenant-space/admin/tenants", { headers: { Authorization: "Bearer " + localStorage.getItem(TOKEN_KEY) } }),
      fetch(API_BASE_W + "/tenant-space/admin/pricing", { headers: { Authorization: "Bearer " + localStorage.getItem(TOKEN_KEY) } }),
    ]).then(function (responses) {
      if (responses.some(function (r) { return r.status === 401; })) {
        localStorage.removeItem(TOKEN_KEY);
        showLogin();
        showLoginError(T[LANG].sessionExpired);
        throw new Error("auth");
      }
      if (responses.some(function (r) { return r.status === 403; })) {
        showRestricted();
        throw new Error("forbidden");
      }
      return Promise.all(responses.map(function (r) {
        return r.json().then(function (d) {
          if (!r.ok) throw new Error((d && typeof d.detail === "string" ? d.detail : "") || T[LANG].loadError);
          return d;
        });
      }));
    }).then(function (data) {
      clients = data[0];
      cfg = data[1];
      fillForm(cfg);
      renderSummary();
      renderClients("");
      showConsole();
    }).catch(function (e) {
      if (e.message !== "auth" && e.message !== "forbidden") showLoginError(e.message);
    });
  }

  $("loginBtn").addEventListener("click", function () {
    var email = $("loginEmail").value.trim();
    var password = $("loginPassword").value;
    if (!email || !password) {
      showLoginError(T[LANG].invalidCredentials);
      return;
    }
    var lm = $("loginMsg");
    lm.className = "form-msg";
    lm.textContent = "";
    fetch(API_BASE_W + "/tenant-space/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email, password: password }),
    })
      .then(function (r) {
        return r.json().then(function (d) {
          if (!r.ok) throw new Error((d && typeof d.detail === "string" ? d.detail : "") || T[LANG].invalidCredentials);
          return d;
        });
      })
      .then(function (d) {
        localStorage.setItem(TOKEN_KEY, d.access_token);
        return loadAll();
      })
      .catch(function (e) {
        showLoginError(e.message);
      });
  });

  $("loginPassword").addEventListener("keydown", function (ev) {
    if (ev.key === "Enter") {
      ev.preventDefault();
      $("loginBtn").click();
    }
  });

  function switchTab(tab) {
    var isClients = tab === "clients";
    $("tabClients").classList.toggle("active", isClients);
    $("tabPlans").classList.toggle("active", !isClients);
    $("clientsPanel").hidden = !isClients;
    $("plansPanel").hidden = isClients;
  }
  $("tabClients").addEventListener("click", function () { switchTab("clients"); });
  $("tabPlans").addEventListener("click", function () { switchTab("plans"); });

  $("searchInput").addEventListener("input", function () {
    renderClients($("searchInput").value);
  });

  $("addComboBtn").addEventListener("click", addBlankCombo);

  $("adminForm").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var built = buildConfig();
    var m = $("adminMsg");
    if (built.error) {
      m.textContent = built.error;
      m.className = "form-msg err";
      return;
    }
    var submitBtn = $("adminForm").querySelector("button[type=submit]");
    submitBtn.disabled = true;
    fetch(API_BASE_W + "/tenant-space/admin/pricing", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + localStorage.getItem(TOKEN_KEY),
      },
      body: JSON.stringify(built.config),
    })
      .then(function (r) {
        if (r.status === 401) {
          localStorage.removeItem(TOKEN_KEY);
          showLogin();
          showLoginError(T[LANG].sessionExpired);
          throw new Error("auth");
        }
        return r.json().then(function (d) {
          if (!r.ok) throw new Error((d && typeof d.detail === "string" ? d.detail : "") || T[LANG].saveError);
          return d;
        });
      })
      .then(function (d) {
        cfg = d;
        fillForm(d);
        m.textContent = T[LANG].saved;
        m.className = "form-msg ok";
      })
      .catch(function (e) {
        if (e.message !== "auth") {
          m.textContent = e.message;
          m.className = "form-msg err";
        }
      })
      .finally(function () {
        submitBtn.disabled = false;
      });
  });

  $("logoutBtn").addEventListener("click", function () {
    localStorage.removeItem(TOKEN_KEY);
    window.location.href = "/espacio/";
  });

  if (localStorage.getItem(TOKEN_KEY)) {
    loadAll();
  }
})();
