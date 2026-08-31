/* ZRN360° Landing — shared behaviour */
(function () {
  "use strict";

  /* ── Mobile menu ── */
  var menuBtn = document.getElementById("menuBtn");
  var nav = document.getElementById("nav");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () {
      nav.classList.toggle("open");
    });
  }

  /* Módulos: en mobile el mega-dropdown no aplica → ir a la sección */
  var ddBtn = document.querySelector(".nav .has-dd > button");
  if (ddBtn) {
    ddBtn.addEventListener("click", function () {
      if (window.innerWidth < 641) {
        var en = (document.documentElement.lang || "es").toLowerCase().indexOf("en") === 0;
        window.location.href = en ? "/en/#modulos" : "/#modulos";
      }
    });
  }

  /* ── Reveal on scroll ── */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("visible");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.12 });
    document.querySelectorAll(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll(".reveal").forEach(function (el) { el.classList.add("visible"); });
  }

  /* ── Radar 360°: ticks + dots de módulos + pills ── */
  var radar = document.getElementById("radar");
  if (radar) {
    var NS = "http://www.w3.org/2000/svg";
    var modEls = Array.prototype.slice.call(radar.querySelectorAll("[data-module]"));
    var mods = modEls.map(function (t) { return t.getAttribute("data-module"); });

    function el(name, attrs, text) {
      var n = document.createElementNS(NS, name);
      for (var k in attrs) n.setAttribute(k, attrs[k]);
      if (text != null) n.textContent = text;
      return n;
    }
    function pt(angleDeg, radius) {
      var rad = (angleDeg * Math.PI) / 180;
      return {
        x: 100 + radius * Math.cos(rad),
        y: 100 + radius * Math.sin(rad)
      };
    }

    /* ticks (60 marcas tipo radar) */
    var ticks = el("g", {});
    for (var k = 0; k < 60; k++) {
      var a = k * 6;
      var main = k % 5 === 0;
      var p1 = pt(a, 91);
      var p2 = pt(a, main ? 97 : 94.5);
      ticks.appendChild(el("line", {
        x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y,
        stroke: "rgba(255,255,255," + (main ? ".30" : ".10") + ")",
        "stroke-width": main ? 0.7 : 0.35
      }));
    }
    radar.insertBefore(ticks, radar.querySelector("g.modules"));

    /* dots + pills de módulos (nombres completos, visibles solo bajo el barrido) */
    var modGroup = radar.querySelector("g.modules");
    var labelData = [];
    if (modGroup) {
      modEls.forEach(function (t) { t.remove(); });
      mods.forEach(function (name, i) {
        var angle = (360 / mods.length) * i - 90;
        var dot = pt(angle, 83);
        var lbl = pt(angle, 45);

        modGroup.appendChild(el("circle", {
          cx: dot.x, cy: dot.y, r: 2.1,
          fill: "#0B1120",
          stroke: "url(#radarGrad)",
          "stroke-width": 1.4
        }));
        var w = name.length * 4.6 + 12;
        var g = el("g", { "class": "lbl", opacity: "0" });
        g.appendChild(el("rect", {
          x: lbl.x - w / 2, y: lbl.y - 7.5, width: w, height: 15, rx: 7.5,
          fill: "rgba(11,17,32,.86)",
          stroke: "rgba(34,211,238,.28)",
          "stroke-width": 0.6
        }));
        g.appendChild(el("text", {
          x: lbl.x, y: lbl.y + 0.5,
          "text-anchor": "middle",
          "dominant-baseline": "middle",
          "font-family": "IBM Plex Mono, monospace",
          "font-size": 7.2,
          fill: "#DCE6F5",
          "letter-spacing": "0.03em"
        }, name));
        modGroup.appendChild(g);
        labelData.push({ angle: (angle + 360) % 360, group: g });
      });
    }

    /* Aguja tipo reloj: un solo nombre visible, el de la posición que apunta */
    var needle = radar.querySelector("g.needle");
    var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (needle && labelData.length) {
      if (reduced) {
        labelData.forEach(function (L) { L.group.setAttribute("opacity", "1"); });
      } else {
        var t0 = performance.now();
        var DURATION = 24000; /* ms por vuelta (2s por módulo) */
        function frame(now) {
          var theta = ((now - t0) / DURATION * 360) % 360;
          needle.setAttribute("transform", "rotate(" + theta.toFixed(2) + " 100 100)");
          var idx = Math.round(theta / (360 / labelData.length)) % labelData.length;
          labelData.forEach(function (L, i) {
            L.group.setAttribute("opacity", i === idx ? "1" : "0");
          });
          requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
      }
    }
  }

  /* ── Partner registration form (works on /partners/ pages) ── */
  var pf = document.getElementById("partnerForm");
  if (pf) {
    pf.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var msg = document.getElementById("partnerMsg");
      var btn = pf.querySelector("button[type=submit]");
      var payload = {
        nombre: pf.nombre.value.trim(),
        apellido: pf.apellido.value.trim(),
        empresa: pf.empresa.value.trim(),
        cuit: pf.cuit.value.trim(),
        telefono: pf.telefono.value.trim(),
        email: pf.email.value.trim(),
        provincia: pf.provincia.value.trim(),
        pais: pf.pais.value.trim()
      };
      btn.disabled = true;
      btn.textContent = "Enviando…";
      fetch(API_BASE + "/public/partner-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(function (r) {
          return r.json().then(function (d) {
            if (!r.ok) { throw new Error(apiErrorText(d)); }
            return d;
          });
        })
        .then(function (d) {
          msg.className = "form-msg ok";
          msg.innerHTML =
            "<strong>" + (msg.dataset.ok || "¡Solicitud recibida!") + "</strong><br>" +
            (msg.dataset.save || "Guardá tus datos de acceso:") +
            "<br><span style='font-family:var(--font-mono)'>" + escapeHtml(d.email) + "</span>" +
            "<br><span style='font-family:var(--font-mono)'>" + escapeHtml(d.password) + "</span>";
          pf.reset();
        })
        .catch(function (e) {
          msg.className = "form-msg err";
          msg.textContent = e.message || "Error al enviar la solicitud";
        })
        .finally(function () {
          btn.disabled = false;
          btn.textContent = btn.dataset.label || "Enviar solicitud";
        });
    });
    var submitBtn = pf.querySelector("button[type=submit]");
    if (submitBtn) { submitBtn.dataset.label = submitBtn.textContent; }
  }

  function apiErrorText(d) {
    if (!d) return "Error al enviar la solicitud";
    if (typeof d.detail === "string") return d.detail;
    if (Array.isArray(d.detail) && d.detail.length) {
      var labels = { nombre: "Nombre", apellido: "Apellido", empresa: "Empresa", cuit: "CUIT",
                     telefono: "Teléfono", email: "Email", provincia: "Provincia", pais: "País" };
      return d.detail.map(function (e) {
        var field = (e.loc && e.loc.length > 1) ? (labels[e.loc[e.loc.length - 1]] || e.loc[e.loc.length - 1]) : "";
        var m;
        if (e.type === "string_too_short") {
          m = "mínimo " + (e.ctx && e.ctx.min_length ? e.ctx.min_length : "") + " caracteres";
        } else if (e.type === "value_error" && field === "Email") {
          m = "no es un email válido";
        } else if (e.type === "value_error") {
          m = String(e.msg || "").replace(/^Value error,?\s*/i, "");
        } else {
          m = String(e.msg || "inválido");
        }
        return field ? field + ": " + m : m;
      }).join(" · ");
    }
    return "Error al enviar la solicitud";
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
})();
