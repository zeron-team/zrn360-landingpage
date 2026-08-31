/* Backoffice de Partners — zrn360.io (admin standalone) */
(function () {
  "use strict";

  var token = localStorage.getItem("zrn_partner_admin_token");
  var view = document.getElementById("view");
  var loginWrap = document.getElementById("loginWrap");
  var appWrap = document.getElementById("appWrap");

  function api(path, opts) {
    opts = opts || {};
    opts.headers = Object.assign({}, opts.headers || {});
    if (token) opts.headers["Authorization"] = "Bearer " + token;
    return fetch(API_BASE + path, opts).then(function (r) {
      if (r.status === 401) {
        localStorage.removeItem("zrn_partner_admin_token");
        showLogin();
        throw new Error("unauthorized");
      }
      return r.json().then(function (d) {
        if (!r.ok) {
          var e = new Error(d && typeof d.detail === "string" ? d.detail : "Error");
          e.status = r.status;
          throw e;
        }
        return d;
      });
    });
  }

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function fmtDate(v) { return v ? new Date(v).toLocaleString("es-AR") : "—"; }

  function showLogin() {
    token = null;
    loginWrap.style.display = "block";
    appWrap.style.display = "none";
  }
  function showApp() {
    loginWrap.style.display = "none";
    appWrap.style.display = "block";
  }

  /* ── Login ── */
  var loginForm = document.getElementById("loginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var msg = document.getElementById("loginMsg");
      msg.className = "form-msg";
      fetch(API_BASE + "/partner-admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginForm.email.value.trim(), password: loginForm.password.value })
      })
        .then(function (r) { return r.json().then(function (d) { if (!r.ok) throw new Error(d.detail || "Credenciales inválidas"); return d; }); })
        .then(function (d) {
          token = d.access_token;
          localStorage.setItem("zrn_partner_admin_token", token);
          showApp();
          loadAccounts();
          loadDocs();
          loadPricing();
        })
        .catch(function (e) { msg.className = "form-msg err"; msg.textContent = e.message; });
    });
  }

  /* ── Accounts ── */
  function loadAccounts(search) {
    var q = search ? "?search=" + encodeURIComponent(search) : "";
    api("/partner-admin/accounts" + q)
      .then(function (list) {
        var tbody = document.querySelector("#accountsTable tbody");
        tbody.innerHTML = "";
        if (!list.length) {
          tbody.innerHTML = '<tr><td colspan="5" class="p-4 text-gray-400 text-sm">Sin partners registrados.</td></tr>';
          return;
        }
        list.forEach(function (p) {
          var tr = document.createElement("tr");
          tr.className = "border-t border-gray-100";
          tr.innerHTML =
            '<td class="px-4 py-3"><div class="font-semibold text-gray-900 text-sm">' + esc(p.nombre + " " + p.apellido) + '</div><div class="text-xs text-gray-500">' + esc(p.email) + "</div></td>" +
            '<td class="px-4 py-3 text-sm text-gray-700">' + esc(p.empresa) + "</td>" +
            '<td class="px-4 py-3 text-xs text-gray-500 font-mono">' + esc(p.cuit) + "</td>" +
            '<td class="px-4 py-3">' + (p.is_active
              ? '<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">Activo</span>'
              : '<span class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-gray-100 text-gray-500">Inactivo</span>') + "</td>" +
            '<td class="px-4 py-3"><div class="flex gap-2 justify-end">' +
            '<button data-act="toggle" data-id="' + p.id + '" class="px-2.5 py-1 rounded-lg text-[11px] font-bold border ' + (p.is_active ? "border-gray-200 text-gray-600 hover:bg-gray-50" : "border-emerald-200 text-emerald-700 hover:bg-emerald-50") + '">' + (p.is_active ? "Desactivar" : "Activar") + "</button>" +
            '<button data-act="reset" data-id="' + p.id + '" class="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-blue-200 text-blue-700 hover:bg-blue-50">Nueva contraseña</button>' +
            '<button data-act="dls" data-id="' + p.id + '" class="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-indigo-200 text-indigo-700 hover:bg-indigo-50">Descargas</button>' +
            "</div></td>";
          tbody.appendChild(tr);
        });
        tbody.querySelectorAll("button[data-act]").forEach(function (b) {
          b.addEventListener("click", function () {
            var id = Number(b.dataset.id);
            var act = b.dataset.act;
            if (act === "toggle") {
              var row = list.find(function (x) { return x.id === id; });
              api("/partner-admin/accounts/" + id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !row.is_active }) })
                .then(loadAccounts).catch(function (e) { alert(e.message); });
            } else if (act === "reset") {
              api("/partner-admin/accounts/" + id + "/reset-password", { method: "POST" })
                .then(function (d) { alert("Nueva contraseña (también enviada por email):\n\n" + d.password); })
                .catch(function (e) { alert(e.message); });
            } else if (act === "dls") {
              api("/partner-admin/accounts/" + id + "/downloads")
                .then(function (rows) {
                  alert(rows.length ? rows.map(function (r) { return r.name + ": " + r.downloads + " descargas (última: " + fmtDate(r.last_downloaded_at) + ")"; }).join("\n") : "Sin descargas registradas.");
                })
                .catch(function (e) { alert(e.message); });
            }
          });
        });
      })
      .catch(function (e) { if (e.message !== "unauthorized") alert(e.message); });
  }

  document.getElementById("searchBtn") && document.getElementById("searchBtn").addEventListener("click", function () {
    loadAccounts(document.getElementById("searchInput").value);
  });

  /* ── Documents ── */
  function loadDocs() {
    api("/partner-admin/documents")
      .then(function (list) {
        var wrap = document.getElementById("docsList");
        wrap.innerHTML = "";
        if (!list.length) {
          wrap.innerHTML = '<p class="text-gray-400 text-sm">Sin documentos.</p>';
          return;
        }
        list.forEach(function (d) {
          var row = document.createElement("div");
          row.className = "doc-row";
          row.innerHTML =
            '<div class="min-w-0">' +
            '<div class="doc-name">' + esc(d.name) + (d.is_active ? "" : ' <span class="text-[10px] text-gray-400">(oculto)</span>') + "</div>" +
            '<div class="doc-meta">' + esc(d.description || "") + " · " + Math.round(d.file_size / 1024) + " KB · #" + d.sort_order + "</div>" +
            "</div>" +
            '<div class="flex gap-1.5 shrink-0">' +
            '<button data-act="toggle" data-id="' + d.id + '" class="px-2.5 py-1 rounded-lg text-[11px] font-bold border ' + (d.is_active ? "border-amber-200 text-amber-700 hover:bg-amber-50" : "border-emerald-200 text-emerald-700 hover:bg-emerald-50") + '">' + (d.is_active ? "Ocultar" : "Publicar") + "</button>" +
            '<button data-act="edit" data-id="' + d.id + '" class="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-gray-200 text-gray-600 hover:bg-gray-50">Editar</button>' +
            '<button data-act="del" data-id="' + d.id + '" class="px-2.5 py-1 rounded-lg text-[11px] font-bold border border-rose-200 text-rose-700 hover:bg-rose-50">Eliminar</button>' +
            "</div>";
          wrap.appendChild(row);
          row.querySelectorAll("button[data-act]").forEach(function (b) {
            b.addEventListener("click", function () {
              var id = Number(b.dataset.id);
              var act = b.dataset.act;
              if (act === "toggle") {
                var doc = list.find(function (x) { return x.id === id; });
                api("/partner-admin/documents/" + id, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ is_active: !doc.is_active }) }).then(loadDocs);
              } else if (act === "edit") {
                var dd = list.find(function (x) { return x.id === id; });
                var name = prompt("Nombre del documento:", dd.name);
                if (name === null) return;
                var desc = prompt("Descripción:", dd.description || "");
                if (desc === null) return;
                var so = prompt("Orden:", dd.sort_order);
                if (so === null) return;
                api("/partner-admin/documents/" + id, {
                  method: "PUT",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ name: name.trim(), description: desc.trim(), sort_order: parseInt(so, 10) || 0 })
                }).then(loadDocs);
              } else if (act === "del") {
                if (!confirm("¿Eliminar el documento '" + d.name + "'?")) return;
                api("/partner-admin/documents/" + id, { method: "DELETE" }).then(loadDocs);
              }
            });
          });
        });
      })
      .catch(function (e) { if (e.message !== "unauthorized") alert(e.message); });
  }

  var uploadForm = document.getElementById("uploadForm");
  if (uploadForm) {
    uploadForm.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var fd = new FormData();
      var file = document.getElementById("docFile").files[0];
      if (!file) { alert("Seleccioná un archivo PDF"); return; }
      fd.append("file", file);
      fd.append("name", document.getElementById("docName").value.trim());
      fd.append("description", document.getElementById("docDesc").value.trim());
      fd.append("sort_order", document.getElementById("docOrder").value || "0");
      api("/partner-admin/documents", { method: "POST", body: fd })
        .then(function () {
          uploadForm.reset();
          loadDocs();
        })
        .catch(function (e) { if (e.message !== "unauthorized") alert(e.message); });
    });
  }

  /* ── Pricing config ── */
  function loadPricing() {
    api("/partner-admin/pricing-config")
      .then(function (cfg) {
        var ta = document.getElementById("pricingJson");
        ta.value = JSON.stringify(cfg || {}, null, 2);
      })
      .catch(function () {});
  }
  var savePricing = document.getElementById("savePricing");
  if (savePricing) {
    savePricing.addEventListener("click", function () {
      var ta = document.getElementById("pricingJson");
      var payload;
      try { payload = JSON.parse(ta.value); } catch (e) { alert("JSON inválido"); return; }
      api("/partner-admin/pricing-config", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) })
        .then(function () { alert("Configuración guardada"); })
        .catch(function (e) { if (e.message !== "unauthorized") alert(e.message); });
    });
  }

  var logout = document.getElementById("logoutBtn");
  if (logout) {
    logout.addEventListener("click", function () {
      localStorage.removeItem("zrn_partner_admin_token");
      showLogin();
    });
  }

  if (token) {
    showApp();
    loadAccounts();
    loadDocs();
    loadPricing();
  } else {
    showLogin();
  }
})();
