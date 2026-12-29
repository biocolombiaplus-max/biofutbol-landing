// Pestaña "Mi club" de mi-panel.html: documentos para leer y firmar, e
// informe del mes. Se muestra sola cuando la cuenta ya tiene acceso.
function iniciarMiClub(socio, club) {
  "use strict";
  const $ = MD.$, esc = MD.esc, base = db.collection("clientes").doc(socio.clienteId), caja = $("#miClubCaja"), boton = $("#mpTabClub"), ahora = function () { return firebase.firestore.FieldValue.serverTimestamp(); };
  let DOCS = [], INFS = [];
  const falta = function (d) { return !d.solo && !d.firmaFamilia; };
  const estado = function (d) { return falta(d) ? ["warn", "Falta tu firma"] : !d.firmaClub ? ["muted", "Falta que firme el club"] : ["ok", "Listo"]; };
  function pintar() {
    const n = DOCS.filter(falta).length; boton.hidden = false; boton.classList.toggle("alerta", n > 0);
    caja.innerHTML = '<div class="pcard"><h3>' + MD.ico("file-signature") + " Documentos</h3>" + (n ? '<p class="md-p">Tienes ' + (n === 1 ? "un documento" : n + " documentos") + " por leer y firmar.</p>" : "") +
      (DOCS.map(function (d) { const e = estado(d); return '<div class="md-item"><div><b>' + esc(d.titulo) + "</b><span>" + MD.fechaLarga(d.fecha) + '</span></div><span class="pill ' + e[0] + '">' + e[1] + '</span><button type="button" class="btn ' + (falta(d) ? "btn-primary" : "btn-ghost") + ' btn-sm" data-md="verDoc:' + d.id + '">' + (falta(d) ? "Leer y firmar" : "Abrir") + "</button></div>"; }).join("") || '<p class="md-p">Aquí llegan las cartas y permisos que envíe tu club.</p>') +
      '<div class="md-acciones"><button type="button" class="btn btn-ghost" data-md="pedir:excusa">Pedir excusa para el colegio</button><button type="button" class="btn btn-ghost" data-md="pedir:constancia">Pedir constancia</button></div></div>' +
      (INFS.length ? '<div class="pcard md-inf-fam"><h3>' + MD.ico("star") + " Informe del mes</h3>" + MD.informeHtml(dato(INFS[0])) + '<div class="md-acciones"><button type="button" class="btn btn-ghost" data-md="infFam:0">' + MD.ico("file-pdf") + " Descargar PDF</button></div>" + (INFS.length > 1 ? '<h4 class="md-ant">Meses anteriores</h4>' + INFS.slice(1, 13).map(function (x, i) { return '<div class="md-item"><div><b>' + MD.mesLargo(x.mes) + '</b></div><button type="button" class="btn btn-ghost btn-sm" data-md="infFam:' + (i + 1) + '">Descargar PDF</button></div>'; }).join("") : "") + "</div>" : "");
  }
  const dato = function (x) { return Object.assign({}, x, { nombre: socio.nombre, mesTxt: MD.mesLargo(x.mes) }); };
  base.collection("documentos").where("socioId", "==", socio.id).onSnapshot(function (s) {
    DOCS = []; s.forEach(function (d) { DOCS.push(Object.assign({ id: d.id }, d.data())); });
    DOCS.sort(function (a, b) { return falta(b) - falta(a) || (b.fecha || "").localeCompare(a.fecha || ""); }); pintar();
  }, function () { boton.hidden = true; });
  base.collection("informes").where("socioId", "==", socio.id).where("publicado", "==", true).onSnapshot(function (s) {
    INFS = []; s.forEach(function (d) { INFS.push(d.data()); }); INFS.sort(function (a, b) { return b.mes.localeCompare(a.mes); }); if (!boton.hidden) pintar();
  }, function () {});

  const doc = function (id) { return DOCS.find(function (d) { return d.id === id; }); };
  MD.A.verDoc = function (id) {
    const d = doc(id); if (!d) return;
    MD.abrir(d.titulo, MD.docPapel(club, d) + '<div class="md-acciones">' + (falta(d) ? '<button type="button" class="btn btn-primary" data-md="firmarDoc:' + id + '">' + MD.ico("pen-nib") + " Firmar</button>" : "") + '<button type="button" class="btn ' + (falta(d) ? "btn-ghost" : "btn-primary") + '" data-md="docPdf:' + id + '">' + MD.ico("file-pdf") + " Descargar PDF</button></div>", true);
  };
  MD.A.docPdf = function (id) { MD.docPdf(club, doc(id)); };
  MD.A.infFam = function (i) { MD.informePdf(club, dato(INFS[+i])); };
  MD.A.firmarDoc = function (id) {
    const d = doc(id);
    MD.abrir("Firmar: " + d.titulo, '<form id="mdFam"><div class="field"><label for="mdQuien">Tu nombre completo</label><input id="mdQuien" maxlength="80" required autocomplete="name" value="' + esc(d.acudiente || socio.acudiente || "") + '"></div>' + MD.padHtml + '<label class="md-check"><input type="checkbox" required> <span>Leí el documento y estoy de acuerdo.</span></label><button class="btn btn-primary btn-block">Firmar</button></form>');
    const p = MD.pad($("#mdModal"));
    $("#mdFam").onsubmit = function (e) {
      e.preventDefault(); const i = p.img(), b = $("button.btn-primary", this); if (!i) return; b.disabled = true;
      base.collection("documentos").doc(id).update({ firmaFamilia: i, firmaFamiliaNombre: $("#mdQuien").value.trim(), firmaFamiliaFecha: ahora(), firmaFamiliaModo: "app" })
        .then(function () { MD.cerrar(); MD.aviso("Firmado. El club ya lo puede ver."); }).catch(function (x) { b.disabled = false; MD.fallo(x); });
    };
  };
  MD.A.pedir = function (k) {
    const T = MD.TIPOS[k];
    MD.abrir(T.t, '<form id="mdPide">' + T.campos.map(function (c) { return MD.campo(c, "mdD_" + c[0], c[2] === "date" ? MD.iso(1) : c[3]); }).join("") + '<button class="btn btn-primary btn-block">Enviar al club</button></form>');
    $("#mdPide").onsubmit = function (e) {
      e.preventDefault(); const v = {}, b = $("button.btn-primary", this); T.campos.forEach(function (c) { v[c[0]] = $("#mdD_" + c[0]).value.trim(); }); b.disabled = true;
      const r = base.collection("documentos").doc(), solo = k === "constancia";
      r.set({ tipo: k, titulo: T.t, texto: T.texto(socio, v), socioId: socio.id, socioNombre: socio.nombre || "", acudiente: socio.acudiente || "", solo: solo, pidio: true, fecha: MD.iso(), creado: ahora(), firmaClub: null, firmaFamilia: null })
        .then(function () { MD.cerrar(); MD.aviso(solo ? "Pedido enviado. Te aparece aquí cuando el club lo firme." : "Pedido enviado. Ahora fírmalo tú también."); if (!solo && doc(r.id)) MD.A.verDoc(r.id); }).catch(function (x) { b.disabled = false; MD.fallo(x); });
    };
  };
}
