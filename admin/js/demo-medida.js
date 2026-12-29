/* ── FUNCIONES A LA MEDIDA (solo demo) ──
   Lo que se activa a pedido en cada club: firmas y documentos, nómina,
   presupuesto, informe mensual, inscripción con firma, alineación y perfiles.
   Todos los nombres y montos son inventados y viven solo en esta pestaña:
   al recargar la página todo vuelve a empezar. */
(function () {
  "use strict";
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const club = DEMO_CLUB;
  const WA = "573505457420";
  const factor = club.moneda === "COP" ? 1 : (TASA_USD_APROX[club.moneda] || 0) / TASA_USD_APROX.COP || 1;
  const K = function (cop) { const v = cop * factor; return factor === 1 ? Math.round(v / 1000) * 1000 : Math.round(v / 5) * 5; };
  const plata = function (v) { return formatMoneda(v, club.moneda); };
  const hoy = new Date();
  const iso = function (d) { const x = new Date(hoy); x.setDate(x.getDate() + (d || 0)); return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
  const fechaLarga = function (f) { return new Date(f + "T12:00:00").toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" }); };
  const fechaCorta = function (f) { return new Date(f + "T12:00:00").toLocaleDateString("es", { day: "numeric", month: "short" }).replace(".", ""); };
  const MES = hoy.toLocaleDateString("es", { month: "long" });
  const pri = function (n) { return n.split(" ")[0]; };
  const ini = function (n) { const p = n.split(" "); return (p[0][0] + (p[p.length > 2 ? p.length - 2 : 1] || " ")[0]).trim(); };
  const socios = Object.entries(DEMO_STORE["clientes/" + club.id + "/socios"] || {}).map(function (e) { return Object.assign({ id: e[0] }, e[1]); });
  const socio = function (id) { return socios.find(function (s) { return s.id === id; }); };
  const acudiente = function (s) { return s.acudiente || "Familia " + s.nombre.split(" ").slice(-2, -1)[0]; };
  const coleccion = function (c) { return db.collection("clientes").doc(club.id).collection(c); };
  const abrirWa = function (txt, num) { window.open("https://wa.me/" + (num || "") + "?text=" + encodeURIComponent(txt), "_blank"); };
  const ico = function (n) { return '<i class="fa-solid fa-' + n + '" aria-hidden="true"></i>'; };
  const wa = '<i class="fa-brands fa-whatsapp" aria-hidden="true"></i>';
  const cabeza = function (t, p) { return '<header class="md-cab"><h2>' + t + '</h2><p>' + p + '</p></header>'; }, pedido = " La activamos cuando tu club la pida.";
  const av = function (n) { return '<span class="md-av">' + esc(ini(n)) + '</span>'; };
  const opciones = function (sel) { return socios.map(function (s) { return '<option value="' + s.id + '"' + (s.id === sel ? " selected" : "") + '>' + esc(s.nombre) + ' (' + esc(s.categoria) + ')</option>'; }).join(""); };

  /* Un clic en cualquier [data-md] llama a la acción con ese nombre */
  const A = {};
  document.addEventListener("click", function (e) {
    const b = e.target.closest("[data-md]"); if (!b) return;
    const p = b.dataset.md.split(":"); if (A[p[0]]) A[p[0]](p[1], p[2], b);
  });

  /* ── Ventana ── */
  let foco = null;
  function abrir(titulo, html, ancha) {
    cerrar(); foco = document.activeElement;
    const o = document.createElement("div"); o.className = "md-modal"; o.id = "mdModal";
    o.innerHTML = '<div class="md-hoja' + (ancha ? " ancha" : "") + '" role="dialog" aria-modal="true" aria-label="' + esc(titulo) + '"><div class="md-hoja-cab"><h3>' + esc(titulo) + '</h3><button type="button" class="md-x" data-md="cerrar" aria-label="Cerrar">' + ico("xmark") + '</button></div><div class="md-hoja-cuerpo">' + html + "</div></div>";
    o.addEventListener("pointerdown", function (e) { if (e.target === o) cerrar(); });
    document.body.appendChild(o); document.body.style.overflow = "hidden"; $(".md-x", o).focus();
  }
  function cerrar() { const o = $("#mdModal"); if (!o) return; o.remove(); document.body.style.overflow = ""; if (foco && foco.isConnected) foco.focus(); }
  A.cerrar = cerrar;
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrar(); });

  /* ── Firma: con el dedo o con una foto ── */
  function trazo(semilla) {
    const c = document.createElement("canvas"); c.width = 420; c.height = 130; const x = c.getContext("2d");
    x.strokeStyle = "#0A2114"; x.lineWidth = 3.4; x.lineCap = x.lineJoin = "round"; x.beginPath();
    for (let i = 0; i <= 120; i++) { const t = i / 120, X = 40 + t * 330, Y = 66 + Math.sin(t * semilla * 7) * 38 * (1 - t * .7) + Math.cos(i / 6) * 8; if (i) x.lineTo(X, Y); else x.moveTo(X, Y); }
    x.stroke(); return c.toDataURL();
  }
  function limpiarFoto(file) {
    return new Promise(function (ok, mal) {
      const img = new Image(); img.onerror = function () { URL.revokeObjectURL(img.src); mal(); };
      img.onload = function () {
        const r = Math.min(1, 900 / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * r)), h = Math.max(1, Math.round(img.height * r));
        const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); x.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(img.src);
        const d = x.getImageData(0, 0, w, h), p = d.data; let s = 0; const g = new Float32Array(w * h);
        for (let i = 0; i < g.length; i++) { g[i] = p[i * 4 + 3] < 40 ? 255 : p[i * 4] * .3 + p[i * 4 + 1] * .59 + p[i * 4 + 2] * .11; s += g[i]; }
        const corte = s / g.length * .68; let a = w, b = h, e = 0, f = 0;
        for (let i = 0; i < g.length; i++) { const t = g[i] < corte; p[i * 4] = 10; p[i * 4 + 1] = 33; p[i * 4 + 2] = 20; p[i * 4 + 3] = t ? 255 : 0; if (t) { const X = i % w, Y = (i / w) | 0; a = Math.min(a, X); b = Math.min(b, Y); e = Math.max(e, X); f = Math.max(f, Y); } }
        if (e - a < 8) return mal(); x.putImageData(d, 0, 0);
        const o = document.createElement("canvas"); o.width = e - a + 1; o.height = f - b + 1; o.getContext("2d").drawImage(c, -a, -b); ok(o.toDataURL());
      };
      img.src = URL.createObjectURL(file);
    });
  }
  const padHtml = '<div class="md-pad"><canvas></canvas><span>Firma aquí con el dedo o el mouse</span></div><div class="md-fila"><button type="button" class="btn btn-ghost btn-sm" data-pad="borrar">Borrar</button><label class="btn btn-ghost btn-sm">' + ico("camera") + ' Subir foto de la firma<input type="file" accept="image/*" hidden></label></div>';
  function pad(raiz) {
    const box = $(".md-pad", raiz), cv = $("canvas", box), x = cv.getContext("2d"), d = window.devicePixelRatio || 1, r = cv.getBoundingClientRect(); let hay = false, u = null;
    cv.width = r.width * d; cv.height = r.height * d; x.scale(d, d); x.lineWidth = 3; x.lineCap = x.lineJoin = "round"; x.strokeStyle = "#0A2114";
    const pt = function (e) { const q = cv.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; }, marca = function (v) { hay = v; box.classList.toggle("lleno", v); box.classList.remove("falta"); };
    cv.onpointerdown = function (e) { u = pt(e); cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = function (e) { if (!u) return; const p = pt(e); x.beginPath(); x.moveTo(u[0], u[1]); x.lineTo(p[0], p[1]); x.stroke(); u = p; marca(true); };
    cv.onpointerup = cv.onpointercancel = function () { u = null; };
    const borra = function () { x.clearRect(0, 0, r.width, r.height); marca(false); }; $("[data-pad]", raiz).onclick = borra;
    $("input[type=file]", raiz).onchange = function () { const f = this.files[0]; this.value = ""; if (!f) return; limpiarFoto(f).then(function (src) { const i = new Image(); i.onload = function () { borra(); const z = Math.min(r.width * .86 / i.width, r.height * .8 / i.height); x.drawImage(i, (r.width - i.width * z) / 2, (r.height - i.height * z) / 2, i.width * z, i.height * z); marca(true); }; i.src = src; }).catch(function () { mostrarError("No encontramos la firma en esa foto. Prueba con una hoja blanca y buena luz."); }); };
    return { img: function () { if (!hay) { box.classList.add("falta"); return null; } return cv.toDataURL(); } };
  }

  /* ── PDF con membrete ── */
  function pdf(titulo) {
    const doc = new window.jspdf.jsPDF({ unit: "mm", format: "letter" });
    doc.setFillColor(11, 107, 55); doc.rect(0, 0, 216, 30, "F"); doc.setFillColor(255, 210, 30); doc.rect(0, 30, 216, 1.6, "F");
    dibujarLogoBioFutbol(doc, 18, 5, 14); doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.text(club.clubNombre, 38, 15);
    doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.text(club.ciudad, 38, 21.5);
    doc.setTextColor(10, 33, 20); doc.setFont("helvetica", "bold"); doc.setFontSize(17); doc.text(titulo, 18, 48);
    doc.setFont("helvetica", "normal"); doc.setFontSize(11);
    const o = { doc: doc, y: 60, parrafo: function (t) { doc.splitTextToSize(t, 180).forEach(function (l) { if (o.y > 250) { doc.addPage(); o.y = 24; } doc.text(l, 18, o.y); o.y += 6; }); o.y += 3; },
      fila: function (a, b, f) { doc.setFont("helvetica", f ? "bold" : "normal"); doc.text(a, 18, o.y); doc.text(b, 198, o.y, { align: "right" }); doc.setDrawColor(213, 226, 218); doc.line(18, o.y + 3, 198, o.y + 3); o.y += 9.5; doc.setFont("helvetica", "normal"); },
      firma: function (x, img, a, b) { const y = Math.max(o.y + 22, 205); if (img) { const p = doc.getImageProperties(img), z = Math.min(62 / p.width, 20 / p.height); doc.addImage(img, "PNG", x + (76 - p.width * z) / 2, y - 1 - p.height * z, p.width * z, p.height * z); } doc.setDrawColor(10, 33, 20); doc.line(x, y, x + 76, y); doc.setFont("helvetica", "bold"); doc.text(a, x, y + 6); doc.setFont("helvetica", "normal"); doc.text(b, x, y + 11.5); },
      fin: function (n) { const t = doc.getNumberOfPages(); for (let i = 1; i <= t; i++) { doc.setPage(i); doc.setFontSize(9); doc.setTextColor(76, 97, 86); doc.text("Ejemplo de la demo de BioFutbol. Datos ficticios, sin validez.", 18, 268); } doc.save(n.normalize("NFD").replace(/[^\w ]/g, "").trim().replace(/\s+/g, "-").toLowerCase() + ".pdf"); } };
    return o;
  }

  /* ═════ 1. FIRMAS Y DOCUMENTOS ═════ */
  const JEFE = "Dirección deportiva";
  const TIPOS = {
    excusa: { t: "Excusa para el colegio", d: "Para antes o después de faltar por un partido.", i: "calendar-check", campos: [["fecha", "Día que falta", "date"], ["motivo", "Motivo", "text", "un partido oficial con el equipo"]],
      texto: function (s, o) { return "Señores\n" + (s.colegio || "Institución educativa") + "\n\nCordial saludo. Solicitamos excusar a " + s.nombre + ", con documento " + s.documento + ", por su ausencia el " + fechaLarga(o.fecha) + " debido a " + o.motivo + ". Es deportista activo de nuestra categoría " + s.categoria + ".\n\nLa familia se compromete a que se ponga al día con sus deberes. Gracias por apoyar el deporte."; } },
    constancia: { t: "Constancia de deportista", d: "Certifica que entrena en el club. Sirve para becas y trámites.", i: "id-card", campos: [["motivo", "¿Para qué la necesita?", "text", "solicitud de beca escolar"]],
      texto: function (s, o) { return s.nombre + ", con documento " + s.documento + ", es deportista activo de nuestro club en la categoría " + s.categoria + ". Entrena con regularidad y participa en los torneos de la temporada.\n\nSe expide para: " + o.motivo + "."; } },
    viaje: { t: "Autorización de viaje", d: "La familia autoriza un viaje con el equipo.", i: "bus", campos: [["lugar", "Destino", "text", "torneo en la ciudad vecina"], ["fecha", "Fecha de salida", "date"]],
      texto: function (s, o) { return "Autorizo a " + s.nombre + ", con documento " + s.documento + ", a viajar con la delegación del club a: " + o.lugar + ", con salida el " + fechaLarga(o.fecha) + ".\n\nEntregué al club los datos de salud y un teléfono de contacto que estará disponible durante el viaje."; } },
    normas: { t: "Normas del club", d: "Las aceptan la familia y el deportista.", i: "list-check", campos: [],
      texto: function (s) { return "La familia de " + s.nombre + " conoce y acepta las normas del club:\n\n1. Llegar 10 minutos antes del entrenamiento.\n2. Asistir con el uniforme completo.\n3. Avisar cuando no se pueda asistir.\n4. Respetar a compañeros, rivales, árbitros y entrenadores.\n5. Mantener la mensualidad al día."; } },
    beca: { t: "Convenio de beca", d: "Deja por escrito la ayuda y los compromisos.", i: "handshake", campos: [["ayuda", "Ayuda que da el club", "text", "50% de la mensualidad"]],
      texto: function (s, o) { return "El club otorga a " + s.nombre + ", de la categoría " + s.categoria + ", la siguiente ayuda: " + o.ayuda + ".\n\nA cambio, el deportista se compromete a asistir al menos al 80% de los entrenamientos, mantener buen rendimiento escolar y representar al club con respeto. El convenio se revisa cada seis meses."; } },
    libre: { t: "Carta libre", d: "Tú escribes el texto. Sale con membrete y firmas.", i: "pen", campos: [["titulo", "Título", "text", "Carta de presentación"], ["cuerpo", "Texto", "area", "Presentamos a nuestro deportista, que lleva dos años en el club y se destaca por su disciplina."]],
      texto: function (s, o) { return o.cuerpo; } }
  };
  let DOCS = [
    { id: 1, tipo: "excusa", s: "s1", o: { fecha: iso(4), motivo: "un partido oficial de la Copa Magdalena" }, rep: trazo(5), pidio: "La pidió la familia" },
    { id: 2, tipo: "constancia", s: "s5", o: { motivo: "solicitud de beca escolar" }, rep: null, solo: true, pidio: "La pidió la familia" },
    { id: 3, tipo: "viaje", s: "s2", o: { lugar: "torneo en la ciudad vecina", fecha: iso(10) }, club: trazo(3) },
    { id: 4, tipo: "normas", s: "s4", o: {}, club: trazo(3), rep: trazo(6) }
  ], docSig = 5, docVer = "club", firmaGuardada = trazo(3);
  if (club.clubPais !== "Colombia") DOCS[0].o.motivo = "un partido oficial del torneo";
  const docTitulo = function (d) { return d.tipo === "libre" ? d.o.titulo : TIPOS[d.tipo].t; };
  const docEstado = function (d) { return !d.club ? "club" : !d.rep && !d.solo ? "familia" : "listo"; };
  const EST = { club: ["warn", "Falta tu firma"], familia: ["muted", "Falta la familia"], listo: ["ok", "Firmado"] };
  const cuantos = function (e) { return DOCS.filter(function (d) { return docEstado(d) === e; }).length; };
  function pintarDocs() {
    const n = cuantos("club"), l = DOCS.filter(function (d) { return docEstado(d) === docVer; });
    $("#tab-documentos").innerHTML = cabeza("Firmas y documentos", "Cartas listas con el escudo del club. Firma el club, firma la familia desde su celular y queda el PDF." + pedido) +
      '<div class="md-heroe"><div><strong>' + (n ? n + " por firmar" : "Todo firmado") + '</strong><p>' + (cuantos("familia") ? "La familia tiene " + cuantos("familia") + " pendiente." : "No hay pendientes de las familias.") + '</p></div>' + (n ? '<button type="button" class="btn md-am" data-md="firmarTodas">' + ico("pen-nib") + " Firmar todas</button>" : "") + "</div>" +
      '<h3 class="md-sub">Crear un documento</h3><div class="md-tipos">' + Object.keys(TIPOS).map(function (k) { return '<button type="button" data-md="nuevoDoc:' + k + '">' + ico(TIPOS[k].i) + "<b>" + TIPOS[k].t + "</b><span>" + TIPOS[k].d + "</span></button>"; }).join("") + "</div>" +
      '<h3 class="md-sub">Documentos</h3><div class="md-seg">' + [["club", "Por firmar"], ["familia", "Falta la familia"], ["listo", "Firmados"]].map(function (e) { return '<button type="button" data-md="docVer:' + e[0] + '" aria-pressed="' + (docVer === e[0]) + '">' + e[1] + " " + cuantos(e[0]) + "</button>"; }).join("") + '</div><div class="card md-lista">' +
      (l.map(function (d) { const e = EST[docEstado(d)]; return '<div class="md-item">' + av(socio(d.s).nombre) + "<div><b>" + esc(socio(d.s).nombre) + "</b><span>" + esc(docTitulo(d)) + (d.pidio ? ". " + d.pidio : "") + '</span></div><span class="pill ' + e[0] + '">' + e[1] + '</span><button type="button" class="btn ' + (docVer === "club" ? "btn-primary" : "btn-ghost") + ' btn-sm" data-md="verDoc:' + d.id + '">' + (docVer === "club" ? "Leer y firmar" : "Abrir") + "</button></div>"; }).join("") || '<p class="md-vacio">No hay documentos en esta lista.</p>') + "</div>";
  }
  A.docVer = function (v) { docVer = v; pintarDocs(); };
  A.firmarTodas = function () { DOCS.forEach(function (d) { if (!d.club) d.club = firmaGuardada; }); docVer = cuantos("familia") ? "familia" : "listo"; pintarDocs(); mostrarExito("Listo. Todas quedaron firmadas con tu firma guardada."); };
  A.nuevoDoc = function (k) {
    const T = TIPOS[k];
    abrir(T.t, '<form id="mdDoc"><div class="field"><label for="mdDs">Deportista</label><select id="mdDs">' + opciones() + "</select></div>" + T.campos.map(function (c) { const id = "mdD_" + c[0]; return '<div class="field"><label for="' + id + '">' + c[1] + "</label>" + (c[2] === "area" ? '<textarea id="' + id + '" rows="5" required>' + c[3] + "</textarea>" : '<input id="' + id + '" type="' + c[2] + '" required value="' + (c[2] === "date" ? iso(3) : c[3]) + '">') + "</div>"; }).join("") + '<button class="btn btn-primary btn-block">Ver el documento</button></form>');
    $("#mdDoc").onsubmit = function (e) { e.preventDefault(); const o = {}; T.campos.forEach(function (c) { o[c[0]] = $("#mdD_" + c[0]).value.trim(); }); const d = { id: docSig++, tipo: k, s: $("#mdDs").value, o: o, solo: k === "constancia" || k === "libre" }; DOCS.unshift(d); docVer = "club"; pintarDocs(); A.verDoc(d.id); };
  };
  const cajaFirma = function (img, a, b) { return '<div class="md-firma">' + (img ? '<img src="' + img + '" alt="Firma">' : "<em>Sin firmar</em>") + "<b>" + esc(a) + "</b><span>" + esc(b) + "</span></div>"; };
  A.verDoc = function (id) {
    const d = DOCS.find(function (x) { return x.id == id; }), s = socio(d.s);
    abrir(docTitulo(d), '<article class="md-papel"><header><svg viewBox="0 0 100 140" aria-hidden="true"><rect x="4" y="4" width="92" height="132" rx="24" fill="#06301A"/><rect x="16" y="26" width="68" height="90" rx="6" fill="#12A150"/><line x1="16" y1="71" x2="84" y2="71" stroke="#fff" stroke-width="3"/><circle cx="50" cy="71" r="15" fill="none" stroke="#fff" stroke-width="3"/></svg><div><b>' + esc(club.clubNombre) + "</b><span>" + esc(club.ciudad) + ", " + fechaLarga(iso()) + "</span></div></header><h4>" + esc(docTitulo(d)) + "</h4>" + TIPOS[d.tipo].texto(s, d.o).split("\n\n").map(function (p) { return "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>"; }).join("") + '<div class="md-firmas">' + cajaFirma(d.club, JEFE, club.clubNombre) + (d.solo ? "" : cajaFirma(d.rep, acudiente(s), "Acudiente")) + "</div></article>" +
      '<div class="md-acciones">' + (!d.club ? '<button type="button" class="btn btn-primary" data-md="firmarDoc:' + id + ':club">' + ico("pen-nib") + " Firmar por el club</button>" : "") + (!d.rep && !d.solo ? '<button type="button" class="btn btn-ghost" data-md="firmarDoc:' + id + ':rep">' + ico("mobile-screen") + " Firmar como la familia</button>" : "") + '<button type="button" class="btn ' + (docEstado(d) === "listo" ? "btn-primary" : "btn-ghost") + '" data-md="docPdf:' + id + '">' + ico("file-pdf") + ' Descargar PDF</button><button type="button" class="btn btn-ghost" data-md="docWa:' + id + '">' + wa + " Avisar a la familia</button></div>", true);
  };
  A.firmarDoc = function (id, quien) {
    const d = DOCS.find(function (x) { return x.id == id; });
    abrir(quien === "club" ? "Firma del club" : "Así firma la familia", '<p class="md-p">' + (quien === "club" ? "Firma aquí o usa la que ya tienes guardada." : acudiente(socio(d.s)) + " recibe el documento en su celular, lo lee y firma con el dedo.") + "</p>" + padHtml + '<div class="md-acciones"><button type="button" class="btn btn-primary" id="mdFirmar">Guardar firma</button>' + (quien === "club" ? '<button type="button" class="btn btn-ghost" id="mdGuardada">Usar mi firma guardada</button>' : "") + "</div>");
    const p = pad($("#mdModal")), pon = function (img) { d[quien] = img; docVer = docEstado(d); pintarDocs(); A.verDoc(id); mostrarExito("Firma guardada en el documento."); };
    $("#mdFirmar").onclick = function () { const i = p.img(); if (i) pon(i); }; if (quien === "club") $("#mdGuardada").onclick = function () { pon(firmaGuardada); };
  };
  A.docPdf = function (id) { const d = DOCS.find(function (x) { return x.id == id; }), s = socio(d.s), p = pdf(docTitulo(d)); p.parrafo(club.ciudad + ", " + fechaLarga(iso())); TIPOS[d.tipo].texto(s, d.o).split("\n").forEach(function (t) { if (t) p.parrafo(t); }); p.firma(18, d.club, JEFE, club.clubNombre); if (!d.solo) p.firma(122, d.rep, acudiente(s), "Acudiente"); p.fin(docTitulo(d) + " " + s.nombre); };
  A.docWa = function (id) { const d = DOCS.find(function (x) { return x.id == id; }), s = socio(d.s); abrirWa(docEstado(d) === "listo" ? "Hola, ya está lista la " + docTitulo(d).toLowerCase() + " de " + s.nombre + ". La puedes descargar en tu app de " + club.clubNombre + "." : "Hola, tienes un documento por firmar de " + s.nombre + ": " + docTitulo(d) + ". Entra a tu app de " + club.clubNombre + " y fírmalo con el dedo."); };

  /* ═════ 2. NÓMINA ═════ */
  const GENTE = [["Lucía Moreno Prada", "Coordinación deportiva", 720000, "Empleado"], ["Néver López", "Entrenador Sub-10 y Sub-12", 560000, "Empleado"], ["Carolina Jiménez", "Entrenadora Sub-15", 520000, "Honorarios"], ["Andrés Fabián Reyes", "Entrenador Sub-8", 440000, "Honorarios"], ["Paola Rincón Díaz", "Administración", 480000, "Empleado"]]
    .map(function (g, i) { return { id: "n" + i, nombre: g[0], cargo: g[1], mensual: K(g[2]), vinculo: g[3], faltas: 0, extra: 0, adelanto: 0, pagado: null, firma: null }; });
  GENTE[3].adelanto = K(50000);
  const NOM = { periodo: hoy.getDate() > 15 ? "2" : "1", aporte: 8, aprobada: false }, PERIODO = { "1": "1.ª quincena", "2": "2.ª quincena", "m": "Mes completo" };
  const perTxt = function () { return PERIODO[NOM.periodo] + " de " + MES; };
  function liquida(p) { const dias = NOM.periodo === "m" ? 30 : 15, d = Math.max(0, dias - p.faltas), sueldo = Math.round(p.mensual / 30 * d), aporte = p.vinculo === "Empleado" ? Math.round(sueldo * NOM.aporte / 100) : 0; return { dias: d, sueldo: sueldo, aporte: aporte, neto: sueldo + p.extra - aporte - p.adelanto }; }
  function pintarNomina() {
    const T = GENTE.reduce(function (t, p) { const l = liquida(p); t.n += l.neto; t.b += l.sueldo + p.extra; t.a += l.aporte + p.adelanto; return t; }, { n: 0, b: 0, a: 0 }), pag = GENTE.filter(function (p) { return p.pagado; }).length, paso = !NOM.aprobada ? 0 : pag < GENTE.length ? 1 : 2;
    $("#tab-nomina").innerHTML = cabeza("Nómina", "Paga a tu equipo sin hojas de cálculo. Cada pago deja un recibo y queda sumado en los gastos del club." + pedido) +
      '<div class="md-heroe col"><div class="md-heroe-top"><div><span>Total por pagar, ' + perTxt() + "</span><strong>" + plata(T.n) + '</strong></div><div class="md-controles"><label>Periodo<select id="mdPer"' + (NOM.aprobada ? " disabled" : "") + ">" + Object.keys(PERIODO).map(function (k) { return '<option value="' + k + '"' + (k === NOM.periodo ? " selected" : "") + ">" + PERIODO[k] + "</option>"; }).join("") + '</select></label><label>Aportes del empleado, %<input id="mdApo" type="number" min="0" max="40" step="0.5" value="' + NOM.aporte + '"' + (NOM.aprobada ? " disabled" : "") + '></label></div></div><ol class="md-pasos">' + ["Revisar", "Aprobar y pagar", "Pagada"].map(function (t, i) { return '<li class="' + (i < paso || paso === 2 ? "si" : i === paso ? "va" : "") + '">' + t + "</li>"; }).join("") + '</ol><dl><div><dt>Pagos</dt><dd>' + plata(T.b) + "</dd></div><div><dt>Descuentos</dt><dd>" + plata(T.a) + "</dd></div><div><dt>Personas pagadas</dt><dd>" + pag + " de " + GENTE.length + "</dd></div></dl>" + (NOM.aprobada ? "" : '<button type="button" class="btn md-am" data-md="aprobarNomina">Aprobar nómina</button>') + "</div>" +
      '<h3 class="md-sub">Cuánto se le paga a cada quien</h3><div class="card md-lista">' + GENTE.map(function (p) { const l = liquida(p), nov = [p.faltas ? p.faltas + (p.faltas > 1 ? " faltas" : " falta") : "", p.extra ? "bono " + plata(p.extra) : "", p.adelanto ? "adelanto " + plata(p.adelanto) : ""].filter(Boolean).join(", "); return '<div class="md-item">' + av(p.nombre) + "<div><b>" + esc(p.nombre) + "</b><span>" + esc(p.cargo) + (nov ? ". Tiene " + nov : "") + '</span></div><strong class="md-monto">' + plata(l.neto) + "</strong>" + (p.pagado ? '<button type="button" class="btn btn-ghost btn-sm" data-md="reciboNom:' + p.id + '">Ver recibo</button>' : NOM.aprobada ? '<button type="button" class="btn btn-primary btn-sm" data-md="pagarNom:' + p.id + '">Pagar</button>' : '<button type="button" class="btn btn-ghost btn-sm" data-md="novedad:' + p.id + '">Novedades</button>') + "</div>"; }).join("") + '</div><p class="md-nota">Los aportes, impuestos y prestaciones cambian según el país. Los dejamos con los valores que indique tu contador.</p>';
    $("#mdPer").onchange = function () { NOM.periodo = this.value; pintarNomina(); }; $("#mdApo").onchange = function () { NOM.aporte = Math.min(40, Math.max(0, +this.value || 0)); pintarNomina(); };
  }
  const per = function (id) { return GENTE.find(function (p) { return p.id === id; }); };
  A.aprobarNomina = function () { NOM.aprobada = true; pintarNomina(); mostrarExito("Nómina aprobada. Ya puedes pagar a cada persona."); };
  A.novedad = function (id) {
    const p = per(id), c = function (k, t, v) { return '<div class="field"><label for="mdN' + k + '">' + t + '</label><input id="mdN' + k + '" type="number" min="0" value="' + v + '"></div>'; };
    abrir("Novedades de " + pri(p.nombre), '<form id="mdNov">' + c("f", "Días que faltó", p.faltas) + c("e", "Bono o clase extra (" + club.moneda + ")", p.extra) + c("a", "Adelanto por descontar (" + club.moneda + ")", p.adelanto) + '<button class="btn btn-primary btn-block">Guardar</button></form>');
    $("#mdNov").onsubmit = function (e) { e.preventDefault(); p.faltas = Math.min(30, Math.max(0, +$("#mdNf").value || 0)); p.extra = Math.max(0, +$("#mdNe").value || 0); p.adelanto = Math.max(0, +$("#mdNa").value || 0); cerrar(); pintarNomina(); };
  };
  A.pagarNom = function (id) {
    const p = per(id), l = liquida(p); if (l.neto <= 0) return mostrarError("Los descuentos son mayores que el pago. Revisa las novedades.");
    abrir("Pagar a " + pri(p.nombre), '<div class="md-total"><span>' + perTxt() + "</span><strong>" + plata(l.neto) + '</strong></div><div class="field"><label for="mdMet">¿Cómo le pagas?</label><select id="mdMet"><option>Transferencia</option><option>' + esc(club.pagoNequiApp) + '</option><option>Efectivo</option></select></div><p class="md-p">' + esc(pri(p.nombre)) + " firma que recibió:</p>" + padHtml + '<button type="button" class="btn btn-primary btn-block" id="mdPagar">Registrar pago</button>');
    const f = pad($("#mdModal"));
    $("#mdPagar").onclick = function () { const i = f.img(); if (!i) return; p.pagado = { fecha: iso(), metodo: $("#mdMet").value, num: "N-" + String(41 + GENTE.filter(function (x) { return x.pagado; }).length).padStart(4, "0") }; p.firma = i; coleccion("gastos").add({ concepto: "Nómina: " + p.nombre, categoria: "Nómina y honorarios", valor: l.neto, fecha: iso(), notas: perTxt() }); pintarNomina(); A.reciboNom(id); };
  };
  A.reciboNom = function (id) {
    const p = per(id), l = liquida(p), f = function (a, b) { return "<div><dt>" + a + "</dt><dd>" + b + "</dd></div>"; };
    abrir("Recibo " + p.pagado.num, '<article class="md-papel"><h4>' + esc(p.nombre) + "</h4><p>" + esc(p.cargo) + ". " + perTxt() + '</p><dl class="md-recibo">' + f("Pago por " + l.dias + " días", plata(l.sueldo)) + (p.extra ? f("Bono o clase extra", plata(p.extra)) : "") + (l.aporte ? f("Aportes del empleado", "−" + plata(l.aporte)) : "") + (p.adelanto ? f("Adelanto", "−" + plata(p.adelanto)) : "") + f("<b>Recibe</b>", "<b>" + plata(l.neto) + "</b>") + '</dl><div class="md-firmas">' + cajaFirma(firmaGuardada, JEFE, club.clubNombre) + cajaFirma(p.firma, p.nombre, "Recibí conforme") + '</div></article><div class="md-acciones"><button type="button" class="btn btn-primary" data-md="nomPdf:' + id + '">' + ico("file-pdf") + ' Descargar PDF</button><button type="button" class="btn btn-ghost" data-md="nomWa:' + id + '">' + wa + " Enviar aviso</button></div>", true);
  };
  A.nomPdf = function (id) { const p = per(id), l = liquida(p), d = pdf("Recibo de pago " + p.pagado.num); d.parrafo(p.nombre + ", " + p.cargo + ". " + perTxt() + ". Pagado el " + fechaLarga(p.pagado.fecha) + " por " + p.pagado.metodo + "."); d.y += 4; d.fila("Pago por " + l.dias + " días", plata(l.sueldo)); if (p.extra) d.fila("Bono o clase extra", plata(p.extra)); if (l.aporte) d.fila("Aportes del empleado", "-" + plata(l.aporte)); if (p.adelanto) d.fila("Adelanto", "-" + plata(p.adelanto)); d.fila("Recibe", plata(l.neto), true); d.firma(18, firmaGuardada, JEFE, club.clubNombre); d.firma(122, p.firma, p.nombre, "Recibí conforme"); d.fin("Recibo " + p.pagado.num + " " + p.nombre); };
  A.nomWa = function (id) { const p = per(id); abrirWa("Hola " + pri(p.nombre) + ", ya registramos tu pago de la " + perTxt() + " por " + plata(liquida(p).neto) + ". Tu recibo es el " + p.pagado.num + ". Gracias por tu trabajo. " + club.clubNombre); };

  /* ═════ 3. PRESUPUESTO Y GASTOS FIJOS ═════ */
  const PRES = [["Nómina y honorarios", 2800000], ["Arriendo y sede", 160000], ["Implementos y uniformes", 90000], ["Arbitraje y torneos", 120000], ["Transporte", 60000], ["Servicios públicos", 50000]].map(function (p) { return { c: p[0], v: K(p[1]) }; });
  const FIJOS = [["Internet de la oficina", "Servicios públicos", 45000, 5], ["Marcación de la cancha", "Arriendo y sede", 60000, 20]].map(function (f, i) { return { id: i, t: f[0], c: f[1], v: K(f[2]), dia: f[3], pago: false }; });
  function pintarPres() {
    const mes = iso().slice(0, 7), g = GASTOS.filter(function (x) { return (x.fecha || "").slice(0, 7) === mes; }), tot = g.reduce(function (t, x) { return t + (+x.valor || 0); }, 0), lim = PRES.reduce(function (t, p) { return t + p.v; }, 0), q = lim - tot;
    $("#tab-presupuesto").innerHTML = cabeza("Presupuesto y gastos fijos", "Pon un tope por categoría y la app te avisa antes de pasarte." + pedido) +
      '<div class="md-heroe"><div><span>Gastado en ' + MES + "</span><strong>" + plata(tot) + "</strong><p>" + (q >= 0 ? "Te quedan " + plata(q) + " del presupuesto." : "Te pasaste por " + plata(-q) + ".") + '</p></div><button type="button" class="btn md-am" data-goto-md="finanzas">Registrar un gasto</button></div>' +
      '<div class="md-dos"><div class="card"><h3>Por categoría</h3>' + PRES.map(function (p, i) { const v = g.filter(function (x) { return x.categoria === p.c; }).reduce(function (t, x) { return t + (+x.valor || 0); }, 0), pc = p.v ? v / p.v * 100 : v ? 101 : 0; return '<div class="md-barra"><div><b>' + p.c + "</b><span>" + plata(v) + " de " + plata(p.v) + '</span></div><i class="' + (pc > 100 ? "mal" : pc > 80 ? "ojo" : "") + '"><u style="width:' + Math.min(100, pc) + '%"></u></i>' + (pc > 100 ? "<small>Se pasó por " + plata(v - p.v) + "</small>" : pc > 80 ? '<small class="ojo">Va en ' + Math.round(pc) + "%</small>" : "") + "</div>"; }).join("") + '<button type="button" class="btn btn-ghost btn-sm" data-md="editarPres">Cambiar los topes</button></div>' +
      '<div class="card"><h3>Gastos fijos del mes</h3>' + FIJOS.map(function (f) { return '<div class="md-item"><div><b>' + f.t + "</b><span>" + (f.pago ? "Pagado hoy" : "Se paga el día " + f.dia) + '</span></div><strong class="md-monto">' + plata(f.v) + "</strong>" + (f.pago ? '<span class="pill ok">Pagado</span>' : '<button type="button" class="btn btn-primary btn-sm" data-md="pagarFijo:' + f.id + '">Pagar</button>') + "</div>"; }).join("") + '<p class="md-nota">Cada pago queda sumado en Reportes financieros.</p></div></div>';
  }
  A.pagarFijo = function (i) { const f = FIJOS[i]; f.pago = true; coleccion("gastos").add({ concepto: f.t, categoria: f.c, valor: f.v, fecha: iso(), notas: "Gasto fijo" }); setTimeout(pintarPres, 60); mostrarExito("Pago registrado."); };
  A.editarPres = function () { abrir("Topes del mes", '<form id="mdPres">' + PRES.map(function (p, i) { return '<div class="field"><label for="mdP' + i + '">' + p.c + " (" + club.moneda + ')</label><input id="mdP' + i + '" type="number" min="0" value="' + p.v + '"></div>'; }).join("") + '<button class="btn btn-primary btn-block">Guardar</button></form>'); $("#mdPres").onsubmit = function (e) { e.preventDefault(); PRES.forEach(function (p, i) { p.v = Math.max(0, +$("#mdP" + i).value || 0); }); cerrar(); pintarPres(); }; };

  /* ═════ 4. INFORME MENSUAL ═════ */
  const ASP = [["Actitud", "Ganas, atención y respeto"], ["Técnica", "Pase, control y remate"], ["Trabajo en equipo", "Comparte y apoya a los demás"], ["Condición física", "Resistencia y velocidad"], ["Disciplina", "Puntualidad y uniforme"]], NIV = ["", "Por mejorar", "Bien", "Muy bien", "Excelente"];
  const INF = {}; socios.forEach(function (s, i) { INF[s.id] = { fue: 8 - i % 3, de: 8, pj: 1 + i % 3, g: s.id === "s1" ? 3 : s.id === "s9" || s.id === "s2" ? 1 : 0, v: null, nota: "", pub: false }; });
  INF.s1.v = [4, 3, 4, 3, 4]; INF.s1.nota = "Muy buen mes. Escucha, corrige y ayuda a sus compañeros. Seguimos trabajando el remate con la pierna izquierda."; INF.s1.pub = true;
  INF.s2.v = [4, 4, 3, 3, 4]; INF.s2.nota = "Lidera el medio campo y siempre llega a tiempo.";
  function pintarInforme() {
    const l = Object.values(INF), n = l.filter(function (x) { return x.v; }).length;
    $("#tab-informe").innerHTML = cabeza("Informe mensual", "Cada familia recibe cómo le fue a su hijo: asistencia, partidos y la mirada del entrenador." + pedido) +
      '<div class="md-heroe"><div><span>Informes de ' + MES + "</span><strong>" + n + " de " + l.length + "</strong><p>" + (n < l.length ? "Faltan " + (l.length - n) + ". Cada uno son cinco toques." : "Todo el grupo está valorado.") + "</p></div>" + (n < l.length ? '<button type="button" class="btn md-am" data-md="valorar">Valorar al siguiente</button>' : "") + '</div><div class="card md-lista">' +
      socios.map(function (s) { const x = INF[s.id]; return '<div class="md-item">' + av(s.nombre) + "<div><b>" + esc(s.nombre) + "</b><span>Fue a " + x.fue + " de " + x.de + " entrenamientos</span></div>" + (x.v ? '<span class="pill ' + (x.pub ? "ok" : "warn") + '">' + (x.pub ? "Publicado" : "Listo para enviar") + '</span><button type="button" class="btn btn-ghost btn-sm" data-md="verInf:' + s.id + '">Ver</button>' : '<button type="button" class="btn btn-primary btn-sm" data-md="valorar:' + s.id + '">Valorar</button>') + "</div>"; }).join("") + "</div>";
  }
  A.valorar = function (id) {
    const s = id ? socio(id) : socios.find(function (x) { return !INF[x.id].v; }), v = INF[s.id].v ? INF[s.id].v.slice() : [0, 0, 0, 0, 0];
    abrir("¿Cómo le fue a " + pri(s.nombre) + "?", '<form id="mdVal">' + ASP.map(function (a, i) { return '<fieldset class="md-asp"><legend>' + a[0] + "<span>" + a[1] + "</span></legend><div>" + [1, 2, 3, 4].map(function (n) { return '<label><input type="radio" name="a' + i + '" value="' + n + '" required' + (v[i] === n ? " checked" : "") + "><span>" + NIV[n] + "</span></label>"; }).join("") + "</div></fieldset>"; }).join("") + '<div class="field"><label for="mdNota">Mensaje para la familia (opcional)</label><textarea id="mdNota" rows="3" placeholder="Qué hizo bien y qué vamos a trabajar">' + esc(INF[s.id].nota) + '</textarea></div><button class="btn btn-primary btn-block">Guardar y ver el informe</button></form>');
    $("#mdVal").onsubmit = function (e) { e.preventDefault(); const f = new FormData(this); INF[s.id].v = ASP.map(function (_, i) { return +f.get("a" + i); }); INF[s.id].nota = $("#mdNota").value.trim(); pintarInforme(); A.verInf(s.id); };
  };
  A.verInf = function (id) {
    const s = socio(id), x = INF[id], pc = Math.round(x.fue / x.de * 100);
    abrir("Informe de " + pri(s.nombre), '<article class="md-informe"><header><div><span>Informe de ' + MES + ". " + esc(s.categoria) + "</span><h4>" + (pc >= 80 ? "¡Un gran mes de " : "El mes de ") + esc(pri(s.nombre)) + (pc >= 80 ? "!" : "") + '</h4></div><div class="md-anillo" style="--p:' + pc + '"><b>' + pc + "%</b></div></header><dl><div><dt>Entrenamientos</dt><dd>" + x.fue + " de " + x.de + "</dd></div><div><dt>Partidos</dt><dd>" + x.pj + "</dd></div><div><dt>Goles</dt><dd>" + x.g + '</dd></div></dl><ul>' + ASP.map(function (a, i) { return "<li><b>" + a[0] + '</b><i class="n' + x.v[i] + '"><u></u><u></u><u></u><u></u></i><span>' + NIV[x.v[i]] + "</span></li>"; }).join("") + "</ul>" + (x.nota ? "<blockquote>" + esc(x.nota) + "</blockquote>" : "") + '</article><div class="md-acciones">' + (x.pub ? "" : '<button type="button" class="btn btn-primary" data-md="pubInf:' + id + '">Publicar en la app de la familia</button>') + '<button type="button" class="btn btn-ghost" data-md="infPdf:' + id + '">' + ico("file-pdf") + ' Descargar PDF</button><button type="button" class="btn btn-ghost" data-md="infWa:' + id + '">' + wa + ' Enviar</button><button type="button" class="btn btn-ghost" data-md="valorar:' + id + '">Cambiar</button></div>', true);
  };
  A.pubInf = function (id) { INF[id].pub = true; pintarInforme(); cerrar(); mostrarExito("Publicado. La familia ya lo ve en su app."); };
  A.infPdf = function (id) { const s = socio(id), x = INF[id], p = pdf("Informe de " + MES + ": " + s.nombre); p.fila("Categoría", s.categoria); p.fila("Entrenamientos", x.fue + " de " + x.de); p.fila("Partidos", String(x.pj)); p.fila("Goles", String(x.g)); p.y += 5; ASP.forEach(function (a, i) { p.fila(a[0], NIV[x.v[i]]); }); if (x.nota) { p.y += 5; p.parrafo(x.nota); } p.fin("Informe " + MES + " " + s.nombre); };
  A.infWa = function (id) { const s = socio(id), x = INF[id]; abrirWa("Hola, este es el informe de " + MES + " de " + s.nombre + ".\nFue a " + x.fue + " de " + x.de + " entrenamientos, jugó " + x.pj + (x.pj === 1 ? " partido" : " partidos") + " e hizo " + x.g + (x.g === 1 ? " gol" : " goles") + "." + (x.nota ? "\n" + x.nota : "") + "\n" + club.clubNombre); };

  /* ═════ 5. INSCRIPCIÓN CON FIRMA ═════ */
  let FICHAS = [
    { id: 1, nombre: "Nicolás Ardila Peña", categoria: "Sub-10", nac: "2016-07-14", documento: "1100000001", acudiente: "Marta Peña", tel: "3000000001", salud: "Ninguna", firma: trazo(4), falta: "" },
    { id: 2, nombre: "Luciana Mejía Soto", categoria: "Sub-12", nac: "2014-11-02", documento: "1100000002", acudiente: "Jorge Mejía", tel: "3000000002", salud: "Asma leve, usa inhalador", firma: trazo(7), falta: "Falta la foto del documento" }
  ], fichaSig = 3, fichasOk = 0;
  const CATS = Array.from(new Set(socios.map(function (s) { return s.categoria; }))).sort(function (a, b) { return a.replace(/\D/g, "") - b.replace(/\D/g, ""); });
  function pintarInsc() {
    $("#tab-inscripcion").innerHTML = cabeza("Inscripción con firma", "La familia llena la ficha desde su celular y firma. Tú la revisas, la firmas y el deportista queda inscrito." + pedido) +
      '<div class="md-heroe"><div><strong>' + (FICHAS.length ? FICHAS.length + (FICHAS.length > 1 ? " fichas por revisar" : " ficha por revisar") : "Todo al día") + "</strong><p>" + (fichasOk ? fichasOk + (fichasOk > 1 ? " aprobadas" : " aprobada") + " hoy. Ya aparecen en Socios." : "Al aprobarlas pasan solas a tu lista de socios.") + '</p></div><button type="button" class="btn md-am" data-md="llenarFicha">Llenar una como familia</button></div><div class="card md-lista">' +
      (FICHAS.map(function (f) { return '<div class="md-item">' + av(f.nombre) + "<div><b>" + esc(f.nombre) + "</b><span>" + esc(f.categoria) + ". Acudiente: " + esc(f.acudiente) + "</span></div>" + (f.falta ? '<span class="pill warn">' + f.falta + "</span>" : '<span class="pill ok">Completa</span>') + '<button type="button" class="btn btn-primary btn-sm" data-md="verFicha:' + f.id + '">Revisar</button></div>'; }).join("") || '<p class="md-vacio">No quedan fichas. Prueba a llenar una como lo haría una familia.</p>') + "</div>";
  }
  A.verFicha = function (id) {
    const f = FICHAS.find(function (x) { return x.id == id; }), r = function (a, b) { return "<div><dt>" + a + "</dt><dd>" + esc(b) + "</dd></div>"; };
    abrir("Ficha de " + pri(f.nombre), '<article class="md-papel"><h4>' + esc(f.nombre) + '</h4><dl class="md-recibo">' + r("Categoría", f.categoria) + r("Nacimiento", fechaLarga(f.nac)) + r("Documento", f.documento) + r("Acudiente", f.acudiente) + r("WhatsApp", f.tel) + r("Salud", f.salud) + '</dl><div class="md-firmas">' + cajaFirma(f.firma, f.acudiente, "Acudiente") + cajaFirma(null, JEFE, club.clubNombre) + '</div></article><div class="md-acciones"><button type="button" class="btn btn-primary" data-md="aprobarFicha:' + id + '">' + ico("pen-nib") + " Firmar y aprobar</button>" + (f.falta ? '<button type="button" class="btn btn-ghost" data-md="pedirDato:' + id + '">' + wa + " Pedir lo que falta</button>" : "") + "</div>", true);
  };
  A.pedirDato = function (id) { const f = FICHAS.find(function (x) { return x.id == id; }); abrirWa("Hola " + pri(f.acudiente) + ", ya casi queda la inscripción de " + f.nombre + ". " + f.falta + ". ¿Nos la envías por aquí? " + club.clubNombre); };
  A.aprobarFicha = function (id) { const f = FICHAS.find(function (x) { return x.id == id; }); FICHAS = FICHAS.filter(function (x) { return x !== f; }); fichasOk++; coleccion("socios").add({ nombre: f.nombre, categoria: f.categoria, documento: f.documento, fechaNacimiento: f.nac, acudiente: f.acudiente, telefono: f.tel, correo: "", estado: "Activo", pagoValor: club.pagoMensualidad, pagoProximo: iso(30), pagoUltimo: iso(), historialPagosSocio: [], creado: demoTimestamp(new Date()) }); cerrar(); pintarInsc(); mostrarExito(f.nombre + " ya está en tu lista de socios."); };
  A.llenarFicha = function () {
    const c = function (id, t, x) { return '<div class="field"><label for="mdF' + id + '">' + t + "</label><input id=\"mdF" + id + '" required ' + x + "></div>"; }; let paso = 0;
    abrir("Inscripción", '<form id="mdFicha"><ol class="md-pasos claro"><li>Deportista</li><li>Acudiente</li><li>Firma</li></ol><section>' + c("n", "Nombre completo", 'placeholder="Nombre y apellidos"') + c("d", "Documento", 'inputmode="numeric" placeholder="Número"') + c("f", "Fecha de nacimiento", 'type="date" max="' + iso() + '"') + '<div class="field"><label for="mdFc">Categoría</label><select id="mdFc">' + CATS.map(function (x) { return "<option>" + esc(x) + "</option>"; }).join("") + "</select></div></section><section>" + c("a", "Nombre del acudiente", "") + c("t", "WhatsApp", 'type="tel"') + '<div class="field"><label for="mdFs">¿Tiene alguna condición de salud?</label><input id="mdFs" placeholder="Si no tiene, déjalo en blanco"></div></section><section><label class="md-check"><input type="checkbox" required> <span>Acepto las normas del club y autorizo el uso de estos datos para la inscripción.</span></label>' + padHtml + '</section><div class="md-acciones"><button type="button" class="btn btn-ghost" id="mdAtras">Atrás</button><button class="btn btn-primary" id="mdSigue">Siguiente</button></div></form>');
    const f = $("#mdFicha"), sec = Array.from(f.querySelectorAll("section")), li = f.querySelectorAll("li"); let p = null;
    const ver = function () { sec.forEach(function (s, i) { s.hidden = i !== paso; s.querySelectorAll("input,select").forEach(function (x) { x.disabled = i > paso; }); }); li.forEach(function (l, i) { l.className = i < paso ? "si" : i === paso ? "va" : ""; }); $("#mdAtras").hidden = !paso; $("#mdSigue").textContent = paso < 2 ? "Siguiente" : "Firmar y enviar"; if (paso === 2 && !p) p = pad(f); };
    ver(); $("#mdAtras").onclick = function () { paso--; ver(); };
    f.onsubmit = function (e) { e.preventDefault(); if (paso < 2) { paso++; return ver(); } const i = p.img(); if (!i) return; FICHAS.unshift({ id: fichaSig++, nombre: $("#mdFn").value.trim(), categoria: $("#mdFc").value, nac: $("#mdFf").value, documento: $("#mdFd").value.trim(), acudiente: $("#mdFa").value.trim(), tel: $("#mdFt").value.trim(), salud: $("#mdFs").value.trim() || "Ninguna", firma: i, falta: "" }); cerrar(); pintarInsc(); mostrarExito("Ficha enviada. Así le llega al club para revisarla."); };
  };

  /* ═════ 6. ALINEACIÓN Y PLANILLA EN VIVO ═════ */
  const FORM = { "2-3-1": [2, 3, 1], "3-2-1": [3, 2, 1], "2-2-2": [2, 2, 2] };
  const AL = { f: "2-3-1", p: ["s7", "s9", "s4", "s2", "s8", "s6", "s1"], sel: null, gf: 0, gc: 0, ev: [], ini: 0, seg: 0, reloj: null };
  const puestos = function () { const o = [[50, 90]]; FORM[AL.f].forEach(function (n, l) { for (let i = 0; i < n; i++) o.push([100 / (n + 1) * (i + 1), 68 - l * 24]); }); return o; };
  const tiempo = function () { const s = AL.seg; return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); };
  function pintarAlin() {
    const banca = socios.filter(function (s) { return AL.p.indexOf(s.id) < 0; });
    $("#tab-alineacion").innerHTML = cabeza("Alineación y partido en vivo", "Toca un puesto y elige al jugador. El día del partido anotas desde la cancha." + pedido) +
      '<div class="md-dos"><div class="card"><div class="md-fila entre"><h3>Convocados</h3><div class="md-seg">' + Object.keys(FORM).map(function (k) { return '<button type="button" data-md="forma:' + k + '" aria-pressed="' + (k === AL.f) + '">' + k + "</button>"; }).join("") + '</div></div><div class="md-cancha">' + puestos().map(function (q, i) { const s = socio(AL.p[i]); return '<button type="button" style="left:' + q[0] + "%;top:" + q[1] + '%" data-md="puesto:' + i + '"' + (AL.sel === i ? ' class="on"' : "") + "><b>" + (s ? s.camiseta : "+") + "</b><span>" + (s ? esc(pri(s.nombre)) : "Elegir") + "</span></button>"; }).join("") + '</div><p class="md-p">' + (AL.sel === null ? "Suplentes. Toca un puesto en la cancha para cambiarlo." : "Elige quién entra en ese puesto:") + '</p><div class="md-banca">' + banca.map(function (s) { return '<button type="button" data-md="entra:' + s.id + '"' + (AL.sel === null ? " disabled" : "") + "><b>" + s.camiseta + "</b> " + esc(pri(s.nombre)) + "</button>"; }).join("") + '</div><button type="button" class="btn btn-primary btn-block" data-md="convocar">' + wa + " Enviar la convocatoria</button></div>" +
      '<div class="card"><h3>Partido en vivo</h3><div class="md-marcador"><div><span>' + esc(club.clubNombre) + "</span><strong>" + AL.gf + '</strong></div><div class="md-reloj" id="mdReloj">' + tiempo() + "</div><div><span>Rival</span><strong>" + AL.gc + '</strong></div></div><div class="md-acciones"><button type="button" class="btn ' + (AL.reloj ? "btn-ghost" : "btn-primary") + '" data-md="reloj">' + (AL.reloj ? "Pausar" : AL.seg ? "Seguir" : "Iniciar partido") + '</button><button type="button" class="btn btn-ghost" data-md="evento:gol">Gol</button><button type="button" class="btn btn-ghost" data-md="evento:rival">Gol del rival</button><button type="button" class="btn btn-ghost" data-md="evento:am">Amarilla</button></div><ul class="md-eventos">' + (AL.ev.map(function (e) { return "<li><b>" + e.m + "’</b> " + esc(e.t) + "</li>"; }).join("") || "<li>Lo que anotes aparece aquí.</li>") + '</ul><button type="button" class="btn btn-ghost btn-block" data-md="resultado">' + wa + " Compartir el marcador</button></div></div>";
  }
  A.forma = function (k) { AL.f = k; AL.sel = null; pintarAlin(); };
  A.puesto = function (i) { i = +i; if (AL.sel !== null && AL.sel !== i) { const t = AL.p[i]; AL.p[i] = AL.p[AL.sel]; AL.p[AL.sel] = t; AL.sel = null; } else AL.sel = AL.sel === i ? null : i; pintarAlin(); };
  A.entra = function (id) { if (AL.sel === null) return; AL.p[AL.sel] = id; AL.sel = null; pintarAlin(); };
  A.convocar = function () { abrirWa("Convocatoria de " + club.clubNombre + "\nFormación " + AL.f + "\n\n" + AL.p.map(function (id) { const s = socio(id); return s.camiseta + ". " + s.nombre; }).join("\n") + "\n\nLleguen 45 minutos antes con el uniforme completo."); };
  A.reloj = function () { if (AL.reloj) { clearInterval(AL.reloj); AL.reloj = null; } else AL.reloj = setInterval(function () { AL.seg++; const r = $("#mdReloj"); if (r) r.textContent = tiempo(); }, 1000); pintarAlin(); };
  const anota = function (t) { AL.ev.unshift({ m: Math.floor(AL.seg / 60) + 1, t: t }); cerrar(); pintarAlin(); };
  A.evento = function (k) { if (k === "rival") { AL.gc++; return anota("Gol del rival"); } abrir(k === "gol" ? "¿Quién hizo el gol?" : "¿A quién le sacaron amarilla?", '<div class="md-quien">' + AL.p.map(function (id) { const s = socio(id); return '<button type="button" data-md="quien:' + k + ":" + id + '"><b>' + s.camiseta + "</b>" + esc(pri(s.nombre)) + "</button>"; }).join("") + "</div>"); };
  A.quien = function (k, id) { if (k === "gol") AL.gf++; anota((k === "gol" ? "Gol de " : "Amarilla para ") + pri(socio(id).nombre)); };
  A.resultado = function () { abrirWa(club.clubNombre + " " + AL.gf + " - " + AL.gc + " Rival" + (AL.ev.length ? "\n" + AL.ev.slice().reverse().map(function (e) { return e.m + "' " + e.t; }).join("\n") : "")); };

  /* ═════ 7. PERFILES ═════ */
  const PERF = {
    "Dirección": ["Ve todo el club y decide quién entra a cada parte.", ["Cobros y mora", "Nómina y presupuesto", "Firma de documentos", "Socios y profesores", "Partidos y torneos", "Usuarios y permisos"], []],
    "Coordinación": ["Lleva la parte deportiva sin ver el dinero.", ["Socios y categorías", "Partidos y torneos", "Entrenamientos", "Informe mensual"], ["Cobros y mora", "Nómina y presupuesto"]],
    "Entrenador": ["Trabaja solo con sus categorías.", ["Asistencia de sus grupos", "Alineación y partido en vivo", "Valorar para el informe", "Peso y estatura"], ["Otras categorías", "Cobros y mora", "Nómina y presupuesto"]],
    "Delegado de equipo": ["Una mamá o un papá que ayuda con su equipo.", ["Convocatoria", "Alineación", "Horarios y canchas"], ["Datos personales de otros niños", "Todo lo administrativo"]],
    "Familia": ["Ve únicamente a sus hijos.", ["Mensualidad y recibos", "Horarios y partidos", "Informe del mes", "Documentos por firmar", "Carnet digital", "Beneficios de patrocinadores"], ["Datos de otras familias", "Todo lo administrativo"]]
  }; let perfil = "Entrenador";
  function pintarPerfiles() {
    const p = PERF[perfil], l = function (a, i) { return a.map(function (t) { return "<li>" + ico(i) + t + "</li>"; }).join(""); };
    $("#tab-perfiles").innerHTML = cabeza("Perfiles y permisos", "Cada persona entra con su cuenta y ve solo lo que le toca." + pedido) + '<div class="md-seg">' + Object.keys(PERF).map(function (k) { return '<button type="button" data-md="perfil:' + k + '" aria-pressed="' + (k === perfil) + '">' + k + "</button>"; }).join("") + '</div><div class="card md-perfil"><h3>' + perfil + "</h3><p class=\"md-p\">" + p[0] + '</p><div class="md-dos"><div><h4>Puede ver</h4><ul>' + l(p[1], "check") + "</ul></div>" + (p[2].length ? '<div class="no"><h4>No ve</h4><ul>' + l(p[2], "lock") + "</ul></div>" : "") + '</div></div><p class="md-nota">¿Tu club usa otros cargos? Creamos los perfiles con los nombres y permisos que necesites.</p>';
  }
  A.perfil = function (k) { perfil = k; pintarPerfiles(); };

  /* ═════ 8. ARMA TU APP ═════ */
  const MENU = [["documentos", "Firmas y documentos", "Excusas, constancias, permisos y convenios firmados desde el celular.", "file-signature"], ["nomina", "Nómina", "Pagos al equipo, adelantos y recibos con firma.", "money-check-dollar"], ["presupuesto", "Presupuesto", "Topes por categoría y gastos fijos.", "chart-pie"], ["informe", "Informe mensual", "Cómo le fue a cada deportista, para su familia.", "star"], ["inscripcion", "Inscripción con firma", "La familia llena la ficha y tú la apruebas.", "user-pen"], ["alineacion", "Alineación y partido en vivo", "Convocatoria, formación y marcador.", "people-group"], ["perfiles", "Perfiles y permisos", "Cada cargo ve solo lo suyo.", "user-shield"]];
  const elegido = new Set(["documentos", "nomina"]);
  function pintarMedida() {
    $("#tab-medida").innerHTML = cabeza("BioFutbol se ajusta a tu club", "Tu club no es igual a los demás y tu app tampoco. Marca lo que necesitas, prueba cómo funciona y te la armamos.") +
      '<div class="md-menu">' + MENU.map(function (m) { const on = elegido.has(m[0]); return '<div class="' + (on ? "on" : "") + '"><label><input type="checkbox" value="' + m[0] + '"' + (on ? " checked" : "") + ">" + ico(m[3]) + "<b>" + m[1] + "</b><span>" + m[2] + '</span></label><button type="button" class="btn btn-ghost btn-sm" data-goto-md="' + m[0] + '">Probar</button></div>'; }).join("") + "</div>" +
      '<form class="md-pedido" id="mdPedido"><div><h3>¿Algo que solo haces tú?</h3><p>Cuéntanos cómo trabaja tu club y lo sumamos a tu app.</p></div><div class="field"><label for="mdClub">Nombre de tu club</label><input id="mdClub" placeholder="Escuela o club"></div><div class="field"><label for="mdExtra">¿Qué más necesitas?</label><textarea id="mdExtra" rows="3" placeholder="Por ejemplo: manejar la ruta del bus, dos sedes o clases particulares"></textarea></div><button class="btn md-am">' + wa + " Pedir mi app a la medida</button></form>";
    $("#tab-medida").querySelectorAll("[type=checkbox]").forEach(function (c) { c.onchange = function () { c.checked ? elegido.add(c.value) : elegido.delete(c.value); c.closest("div").classList.toggle("on", c.checked); }; });
    $("#mdPedido").onsubmit = function (e) { e.preventDefault(); const l = MENU.filter(function (m) { return elegido.has(m[0]); }).map(function (m) { return "- " + m[1]; }), n = $("#mdClub").value.trim(), x = $("#mdExtra").value.trim(); abrirWa("Hola, probé la demo de BioFutbol y quiero una app a la medida" + (n ? " para " + n : "") + "." + (l.length ? "\n\nMe interesa:\n" + l.join("\n") : "") + (x ? "\n\nTambién necesito: " + x : "") + "\n\nPaís: " + club.clubPais, WA); };
  }
  document.addEventListener("click", function (e) { const b = e.target.closest("[data-goto-md]"); if (b) irATab(b.dataset.gotoMd); });

  const caja = $("#mdInicio");
  if (caja) caja.innerHTML = '<div class="md-inicio-cab"><h2>Funciones a la medida</h2><button type="button" class="btn md-am" data-goto-md="medida">Arma tu app</button></div><div class="md-inicio-lista">' + MENU.slice(0, 6).map(function (m) { return '<button type="button" data-goto-md="' + m[0] + '">' + ico(m[3]) + "<b>" + m[1] + "</b></button>"; }).join("") + "</div>";

  [pintarMedida, pintarDocs, pintarNomina, pintarPres, pintarInforme, pintarInsc, pintarAlin, pintarPerfiles].forEach(function (f) { f(); });
  const irBase = irATab;
  irATab = function (t) { if (t === "presupuesto") pintarPres(); irBase(t); };
})();
