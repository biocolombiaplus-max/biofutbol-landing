// Piezas compartidas de documentos con firma, nómina e informe mensual:
// ventana, cuadro para firmar, hoja con membrete y PDF. Las usan
// club-panel.html, profesor-panel.html, mi-panel.html y la demo.
const MD = (function () {
  "use strict";
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]; }); };
  const isoDe = function (x) { return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0"); };
  const iso = function (d) { const x = new Date(); x.setDate(x.getDate() + (d || 0)); return isoDe(x); };
  const fechaLarga = function (f) { return f ? new Date(f + "T12:00:00").toLocaleDateString("es", { day: "numeric", month: "long", year: "numeric" }) : ""; };
  const mesLargo = function (m) { return new Date(m + "-15T12:00:00").toLocaleDateString("es", { month: "long", year: "numeric" }); };
  const momento = function (t) { const d = t && (t.toDate ? t.toDate() : new Date(t)); return d && !isNaN(d) ? d.toLocaleString("es", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true }) : ""; };
  const pri = function (n) { return String(n || "").split(" ")[0]; };
  const ini = function (n) { const p = String(n || "?").trim().split(/\s+/); return (p[0][0] || "?") + ((p[p.length > 2 ? p.length - 2 : 1] || "")[0] || ""); };
  const ico = function (n) { return '<i class="fa-solid fa-' + n + '" aria-hidden="true"></i>'; };
  const wa = '<i class="fa-brands fa-whatsapp" aria-hidden="true"></i>';
  const av = function (n) { return '<span class="md-av">' + esc(ini(n)) + "</span>"; };
  const cabeza = function (t, p) { return '<header class="md-cab"><h2>' + t + "</h2><p>" + p + "</p></header>"; };
  const abrirWa = function (txt, num) { window.open("https://wa.me/" + String(num || "").replace(/\D/g, "") + "?text=" + encodeURIComponent(txt), "_blank"); };

  /* Un clic en cualquier [data-md] llama a la acción con ese nombre */
  const A = {};
  document.addEventListener("click", function (e) {
    const b = e.target.closest("[data-md]"); if (!b) return;
    const p = b.dataset.md.split(":"); if (A[p[0]]) A[p[0]](p[1], p[2], b);
  });

  /* ── Aviso corto arriba de la pantalla ── */
  let reloj = null;
  function aviso(txt, mal) {
    let c = $("#mdAviso"); if (!c) { c = document.createElement("div"); c.id = "mdAviso"; c.setAttribute("role", "status"); document.body.appendChild(c); }
    c.className = mal ? "error-box" : "success-box"; c.textContent = txt; c.style.display = "block";
    clearTimeout(reloj); reloj = setTimeout(function () { c.style.display = "none"; }, mal ? 6000 : 3500);
  }
  const fallo = function (e) { aviso(e && e.code === "permission-denied" ? "No se pudo guardar: tu cuenta no tiene permiso para este cambio." : "No se pudo guardar. Revisa tu internet e intenta de nuevo.", true); };

  /* ── Ventana ── */
  let foco = null;
  function cerrar() { const o = $("#mdModal"); if (!o) return; o.remove(); document.body.style.overflow = ""; if (foco && foco.isConnected) foco.focus(); }
  function abrir(titulo, html, ancha) {
    cerrar(); foco = document.activeElement;
    const o = document.createElement("div"); o.className = "md-modal md"; o.id = "mdModal";
    o.innerHTML = '<div class="md-hoja' + (ancha ? " ancha" : "") + '" role="dialog" aria-modal="true" aria-label="' + esc(titulo) + '"><div class="md-hoja-cab"><h3>' + esc(titulo) + '</h3><button type="button" class="md-x" data-md="cerrar" aria-label="Cerrar">' + ico("xmark") + '</button></div><div class="md-hoja-cuerpo">' + html + "</div></div>";
    // Con una firma o un formulario a medias, tocar afuera no lo borra.
    o.addEventListener("pointerdown", function (e) { if (e.target === o && !$("form,.md-pad", o)) cerrar(); });
    document.body.appendChild(o); document.body.style.overflow = "hidden"; $(".md-x", o).focus();
  }
  A.cerrar = cerrar;
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") cerrar(); });

  /* ── Firma: con el dedo o con una foto ── */
  function limpiarFoto(file) {
    return new Promise(function (ok, mal) {
      const img = new Image(); img.onerror = function () { URL.revokeObjectURL(img.src); mal(); };
      img.onload = function () {
        const r = Math.min(1, 700 / Math.max(img.width, img.height)), w = Math.max(1, Math.round(img.width * r)), h = Math.max(1, Math.round(img.height * r));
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
    const box = $(".md-pad", raiz), cv = $("canvas", box), x = cv.getContext("2d"), d = Math.min(2, window.devicePixelRatio || 1), r = cv.getBoundingClientRect(); let hay = false, u = null;
    cv.width = r.width * d; cv.height = r.height * d; x.scale(d, d); x.lineWidth = 3; x.lineCap = x.lineJoin = "round"; x.strokeStyle = "#0A2114";
    const pt = function (e) { const q = cv.getBoundingClientRect(); return [e.clientX - q.left, e.clientY - q.top]; }, marca = function (v) { hay = v; box.classList.toggle("lleno", v); box.classList.remove("falta"); };
    cv.onpointerdown = function (e) { u = pt(e); cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = function (e) { if (!u) return; const p = pt(e); x.beginPath(); x.moveTo(u[0], u[1]); x.lineTo(p[0], p[1]); x.stroke(); u = p; marca(true); };
    cv.onpointerup = cv.onpointercancel = function () { u = null; };
    const borra = function () { x.clearRect(0, 0, r.width, r.height); marca(false); }; $("[data-pad]", raiz).onclick = borra;
    $("input[type=file]", raiz).onchange = function () { const f = this.files[0]; this.value = ""; if (f) limpiarFoto(f).then(function (url) { const m = new Image(); m.onload = function () { borra(); const k = Math.min((r.width - 40) / m.width, (r.height - 30) / m.height); x.drawImage(m, (r.width - m.width * k) / 2, (r.height - m.height * k) / 2, m.width * k, m.height * k); marca(true); }; m.src = url; }).catch(function () { aviso("No encontramos una firma en esa foto. Prueba con una sobre papel blanco.", true); }); };
    return { img: function () { if (!hay) { box.classList.add("falta"); return null; } return cv.toDataURL(); } };
  }

  /* ── PDF con membrete ── */
  function cargarPdf() {
    if (window.jspdf) return Promise.resolve();
    return new Promise(function (ok, mal) { const s = document.createElement("script"); s.src = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"; s.onload = ok; s.onerror = mal; document.head.appendChild(s); });
  }
  const logos = {};
  function logoPng(url) {
    if (!url) return Promise.resolve(null);
    if (!logos[url]) logos[url] = new Promise(function (ok) {
      const i = new Image(); i.crossOrigin = "anonymous"; i.onerror = function () { ok(null); };
      i.onload = function () { try { const k = Math.min(1, 300 / Math.max(i.width, i.height)), c = document.createElement("canvas"); c.width = i.width * k; c.height = i.height * k; c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); ok(c.toDataURL()); } catch (e) { ok(null); } };
      i.src = url;
    });
    return logos[url];
  }
  function color(v) { const c = temaRgb(getComputedStyle(document.documentElement).getPropertyValue(v)) || (getComputedStyle(document.documentElement).getPropertyValue(v).match(/\d+/g) || []).map(Number); return c.length === 3 ? c : [11, 107, 55]; }
  // logo: imagen del escudo ya convertida (logoPng) o nada; pie: texto de cada hoja.
  function pdf(club, titulo, pie, logo) {
    const doc = new window.jspdf.jsPDF({ unit: "mm", format: "letter" });
    doc.setFillColor.apply(doc, color("--campo")); doc.rect(0, 0, 216, 30, "F"); doc.setFillColor.apply(doc, color("--am")); doc.rect(0, 30, 216, 1.6, "F");
    if (logo) { const q = doc.getImageProperties(logo), z = Math.min(18 / q.width, 20 / q.height); doc.setFillColor(255, 255, 255); doc.roundedRect(16, 4, 20, 22, 3, 3, "F"); doc.addImage(logo, "PNG", 26 - q.width * z / 2, 15 - q.height * z / 2, q.width * z, q.height * z); }
    else dibujarLogoBioFutbol(doc, 18, 5, 14);
    doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.text(String(club.clubNombre || "Club"), 41, 15);
    doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.text(String(club.ciudad || club.clubCiudad || ""), 41, 21.5);
    doc.setTextColor(10, 33, 20); doc.setFont("helvetica", "bold"); doc.setFontSize(17);
    const lt = doc.splitTextToSize(titulo, 180); doc.text(lt, 18, 48);
    doc.setFont("helvetica", "normal"); doc.setFontSize(11);
    const cabe = function (h) { if (o.y + h > 256) { doc.addPage(); o.y = 24; } };
    const o = { doc: doc, y: 60 + (lt.length - 1) * 7,
      parrafo: function (t) { doc.splitTextToSize(t, 180).forEach(function (l) { cabe(6); doc.text(l, 18, o.y); o.y += 6; }); o.y += 3; },
      fila: function (a, b, f) { cabe(9); doc.setFont("helvetica", f ? "bold" : "normal"); doc.text(a, 18, o.y); doc.text(b, 198, o.y, { align: "right" }); doc.setDrawColor(213, 226, 218); doc.line(18, o.y + 3, 198, o.y + 3); o.y += 9.5; doc.setFont("helvetica", "normal"); },
      // firmas: [{img, nombre, cargo, nota}] de a dos por fila
      firmas: function (l) {
        cabe(50); const y = Math.max(o.y + 28, 205);
        l.forEach(function (f, i) { const x = i ? 122 : 18;
          if (f.img) { const p = doc.getImageProperties(f.img), z = Math.min(62 / p.width, 20 / p.height); doc.addImage(f.img, "PNG", x + (76 - p.width * z) / 2, y - 1 - p.height * z, p.width * z, p.height * z); }
          doc.setDrawColor(10, 33, 20); doc.line(x, y, x + 76, y); doc.setFont("helvetica", "bold"); doc.text(doc.splitTextToSize(f.nombre || "", 76)[0] || "", x, y + 6); doc.setFont("helvetica", "normal"); doc.text(doc.splitTextToSize(f.cargo || "", 76)[0] || "", x, y + 11.5);
          if (f.nota) { doc.setFontSize(8.5); doc.setTextColor(76, 97, 86); doc.text(doc.splitTextToSize(f.nota, 76), x, y + 16.5); doc.setFontSize(11); doc.setTextColor(10, 33, 20); } });
        o.y = y + 24;
      },
      fin: function (n) { const t = doc.getNumberOfPages(); for (let i = 1; i <= t; i++) { doc.setPage(i); doc.setFontSize(9); doc.setTextColor(76, 97, 86); doc.text(pie, 18, 268); if (t > 1) doc.text(i + " de " + t, 198, 268, { align: "right" }); } doc.save(n.normalize("NFD").replace(/[^\w -]/g, "").trim().replace(/\s+/g, "-").toLowerCase() + ".pdf"); } };
    return o;
  }
  // Para las cuentas reales: carga lo que falte y entrega la hoja lista.
  function hacerPdf(club, titulo, pie) { return Promise.all([cargarPdf(), logoPng(club.logoUrl)]).then(function (r) { return pdf(club, titulo, pie, r[1]); }); }

  /* ── Modelos de documento ── */
  const dni = function (s) { return s.documento ? ", con documento " + s.documento + "," : ""; }, cat = function (s, a) { return s.categoria ? a + s.categoria : ""; };
  const TIPOS = {
    excusa: { t: "Excusa para el colegio", d: "Para antes o después de faltar por un partido.", i: "calendar-check", campos: [["fecha", "Día que falta", "date"], ["motivo", "Motivo", "text", "un partido oficial con el equipo"]],
      texto: function (s, o) { return "Señores\n" + (s.colegio || "Institución educativa") + "\n\nCordial saludo. Solicitamos excusar a " + s.nombre + dni(s) + " por su ausencia el " + fechaLarga(o.fecha) + " debido a " + o.motivo + ". Es deportista activo de nuestro club" + cat(s, " en la categoría ") + ".\n\nLa familia se compromete a que se ponga al día con sus deberes. Gracias por apoyar el deporte."; } },
    constancia: { t: "Constancia de deportista", d: "Certifica que entrena en el club. Sirve para becas y trámites.", i: "id-card", campos: [["motivo", "¿Para qué la necesita?", "text", "solicitud de beca escolar"]],
      texto: function (s, o) { return s.nombre + dni(s) + " es deportista activo de nuestro club" + cat(s, " en la categoría ") + ". Entrena con regularidad y participa en los torneos de la temporada.\n\nSe expide para: " + o.motivo + "."; } },
    viaje: { t: "Autorización de viaje", d: "La familia autoriza un viaje con el equipo.", i: "bus", campos: [["lugar", "Destino", "text", "torneo en la ciudad vecina"], ["fecha", "Fecha de salida", "date"]],
      texto: function (s, o) { return "Autorizo a " + s.nombre + dni(s) + " a viajar con la delegación del club a: " + o.lugar + ", con salida el " + fechaLarga(o.fecha) + ".\n\nEntregué al club los datos de salud y un teléfono de contacto que estará disponible durante el viaje."; } },
    normas: { t: "Normas del club", d: "Las aceptan la familia y el deportista.", i: "list-check", campos: [],
      texto: function (s) { return "La familia de " + s.nombre + " conoce y acepta las normas del club:\n\n1. Llegar 10 minutos antes del entrenamiento.\n2. Asistir con el uniforme completo.\n3. Avisar cuando no se pueda asistir.\n4. Respetar a compañeros, rivales, árbitros y entrenadores.\n5. Mantener la mensualidad al día."; } },
    beca: { t: "Convenio de beca", d: "Deja por escrito la ayuda y los compromisos.", i: "handshake", campos: [["ayuda", "Ayuda que da el club", "text", "50% de la mensualidad"]],
      texto: function (s, o) { return "El club otorga a " + s.nombre + cat(s, ", de la categoría ") + ", la siguiente ayuda: " + o.ayuda + ".\n\nA cambio, el deportista se compromete a asistir al menos al 80% de los entrenamientos, mantener buen rendimiento escolar y representar al club con respeto. El convenio se revisa cada seis meses."; } },
    libre: { t: "Carta libre", d: "Tú escribes el texto. Sale con membrete y firmas.", i: "pen", campos: [["titulo", "Título", "text", "Carta de presentación"], ["cuerpo", "Texto", "area", "Presentamos a nuestro deportista, que lleva dos años en el club y se destaca por su disciplina."]],
      texto: function (s, o) { return o.cuerpo; } }
  };
  const campo = function (c, id, valor) { return '<div class="field"><label for="' + id + '">' + c[1] + "</label>" + (c[2] === "area" ? '<textarea id="' + id + '" rows="5" maxlength="3000" required>' + esc(valor) + "</textarea>" : '<input id="' + id + '" type="' + c[2] + '" maxlength="160" required value="' + esc(valor) + '">') + "</div>"; };
  const cajaFirma = function (img, a, b, nota) { return '<div class="md-firma">' + (img ? '<img src="' + esc(img) + '" alt="Firma">' : "<em>Sin firmar</em>") + "<b>" + esc(a) + "</b><span>" + esc(b) + "</span>" + (nota ? "<small>" + esc(nota) + "</small>" : "") + "</div>"; };
  const LOGO = '<svg viewBox="0 0 100 140" aria-hidden="true"><rect x="4" y="4" width="92" height="132" rx="24" fill="#06301A"/><rect x="16" y="26" width="68" height="90" rx="6" fill="#12A150"/><line x1="16" y1="71" x2="84" y2="71" stroke="#fff" stroke-width="3"/><circle cx="50" cy="71" r="15" fill="none" stroke="#fff" stroke-width="3"/></svg>';
  const papel = function (club, fecha, titulo, texto, firmas, ciudad) {
    return '<article class="md-papel"><header>' + (club.logoUrl ? '<img src="' + esc(club.logoUrl) + '" alt="">' : LOGO) + "<div><b>" + esc(club.clubNombre || "Tu club") + "</b><span>" + esc([ciudad || club.ciudad || club.clubCiudad, fechaLarga(fecha)].filter(Boolean).join(", ")) + "</span></div></header><h4>" + esc(titulo) + "</h4>" + texto.split("\n\n").map(function (p) { return "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>"; }).join("") + '<div class="md-firmas">' + firmas + "</div></article>";
  };

  /* ── Documento guardado de un club real ── */
  const firmaClubNota = function (d) { return d.firmaClub ? "Firmado el " + (momento(d.firmaClubFecha) || momento(new Date())) : ""; };
  const firmaFamNota = function (d) { return d.firmaFamilia ? "Firmado el " + (momento(d.firmaFamiliaFecha) || momento(new Date())) + (d.firmaFamiliaModo === "presencial" ? ", en persona" : ", desde su cuenta") : ""; };
  const docPapel = function (club, d) { return papel(club, d.fecha, d.titulo, d.texto, cajaFirma(d.firmaClub, d.firmaClubNombre || club.clubNombre || "Club", d.firmaClubCargo || "Por el club", firmaClubNota(d)) + (d.solo ? "" : cajaFirma(d.firmaFamilia, d.firmaFamiliaNombre || d.acudiente || "Acudiente", "Acudiente", firmaFamNota(d))), d.ciudad); };
  function docPdf(club, d) {
    return hacerPdf(Object.assign({}, club, { ciudad: d.ciudad || club.ciudad }), d.titulo, "Documento firmado en la app de " + (club.clubNombre || "tu club") + " con BioFutbol.").then(function (p) {
      p.parrafo([d.ciudad || club.ciudad || club.clubCiudad, fechaLarga(d.fecha)].filter(Boolean).join(", ")); d.texto.split("\n").forEach(function (t) { if (t) p.parrafo(t); });
      const f = [{ img: d.firmaClub, nombre: d.firmaClubNombre || club.clubNombre || "Club", cargo: d.firmaClubCargo || "Por el club", nota: firmaClubNota(d) }];
      if (!d.solo) f.push({ img: d.firmaFamilia, nombre: d.firmaFamiliaNombre || d.acudiente || "Acudiente", cargo: "Acudiente", nota: firmaFamNota(d) });
      p.firmas(f); p.fin(d.titulo + " " + d.socioNombre);
    }).catch(function () { aviso("No se pudo crear el PDF. Intenta de nuevo.", true); });
  }

  /* ── Informe mensual ── */
  const ASP = [["Actitud", "Ganas, atención y respeto"], ["Técnica", "Pase, control y remate"], ["Trabajo en equipo", "Comparte y apoya a los demás"], ["Condición física", "Resistencia y velocidad"], ["Disciplina", "Puntualidad y uniforme"]], NIV = ["", "Por mejorar", "Bien", "Muy bien", "Excelente"];
  // x: {nombre, categoria, mesTxt, fue, de, pj, g, v:[5], nota}
  const informeHtml = function (x) {
    const pc = x.de ? Math.round(x.fue / x.de * 100) : null, bien = pc !== null && pc >= 80;
    return '<article class="md-informe"><header><div><span>Informe de ' + esc(x.mesTxt) + (x.categoria ? ". " + esc(x.categoria) : "") + "</span><h4>" + (bien ? "¡Un gran mes de " : "El mes de ") + esc(pri(x.nombre)) + (bien ? "!" : "") + "</h4></div>" + (pc === null ? "" : '<div class="md-anillo" style="--p:' + pc + '"><b>' + pc + "%</b></div>") + "</header><dl><div><dt>Entrenamientos</dt><dd>" + (x.de ? x.fue + " de " + x.de : "—") + "</dd></div><div><dt>Partidos del equipo</dt><dd>" + x.pj + "</dd></div><div><dt>Goles</dt><dd>" + x.g + "</dd></div></dl><ul>" + ASP.map(function (a, i) { return "<li><b>" + a[0] + '</b><i class="n' + (+x.v[i] || 0) + '"><u></u><u></u><u></u><u></u></i><span>' + (NIV[x.v[i]] || "") + "</span></li>"; }).join("") + "</ul>" + (x.nota ? "<blockquote>" + esc(x.nota) + "</blockquote>" : "") + "</article>";
  };
  const informeFilas = function (p, x) { if (x.categoria) p.fila("Categoría", x.categoria); if (x.de) p.fila("Entrenamientos", x.fue + " de " + x.de); p.fila("Partidos del equipo", String(x.pj)); p.fila("Goles", String(x.g)); p.y += 5; ASP.forEach(function (a, i) { p.fila(a[0], NIV[x.v[i]] || ""); }); if (x.nota) { p.y += 5; p.parrafo(x.nota); } };
  const informePdf = function (club, x) { return hacerPdf(club, "Informe de " + x.mesTxt + ": " + x.nombre, "Informe de " + (club.clubNombre || "tu club") + " con BioFutbol.").then(function (p) { informeFilas(p, x); p.fin("Informe " + x.mesTxt + " " + x.nombre); }).catch(function () { aviso("No se pudo crear el PDF. Intenta de nuevo.", true); }); };
  const valorarHtml = function (v, nota) { return '<form id="mdVal">' + ASP.map(function (a, i) { return '<fieldset class="md-asp"><legend>' + a[0] + "<span>" + a[1] + "</span></legend><div>" + [1, 2, 3, 4].map(function (n) { return '<label><input type="radio" name="a' + i + '" value="' + n + '" required' + (v[i] === n ? " checked" : "") + "><span>" + NIV[n] + "</span></label>"; }).join("") + "</div></fieldset>"; }).join("") + '<div class="field"><label for="mdNota">Mensaje para la familia (opcional)</label><textarea id="mdNota" rows="3" maxlength="800" placeholder="Qué hizo bien y qué vamos a trabajar">' + esc(nota) + '</textarea></div><button class="btn btn-primary btn-block">Guardar y ver el informe</button></form>'; };
  const leerValor = function (f) { const d = new FormData(f); return { v: ASP.map(function (_, i) { return +d.get("a" + i); }), nota: $("#mdNota").value.trim() }; };

  return { $: $, esc: esc, iso: iso, isoDe: isoDe, fechaLarga: fechaLarga, mesLargo: mesLargo, momento: momento, pri: pri, ini: ini, ico: ico, wa: wa, av: av, cabeza: cabeza, abrirWa: abrirWa, A: A, aviso: aviso, fallo: fallo, abrir: abrir, cerrar: cerrar, limpiarFoto: limpiarFoto, padHtml: padHtml, pad: pad, pdf: pdf, hacerPdf: hacerPdf, TIPOS: TIPOS, campo: campo, cajaFirma: cajaFirma, papel: papel, docPapel: docPapel, docPdf: docPdf, ASP: ASP, NIV: NIV, informeHtml: informeHtml, informeFilas: informeFilas, informePdf: informePdf, valorarHtml: valorarHtml, leerValor: leerValor };
})();
