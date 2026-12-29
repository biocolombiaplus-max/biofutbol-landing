// Informe mensual de cada deportista. El profesor (o el club) valora en cinco
// toques; el club lo publica y la familia lo ve en su panel.
// o: {caja, clienteId, club, socios(), publica}   publica = true solo para el club.
function InformeMes(o) {
  "use strict";
  const $ = MD.$, esc = MD.esc, base = db.collection("clientes").doc(o.clienteId), col = base.collection("informes");
  let mes = MD.iso().slice(0, 7), categoria = "", INF = {}, SES = [], PARTIDOS = [], EQUIPOS = [], corta = null, listo = false;
  const norma = function (t) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); };
  const deportistas = function () { return o.socios().filter(function (s) { return !s.estado || s.estado === "Activo"; }).sort(function (a, b) { return (a.nombre || "").localeCompare(b.nombre || ""); }); };
  const socio = function (id) { return o.socios().find(function (s) { return s.id === id; }); };

  // Lo que ya se registró en el mes: asistencia, partidos de su categoría y goles.
  function datos(s) {
    const ses = SES.filter(function (e) { return e.asistentes && s.id in e.asistentes; }), eq = EQUIPOS.filter(function (e) { return e.categoria && e.categoria === s.categoria; }).map(function (e) { return e.id; });
    const pp = PARTIDOS.filter(function (p) { return p.jugado && p.fecha && MD.isoDe(p.fecha.toDate ? p.fecha.toDate() : new Date(p.fecha)).slice(0, 7) === mes; });
    return { fue: ses.filter(function (e) { return e.asistentes[s.id]; }).length, de: ses.length,
      pj: pp.filter(function (p) { return eq.indexOf(p.local) >= 0 || eq.indexOf(p.visitante) >= 0; }).length,
      g: pp.reduce(function (t, p) { return t + (p.goleadores || []).reduce(function (a, g) { return a + (norma(g.nombre) === norma(s.nombre) ? g.goles || 1 : 0); }, 0); }, 0) };
  }
  // Publicado: lo que quedó guardado. Sin publicar: con los datos al día.
  const vista = function (s) { const x = INF[s.id]; return Object.assign({}, x, x.publicado ? {} : datos(s), { nombre: s.nombre, categoria: s.categoria, mesTxt: MD.mesLargo(mes) }); };

  function pintar() {
    const todos = deportistas(), cats = Array.from(new Set(todos.map(function (s) { return s.categoria; }).filter(Boolean))).sort(function (a, b) { return a.localeCompare(b, "es", { numeric: true }); });
    if (categoria && cats.indexOf(categoria) < 0) categoria = "";
    const l = todos.filter(function (s) { return !categoria || s.categoria === categoria; }), n = l.filter(function (s) { return INF[s.id]; }).length, por = l.filter(function (s) { return INF[s.id] && !INF[s.id].publicado; }).length;
    o.caja.innerHTML = '<div class="md-heroe"><div><span>Informes de ' + MD.mesLargo(mes) + "</span><strong>" + n + " de " + l.length + "</strong><p>" + (!l.length ? "Todavía no hay deportistas activos." : n < l.length ? "Faltan " + (l.length - n) + ". Cada uno son cinco toques." : "Todo el grupo está valorado.") + '</p></div><div class="md-controles"><label>Mes<input type="month" data-inf="mes" max="' + MD.iso().slice(0, 7) + '" value="' + mes + '"></label>' + (cats.length > 1 ? '<label>Categoría<select data-inf="cat"><option value="">Todas</option>' + cats.map(function (c) { return "<option" + (c === categoria ? " selected" : "") + ">" + esc(c) + "</option>"; }).join("") + "</select></label>" : "") + "</div>" +
      (n < l.length ? '<button type="button" class="btn md-am" data-md="valorar">Valorar al siguiente</button>' : "") + (o.publica && por ? '<button type="button" class="btn md-blanco" data-md="pubTodos">Publicar ' + (por === 1 ? "el informe listo" : "los " + por + " listos") + "</button>" : "") + "</div>" +
      '<div class="card md-lista">' + (l.map(function (s) {
        const x = INF[s.id], d = x && x.publicado ? x : datos(s);
        return '<div class="md-item">' + MD.av(s.nombre) + "<div><b>" + esc(s.nombre) + "</b><span>" + (d.de ? "Fue a " + d.fue + " de " + d.de + " entrenamientos" : "Sin asistencia registrada este mes") + "</span></div>" + (x ? '<span class="pill ' + (x.publicado ? "ok" : "warn") + '">' + (x.publicado ? "Publicado" : o.publica ? "Listo para publicar" : "Lo revisa el club") + '</span><button type="button" class="btn btn-ghost btn-sm" data-md="verInf:' + s.id + '">Ver</button>' : '<button type="button" class="btn btn-primary btn-sm" data-md="valorar:' + s.id + '">Valorar</button>') + "</div>";
      }).join("") || '<p class="md-vacio">No hay deportistas activos en esta lista.</p>') + "</div>";
    $("[data-inf=mes]", o.caja).onchange = function () { if (this.value) { mes = this.value; escuchar(); } };
    const c = $("[data-inf=cat]", o.caja); if (c) c.onchange = function () { categoria = this.value; pintar(); };
  }

  function escuchar() {
    if (corta) corta(); INF = {}; SES = []; const m = mes;
    corta = col.where("mes", "==", m).onSnapshot(function (snap) {
      INF = {}; snap.forEach(function (d) { const x = d.data(); if (x.mes === m) INF[x.socioId] = x; });
      if (!listo) { listo = true; if (o.alListo) o.alListo(); } pintar();
    }, function () { if (o.alFallar) o.alFallar(); });
    base.collection("entrenamientos").where("fecha", ">=", m + "-01").where("fecha", "<=", m + "-31").get().then(function (snap) {
      if (m !== mes) return; SES = []; snap.forEach(function (d) { const e = d.data(); if (e.estado === "finalizado" && String(e.fecha).slice(0, 7) === m) SES.push(e); }); if (listo) pintar();
    }).catch(function () {});
  }
  ["partidos", "equipos"].forEach(function (c) { base.collection(c).get().then(function (snap) { const l = []; snap.forEach(function (d) { l.push(Object.assign({ id: d.id }, d.data())); }); if (c === "partidos") PARTIDOS = l; else EQUIPOS = l; if (listo) pintar(); }).catch(function () {}); });

  MD.A.valorar = function (id) {
    const s = id ? socio(id) : deportistas().find(function (x) { return !INF[x.id] && (!categoria || x.categoria === categoria); }); if (!s) return;
    const x = INF[s.id], m = mes;
    MD.abrir("¿Cómo le fue a " + MD.pri(s.nombre) + "?", MD.valorarHtml(x ? x.v : [], x ? x.nota : ""));
    $("#mdVal").onsubmit = function (e) {
      e.preventDefault(); const b = $("button.btn-primary", this); b.disabled = true;
      const doc = Object.assign({ mes: m, socioId: s.id, socioNombre: s.nombre || "", categoria: s.categoria || "", publicado: !!(x && x.publicado), actualizado: firebase.firestore.FieldValue.serverTimestamp() }, x && x.publicado ? { fue: x.fue, de: x.de, pj: x.pj, g: x.g } : datos(s), MD.leerValor(this));
      col.doc(m + "_" + s.id).set(doc).then(function () { INF[s.id] = doc; pintar(); MD.A.verInf(s.id); }).catch(function (err) { b.disabled = false; MD.fallo(err); });
    };
  };
  MD.A.verInf = function (id) {
    const s = socio(id), x = INF[id]; if (!s || !x) return;
    MD.abrir("Informe de " + MD.pri(s.nombre), MD.informeHtml(vista(s)) + '<div class="md-acciones">' + (o.publica && !x.publicado ? '<button type="button" class="btn btn-primary" data-md="pubInf:' + id + '">Publicar en la app de la familia</button>' : "") + (o.publica ? '<button type="button" class="btn btn-ghost" data-md="infPdf:' + id + '">' + MD.ico("file-pdf") + ' Descargar PDF</button><button type="button" class="btn btn-ghost" data-md="infWa:' + id + '">' + MD.wa + " Enviar</button>" : "") + '<button type="button" class="btn btn-ghost" data-md="valorar:' + id + '">Cambiar</button></div>' + (o.publica ? "" : '<p class="md-nota">El club lo revisa y lo publica para la familia.</p>'), true);
  };
  const publicar = function (ids) {
    const b = db.batch(); ids.forEach(function (id) { b.update(col.doc(mes + "_" + id), Object.assign({ publicado: true }, datos(socio(id)))); });
    return b.commit();
  };
  MD.A.pubInf = function (id) { publicar([id]).then(function () { MD.cerrar(); MD.aviso("Publicado. La familia ya lo ve en su panel."); }).catch(MD.fallo); };
  MD.A.pubTodos = function () {
    const ids = deportistas().filter(function (s) { return (!categoria || s.categoria === categoria) && INF[s.id] && !INF[s.id].publicado; }).map(function (s) { return s.id; });
    if (!ids.length || !confirm("Se publicarán " + ids.length + (ids.length === 1 ? " informe" : " informes") + " en el panel de cada familia. ¿Seguimos?")) return;
    publicar(ids.slice(0, 400)).then(function () { MD.aviso("Publicados. Cada familia ya ve el suyo."); }).catch(MD.fallo);
  };
  MD.A.infPdf = function (id) { MD.informePdf(o.club, vista(socio(id))); };
  MD.A.infWa = function (id) { const s = socio(id), x = vista(s); MD.abrirWa("Hola, este es el informe de " + x.mesTxt + " de " + s.nombre + "." + (x.de ? "\nFue a " + x.fue + " de " + x.de + " entrenamientos." : "") + (x.g ? "\nHizo " + x.g + (x.g === 1 ? " gol." : " goles.") : "") + "\n" + MD.ASP.map(function (a, i) { return a[0] + ": " + MD.NIV[x.v[i]]; }).join("\n") + (x.nota ? "\n\n" + x.nota : "") + "\n\n" + (o.club.clubNombre || ""), s.telefono); };
  escuchar();
  return { pintar: function () { if (listo) pintar(); } };
}
