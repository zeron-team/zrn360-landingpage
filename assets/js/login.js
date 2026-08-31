/* Portal del Partner — login */
(function () {
  "use strict";
  var form = document.getElementById("loginForm");
  if (!form) return;
  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var msg = document.getElementById("loginMsg");
    var btn = form.querySelector("button[type=submit]");
    msg.className = "form-msg";
    btn.disabled = true;
    btn.textContent = "Ingresando…";
    fetch(API_BASE + "/partner/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: form.email.value.trim(), password: form.password.value })
    })
      .then(function (r) {
        return r.json().then(function (d) {
          if (!r.ok) { throw new Error(d.detail && typeof d.detail === "string" ? d.detail : "Credenciales inválidas"); }
          return d;
        });
      })
      .then(function (d) {
        localStorage.setItem("zrn_partner_token", d.access_token);
        localStorage.setItem("zrn_partner_name", d.partner.nombre + " " + d.partner.apellido);
        window.location.href = "/partner/portal";
      })
      .catch(function (e) {
        msg.className = "form-msg err";
        msg.textContent = e.message || "Error al ingresar";
      })
      .finally(function () {
        btn.disabled = false;
        btn.textContent = "Ingresar";
      });
  });
})();
