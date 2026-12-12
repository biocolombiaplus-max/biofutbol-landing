// ── Mini WhatsApp animado en la tarjeta "Cobros automáticos" de Inicio ──
// Reproduce en loop una conversación corta de Bioagente cobrando y
// confirmando un pago, para que el módulo que más engancha se sienta vivo
// y real desde el primer vistazo — no solo números en una tarjeta.
(function () {
  var chatEl = document.getElementById("chWaChat");
  var statusEl = document.getElementById("chWaStatus");
  if (!chatEl) return;

  var guion = [
    { from: "bot", text: "Hola María 👋 La mensualidad de Juan vence mañana." },
    { from: "user", text: "Ya pagué, aquí el comprobante 📎" },
    { from: "bot", text: "¡Gracias! Pago registrado ✅", card: { t: "Mensualidad · Enero", l: ["Juan Pérez", "Pagado ✅"] } }
  ];

  function hora() { return new Date().toLocaleTimeString("es-CO", { hour: "numeric", minute: "2-digit" }); }

  function burbuja(m) {
    var el = document.createElement("div");
    el.className = "ch-wa-msg " + (m.from === "user" ? "out" : "in");
    var html = m.text;
    if (m.card) {
      html += '<div class="ch-wa-card"><div class="ch-wa-card-h">' + m.card.t + '</div><div class="ch-wa-card-b">' +
        m.card.l.map(function (l) { return "<div>" + l + "</div>"; }).join("") + "</div></div>";
    }
    html += '<span class="meta">' + hora() + "</span>";
    el.innerHTML = html;
    chatEl.appendChild(el);
    chatEl.scrollTop = chatEl.scrollHeight;
  }

  function escribiendo(on) {
    var old = chatEl.querySelector(".ch-wa-typing");
    if (old) old.remove();
    if (statusEl) statusEl.textContent = on ? "escribiendo…" : "en línea";
    if (on) {
      var t = document.createElement("div");
      t.className = "ch-wa-typing";
      t.innerHTML = "<i></i><i></i><i></i>";
      chatEl.appendChild(t);
      chatEl.scrollTop = chatEl.scrollHeight;
    }
  }

  function esperar(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  var ejecucionActual = 0;
  function reproducir() {
    var miEjecucion = ++ejecucionActual;
    chatEl.innerHTML = "";
    (async function () {
      await esperar(400);
      for (var i = 0; i < guion.length; i++) {
        if (miEjecucion !== ejecucionActual) return;
        var m = guion[i];
        if (m.from === "user") {
          await esperar(700);
        } else {
          escribiendo(true);
          await esperar(1000);
          if (miEjecucion !== ejecucionActual) return;
          escribiendo(false);
        }
        if (miEjecucion !== ejecucionActual) return;
        burbuja(m);
        await esperar(500);
      }
      await esperar(3200);
      if (miEjecucion === ejecucionActual) reproducir();
    })();
  }
  reproducir();
})();
