// Menú de la central de BioFutbol: barra lateral en computador, barra inferior y
// menú deslizable en el celular. Reemplaza la .topbar de cada página.
const BIOFACTURA = "https://bi-ofactura.vercel.app/";
(function () {
  const G = [
    ["Clubes", [["index", "shield-halved", "Clubes"], ["crm-cobros", "sack-dollar", "Cobros", 0, "cobros"]]],
    ["Ventas", [["embudo", "filter-circle-dollar", "Embudo de ventas", 0, "ventas"], ["cotizacion", "file-invoice-dollar", "Cotizaciones"], ["simulador", "mobile-screen-button", "Mostrar la app"]]],
    ["Negocio", [["finanzas", "chart-line", "Finanzas", 1], ["precios", "tags", "Precios", 1], ["equipo", "user-tie", "Equipo comercial", 1], ["landing", "image", "Imágenes de la página", 1], ["auditoria", "clock-rotate-left", "Actividad", 1]]],
    ["Manuales", [["manual-club", "book-open", "Para el club"], ["manual-profesores", "book", "Para profesores"], ["manual-padres", "people-roof", "Para familias"]]]
  ];
  const aqui = (location.pathname.split("/").pop() || "index.html").replace(".html", ""), activa = { cliente: "index", socios: "index", "": "index" }[aqui] || aqui;
  const barra = document.querySelector(".topbar"), titulo = document.body.dataset.titulo || document.title.split("|")[0].trim();
  let avisos = {}; try { avisos = JSON.parse(localStorage.getItem("bf_avisos")) || {}; } catch (e) { /* sin avisos */ }
  const cnt = function (k) { return k ? '<span class="ct-num" data-aviso="' + k + '"' + (avisos[k] ? "" : " hidden") + ">" + (avisos[k] || "") + "</span>" : ""; };
  const lnk = function (x) { return "<a" + (x[3] ? " data-propietario" : "") + ' href="' + x[0] + '.html"' + (x[0] === activa ? ' class="on" aria-current="page"' : "") + (/^manual/.test(x[0]) ? ' target="_blank" rel="noopener"' : "") + '><i class="fa-solid fa-' + x[1] + '"></i><span>' + x[2] + "</span>" + cnt(x[4]) + "</a>"; };
  const lado = document.createElement("aside"); lado.className = "ct-lado"; lado.id = "ctLado";
  lado.innerHTML = '<a class="ct-marca" href="index.html"><img src="icon-192.png" alt="" width="40" height="40"><span>BioFutbol<small>Central</small></span></a><nav aria-label="Menú">' +
    G.map(function (g) { return "<div" + (g[1].every(function (x) { return x[3]; }) ? " data-propietario" : "") + "><h4>" + g[0] + "</h4>" + g[1].map(lnk).join("") + "</div>"; }).join("") +
    '</nav><div class="ct-pie"><span id="userLabel"></span><button type="button" onclick="cerrarSesion()"><i class="fa-solid fa-right-from-bracket"></i> Cerrar sesión</button></div>';
  // Entró desde BIOfactura: un camino de vuelta siempre a la vista.
  let deBio = false; try { deBio = localStorage.getItem("bf_biofactura") === "1"; } catch (e) { /* navegación privada */ }
  if (deBio) lado.querySelector("nav").insertAdjacentHTML("beforebegin", '<a class="ct-volver" href="' + BIOFACTURA + '"><i class="fa-solid fa-arrow-left"></i> Volver a BIO Colombia Plus</a>');
  const velo = document.createElement("div"); velo.className = "ct-velo";
  const abajo = document.createElement("nav"); abajo.className = "ct-abajo"; abajo.setAttribute("aria-label", "Accesos");
  abajo.innerHTML = [["index", "shield-halved", "Clubes"], ["embudo", "filter-circle-dollar", "Ventas", 0, "ventas"], ["crm-cobros", "sack-dollar", "Cobros", 0, "cobros"], ["cotizacion", "file-invoice-dollar", "Cotizar"]].map(lnk).join("") +
    '<button type="button" data-menu aria-controls="ctLado" aria-expanded="false"><i class="fa-solid fa-bars"></i><span>Menú</span></button>';
  const cab = document.createElement("header"); cab.className = "ct-cab"; cab.innerHTML = "<h1></h1><div id=\"ctAcciones\"></div>"; cab.firstChild.textContent = titulo;
  document.body.classList.add("central");
  // Las páginas que ya traen su título lo usan de encabezado.
  const propio = document.querySelector(".container>.section-head");
  if (propio) { propio.classList.add("ct-tit"); if (barra) barra.remove(); } else if (barra) barra.replaceWith(cab);
  document.body.prepend(lado, velo); document.body.append(abajo);
  function menu(si) { document.body.classList.toggle("ct-abre", si); abajo.querySelector("[data-menu]").setAttribute("aria-expanded", si); if (si) lado.querySelector("nav a").focus({ preventScroll: true }); }
  abajo.querySelector("[data-menu]").addEventListener("click", function () { menu(!document.body.classList.contains("ct-abre")); });
  velo.addEventListener("click", function () { menu(false); });
  addEventListener("keydown", function (e) { if (e.key === "Escape") menu(false); });
  addEventListener("pageshow", function () { menu(false); });
  window.ponerAviso = function (k, n) {
    avisos[k] = n; try { localStorage.setItem("bf_avisos", JSON.stringify(avisos)); } catch (e) { /* navegación privada */ }
    document.querySelectorAll('[data-aviso="' + k + '"]').forEach(function (s) { s.textContent = n; s.hidden = !n; });
  };
})();

function escH(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]; }); }
function iniciales(n) { return String(n || "?").trim().split(/\s+/).filter(function (x) { return /^[a-záéíóúñ0-9]/i.test(x); }).slice(0, 2).map(function (x) { return x[0].toUpperCase(); }).join("") || "?"; }

// Aviso corto abajo, con un botón opcional.
function avisar(texto, boton, hacer, malo) {
  const v = document.querySelector(".ct-aviso"); if (v) v.remove();
  const d = document.createElement("div"); d.className = "ct-aviso" + (malo ? " malo" : ""); d.setAttribute("role", "status"); d.textContent = texto;
  if (boton) { const b = document.createElement("button"); b.type = "button"; b.textContent = boton; b.onclick = function () { d.remove(); hacer(); }; d.append(b); }
  (document.querySelector("dialog[open]") || document.body).append(d); setTimeout(function () { d.remove(); }, boton ? 12000 : 5000);
}

// Hoja: abre un <dialog> con título y contenido. Devuelve el elemento.
function hoja(titulo, html, clase) {
  const d = document.createElement("dialog"); d.className = "ct-hoja " + (clase || "");
  d.innerHTML = '<div class="ct-hoja-cab"><h2></h2><button type="button" class="ct-x" aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button></div><div class="ct-hoja-cuerpo">' + html + "</div>";
  d.querySelector("h2").textContent = titulo; d.querySelector(".ct-x").onclick = function () { d.close(); };
  d.addEventListener("click", function (e) { if (e.target === d) d.close(); }); d.addEventListener("close", function () { d.remove(); });
  document.body.append(d); d.showModal(); return d;
}

// Pregunta por qué dejó de pagar y lo pasa al embudo.
function hojaPasarAlEmbudo(c) {
  const MOT = ["Pagó y no volvió a pagar", "Dijo que no quiere seguir", "No responde los cobros", "El club cerró o está en receso"];
  const d = hoja("Pasar al embudo", '<p class="ct-txt"><b>' + escH(c.clubNombre) + '</b> sale de los clientes que pagan y entra al embudo para recuperarlo por WhatsApp. No se borra nada, y cuando confirmes un pago vuelve solo.</p>' +
    '<fieldset class="ct-op"><legend>¿Qué pasó?</legend>' + MOT.map(function (m, i) { return '<label><input type="radio" name="mot" value="' + m + '"' + (i ? "" : " checked") + "> " + m + "</label>"; }).join("") + "</fieldset>" +
    (c.accesoSuspendido ? '<p class="ct-txt">Su acceso ya está suspendido.</p>' : '<label class="ct-si"><input type="checkbox" id="peSus"> <span>Suspender también su acceso<small>Nadie del club podrá entrar a la app hasta que pague.</small></span></label>') +
    '<div class="ct-bot"><button type="button" class="btn btn-ghost" data-no>Cancelar</button><button type="button" class="btn btn-primary" data-si>Pasar al embudo</button></div>');
  d.querySelector("[data-no]").onclick = function () { d.close(); };
  d.querySelector("[data-si]").onclick = function () {
    const b = this, s = d.querySelector("#peSus"); b.disabled = true;
    pasarAlEmbudo(c, d.querySelector("[name=mot]:checked").value, !!(s && s.checked), quienSoy()).then(function () {
      d.close(); avisar((c.clubNombre || "El club") + " ya está en el embudo.", "Ver", function () { location.href = "embudo.html?ver=cli_" + c.id; });
    }).catch(function (e) { b.disabled = false; avisar("No se pudo pasar: " + e.message, 0, 0, true); });
  };
}
// El propietario elige quién atiende el club. Con eso BIOfactura sabe a quién le cuenta la comisión.
function hojaQuienAtiende(c) {
  db.collection("admins").where("rol", "==", "comercial").get().then(function (s) {
    const g = s.docs.map(function (d) { return Object.assign({ id: d.id }, d.data()); }).filter(function (x) { return x.activo !== false || x.id === c.comercial; });
    if (!g.length) return avisar("Todavía no hay nadie en el equipo comercial.", "Crear", function () { location.href = "equipo.html"; });
    const op = function (id, t) { return '<label><input type="radio" name="qa" value="' + escH(id) + '"' + ((c.comercial || "") === id ? " checked" : "") + "> " + escH(t) + "</label>"; };
    const d = hoja("Quién atiende este club", '<p class="ct-txt">Los pagos de <b>' + escH(c.clubNombre) + '</b> desde hoy aparecen en BIO Colombia Plus a nombre de esa persona, para su comisión. Solo esa persona y tú ven el club.</p><fieldset class="ct-op"><legend>¿Quién lo atiende?</legend>' + op("", "Nadie del equipo, lo atiendo yo") + g.map(function (x) { return op(x.id, x.nombre || x.correo); }).join("") + '</fieldset><label class="ct-si"><input type="checkbox" id="qaV"' + (c.vendidoPor ? " checked" : "") + '> <span>También consiguió este cliente<small>El primer pago del club le cuenta como venta nueva.</small></span></label><div class="ct-bot"><button type="button" class="btn btn-ghost" data-no>Cancelar</button><button type="button" class="btn btn-primary" data-si>Guardar</button></div>');
    d.querySelector("[data-no]").onclick = function () { d.close(); };
    d.querySelector("[data-si]").onclick = function () {
      const id = d.querySelector("[name=qa]:checked").value, x = g.find(function (y) { return y.id === id; }), no = firebase.firestore.FieldValue.delete();
      const cambios = { comercial: x ? id : no, comercialNombre: x ? x.nombre || "" : no, vendidoPor: x && d.querySelector("#qaV").checked ? id : no };
      if (!x) cambios.comercialDesde = no; else if (c.comercial !== id) cambios.comercialDesde = firebase.firestore.Timestamp.now();
      const cr = db.collection("prospectos").doc("cli_" + c.id); if (x) cambios.porVender = false;
      cr.get().catch(function () { return { exists: false }; }).then(function (y) {
        const l = db.batch(); l.update(db.collection("clientes").doc(c.id), cambios);
        if (y.exists) l.update(cr, { comercial: x ? id : null, venta: false });
        return l.commit();
      }).then(function () { registrarAuditoria("Club asignado a " + (x ? x.nombre : "nadie"), c.id, c.clubNombre); d.close(); avisar("Guardado."); }).catch(function (e) { avisar("No se pudo guardar: " + e.message, 0, 0, true); });
    };
  }).catch(function (e) { avisar("No se pudo cargar el equipo: " + e.message, 0, 0, true); });
}
function quienSoy() { return (window.ADMIN && window.ADMIN.nombre) || (auth.currentUser && nombreAdmin(auth.currentUser.email)) || "BioFutbol"; }
