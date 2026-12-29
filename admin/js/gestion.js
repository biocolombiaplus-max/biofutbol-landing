// Documentos con firma, Nómina e Informe mensual en el panel real del club.
// Las pestañas aparecen solas cuando la cuenta ya tiene permiso en Firebase.
function iniciarGestion(club) {
  "use strict";
  const $ = MD.$, esc = MD.esc, ico = MD.ico, A = MD.A, base = db.collection("clientes").doc(club.id);
  const ahora = function () { return firebase.firestore.FieldValue.serverTimestamp(); }, plata = function (v) { return formatMoneda(v, club.moneda || "COP"); };
  const ordenada = function (l) { return l.slice().sort(function (a, b) { return (a.nombre || "").localeCompare(b.nombre || ""); }); };
  const lista = function (snap) { const l = []; snap.forEach(function (d) { l.push(Object.assign({ id: d.id }, d.data())); }); return l; };
  let FIRMA = null, informes = null, activa = false;

  function activar() {
    if (activa) return; activa = true;
    document.querySelectorAll('.tab-group-btn[data-group="gestion"]').forEach(function (b) { b.hidden = false; });
    informes = InformeMes({ caja: $("#infCaja"), clienteId: club.id, club: club, socios: function () { return SOCIOS; }, publica: true });
    $("#tab-informe-mes").insertAdjacentHTML("afterbegin", MD.cabeza("Informe mensual", "Cada familia recibe cómo le fue a su hijo: asistencia, partidos y la mirada del entrenador. Los profesores valoran desde su panel y tú publicas."));
    pintarNomina();
  }
  function pintarInicio() {
    const n = DOCS.filter(function (d) { return !d.firmaClub; }).length;
    $("#mdInicio").innerHTML = '<div class="md-inicio-cab"><h2>Gestión del club</h2>' + (n ? "<span>" + (n === 1 ? "1 documento espera tu firma" : n + " documentos esperan tu firma") + "</span>" : "") + '</div><div class="md-inicio-lista">' +
      [["documentos", "Documentos y firmas", "file-signature"], ["nomina", "Nómina", "money-check-dollar"], ["informe-mes", "Informe mensual", "star"]].map(function (m) { return '<button type="button" data-md="irGestion:' + m[0] + '">' + ico(m[2]) + "<b>" + m[1] + "</b></button>"; }).join("") + "</div>";
  }
  A.irGestion = function (t) { MD.cerrar(); irATab(t); };

  /* ═════ Tu firma guardada ═════ */
  base.collection("privado").doc("firma").onSnapshot(function (d) { FIRMA = d.exists ? d.data() : null; if (activa) pintarDocs(); }, function () {});
  // Pide la firma la primera vez y sigue con lo que se estaba haciendo.
  function conFirma(sigue) {
    if (FIRMA) return sigue(FIRMA);
    editarFirma(sigue);
  }
  function editarFirma(sigue) {
    MD.abrir("Tu firma", '<form id="mdMiFirma"><p class="md-p">La guardas una vez y la usas en documentos y recibos. Solo tu cuenta puede verla y usarla.</p><div class="field"><label for="mdFn">Nombre de quien firma</label><input id="mdFn" maxlength="80" required value="' + esc((FIRMA && FIRMA.nombre) || club.representante || "") + '"></div><div class="field"><label for="mdFc">Cargo</label><input id="mdFc" maxlength="80" required value="' + esc((FIRMA && FIRMA.cargo) || "Representante del club") + '"></div>' + MD.padHtml + '<button class="btn btn-primary btn-block">Guardar mi firma</button></form>');
    const p = MD.pad($("#mdModal"));
    $("#mdMiFirma").onsubmit = function (e) {
      e.preventDefault(); const i = p.img(), b = $("button.btn-primary", this); if (!i) return; b.disabled = true;
      const f = { img: i, nombre: $("#mdFn").value.trim(), cargo: $("#mdFc").value.trim() };
      base.collection("privado").doc("firma").set(f).then(function () { FIRMA = f; MD.cerrar(); MD.aviso("Firma guardada."); if (sigue) sigue(f); }).catch(function (x) { b.disabled = false; MD.fallo(x); });
    };
  }
  A.miFirma = function () { editarFirma(); };

  /* ═════ Documentos ═════ */
  let DOCS = [], ver = "club";
  const estado = function (d) { return !d.firmaClub ? "club" : !d.firmaFamilia && !d.solo ? "familia" : "listo"; };
  const EST = { club: ["warn", "Falta tu firma"], familia: ["muted", "Falta la familia"], listo: ["ok", "Firmado"] };
  const cuantos = function (e) { return DOCS.filter(function (d) { return estado(d) === e; }).length; };
  const doc = function (id) { return DOCS.find(function (d) { return d.id === id; }); }, socioDe = function (d) { return SOCIOS.find(function (s) { return s.id === d.socioId; }) || {}; };
  function pintarDocs() {
    const n = cuantos("club"), l = DOCS.filter(function (d) { return estado(d) === ver; }), f = cuantos("familia");
    $("#tab-documentos").innerHTML = MD.cabeza("Documentos y firmas", "Cartas listas con el escudo del club. Firmas tú, firma la familia desde su celular y queda el PDF.") +
      '<div class="md-heroe"><div><strong>' + (n ? n + " por firmar" : DOCS.length ? "Todo firmado por ti" : "Crea tu primer documento") + "</strong><p>" + (f ? (f === 1 ? "Falta la firma de una familia." : "Faltan las firmas de " + f + " familias.") : DOCS.length ? "No hay pendientes de las familias." : "Elige un modelo, revisa el texto y firma.") + "</p></div>" + (n ? '<button type="button" class="btn md-am" data-md="firmarTodas">' + ico("pen-nib") + (n === 1 ? " Leer y firmar" : " Firmar " + n) + "</button>" : "") + '<button type="button" class="btn md-blanco" data-md="miFirma">' + (FIRMA ? "Cambiar mi firma" : "Guardar mi firma") + "</button></div>" +
      '<h3 class="md-sub">Crear un documento</h3><div class="md-tipos">' + Object.keys(MD.TIPOS).map(function (k) { const T = MD.TIPOS[k]; return '<button type="button" data-md="nuevoDoc:' + k + '">' + ico(T.i) + "<b>" + T.t + "</b><span>" + T.d + "</span></button>"; }).join("") + "</div>" +
      '<h3 class="md-sub">Documentos</h3><div class="md-seg">' + [["club", "Por firmar"], ["familia", "Falta la familia"], ["listo", "Firmados"]].map(function (e) { return '<button type="button" data-md="docVer:' + e[0] + '" aria-pressed="' + (ver === e[0]) + '">' + e[1] + " " + cuantos(e[0]) + "</button>"; }).join("") + '</div><div class="card md-lista">' +
      (l.map(function (d) { const e = EST[estado(d)]; return '<div class="md-item">' + MD.av(d.socioNombre) + "<div><b>" + esc(d.socioNombre) + "</b><span>" + esc(d.titulo) + (d.pidio ? ". Lo pidió la familia" : "") + '</span></div><span class="pill ' + e[0] + '">' + e[1] + '</span><button type="button" class="btn ' + (ver === "club" ? "btn-primary" : "btn-ghost") + ' btn-sm" data-md="verDoc:' + d.id + '">' + (ver === "club" ? "Leer y firmar" : "Abrir") + "</button></div>"; }).join("") || '<p class="md-vacio">No hay documentos en esta lista.</p>') + "</div>";
  }
  A.docVer = function (v) { ver = v; pintarDocs(); };
  A.nuevoDoc = function (k, id) {
    const T = MD.TIPOS[k], S = ordenada(SOCIOS.filter(function (s) { return s.nombre; }));
    if (!S.length) return MD.aviso("Primero agrega un deportista en Socios.", true);
    MD.abrir(T.t, '<form id="mdDoc"><div class="field"><label for="mdDs">Deportista</label><select id="mdDs">' + S.map(function (s) { return '<option value="' + s.id + '"' + (s.id === id ? " selected" : "") + ">" + esc(s.nombre) + (s.categoria ? " (" + esc(s.categoria) + ")" : "") + "</option>"; }).join("") + "</select></div>" + T.campos.map(function (c) { return MD.campo(c, "mdD_" + c[0], c[2] === "date" ? MD.iso(1) : c[3]); }).join("") + '<button class="btn btn-primary btn-block">Revisar el texto</button></form>');
    $("#mdDoc").onsubmit = function (e) {
      e.preventDefault(); const v = {}, s = SOCIOS.find(function (x) { return x.id === $("#mdDs").value; }); T.campos.forEach(function (c) { v[c[0]] = $("#mdD_" + c[0]).value.trim(); });
      const titulo = k === "libre" ? v.titulo : T.t, solo = k === "constancia" || k === "libre";
      MD.abrir("Revisa el texto", '<form id="mdTexto"><div class="field"><label for="mdT">' + esc(titulo) + '</label><textarea id="mdT" rows="11" maxlength="4000" required>' + esc(T.texto(s, v)) + '</textarea><small>Cámbialo si lo necesitas. Después de firmado ya no se puede modificar.</small></div>' + (solo ? "" : '<div class="field"><label for="mdAc">Acudiente que firma</label><input id="mdAc" maxlength="80" value="' + esc(s.acudiente || "") + '" placeholder="Nombre completo"></div>') + '<button class="btn btn-primary btn-block">Crear documento</button></form>');
      $("#mdTexto").onsubmit = function (e2) {
        e2.preventDefault(); const b = $("button.btn-primary", this), r = base.collection("documentos").doc(); b.disabled = true;
        r.set({ tipo: k, titulo: titulo, texto: $("#mdT").value.trim(), socioId: s.id, socioNombre: s.nombre, acudiente: solo ? "" : $("#mdAc").value.trim(), solo: solo, pidio: false, ciudad: club.clubCiudad || "", fecha: MD.iso(), creado: ahora(), firmaClub: null, firmaFamilia: null })
          .then(function () { ver = "club"; pintarDocs(); A.verDoc(r.id); }).catch(function (x) { b.disabled = false; MD.fallo(x); });
      };
    };
  };
  A.verDoc = function (id) {
    const d = doc(id); if (!d) return; const e = estado(d), s = socioDe(d);
    MD.abrir(d.titulo, MD.docPapel(club, d) + '<div class="md-acciones">' + (!d.firmaClub ? '<button type="button" class="btn btn-primary" data-md="firmarDoc:' + id + '">' + ico("pen-nib") + " Firmar por el club</button>" : "") + '<button type="button" class="btn ' + (e === "listo" ? "btn-primary" : "btn-ghost") + '" data-md="docPdf:' + id + '">' + ico("file-pdf") + " Descargar PDF</button>" + (d.solo && !d.firmaClub ? "" : '<button type="button" class="btn btn-ghost" data-md="docWa:' + id + '">' + MD.wa + " Avisar a la familia</button>") + (!d.solo && !d.firmaFamilia ? '<button type="button" class="btn btn-ghost" data-md="firmaPresencial:' + id + '">La familia firma aquí</button>' : "") + '<button type="button" class="btn btn-ghost md-borra" data-md="borrarDoc:' + id + '">Borrar</button></div>' +
      (e === "familia" && !s.authUid ? '<p class="md-nota">Esta familia todavía no tiene cuenta. Créale el acceso en la ficha del socio o usa "La familia firma aquí".</p>' : ""), true);
  };
  const sello = function (f) { return { firmaClub: f.img, firmaClubNombre: f.nombre, firmaClubCargo: f.cargo, firmaClubFecha: ahora() }; };
  A.firmarDoc = function (id) { conFirma(function (f) { base.collection("documentos").doc(id).update(sello(f)).then(function () { registrarAuditoria("Documento firmado por el club", club.id, club.clubNombre); ver = estado(doc(id)); pintarDocs(); A.verDoc(id); MD.aviso("Documento firmado."); }).catch(MD.fallo); }); };
  A.firmarTodas = function () {
    const l = DOCS.filter(function (d) { return !d.firmaClub; }); if (l.length === 1) return A.verDoc(l[0].id);
    conFirma(function (f) {
      MD.abrir("Firmar " + l.length + " documentos", '<p class="md-p">Vas a firmar estos documentos con tu firma guardada:</p><div class="md-lista">' + l.map(function (d) { return '<div class="md-item"><div><b>' + esc(d.socioNombre) + "</b><span>" + esc(d.titulo) + "</span></div></div>"; }).join("") + '</div><div class="md-acciones"><button type="button" class="btn btn-primary" id="mdTodas">Firmar todos</button></div>');
      $("#mdTodas").onclick = function () { this.disabled = true; const b = db.batch(); l.slice(0, 40).forEach(function (d) { b.update(base.collection("documentos").doc(d.id), sello(f)); }); b.commit().then(function () { registrarAuditoria("Documentos firmados por el club", club.id, club.clubNombre); ver = cuantos("familia") ? "familia" : "listo"; pintarDocs(); MD.cerrar(); MD.aviso("Listo. Quedaron firmados."); }).catch(MD.fallo); };
    });
  };
  A.firmaPresencial = function (id) {
    const d = doc(id);
    MD.abrir("Firma de la familia", '<form id="mdPres"><p class="md-p">Entrega el celular o el computador al acudiente para que lea y firme. En el documento quedará como firma en persona.</p><div class="field"><label for="mdQuien">Nombre del acudiente</label><input id="mdQuien" maxlength="80" required value="' + esc(d.acudiente || "") + '"></div>' + MD.padHtml + '<label class="md-check"><input type="checkbox" required> <span>El acudiente leyó el documento y firma en persona.</span></label><button class="btn btn-primary btn-block">Guardar firma</button></form>');
    const p = MD.pad($("#mdModal"));
    $("#mdPres").onsubmit = function (e) { e.preventDefault(); const i = p.img(), b = $("button.btn-primary", this); if (!i) return; b.disabled = true; base.collection("documentos").doc(id).update({ firmaFamilia: i, firmaFamiliaNombre: $("#mdQuien").value.trim(), firmaFamiliaFecha: ahora(), firmaFamiliaModo: "presencial" }).then(function () { ver = estado(doc(id)); pintarDocs(); A.verDoc(id); MD.aviso("Firma guardada."); }).catch(function (x) { b.disabled = false; MD.fallo(x); }); };
  };
  A.docPdf = function (id) { MD.docPdf(club, doc(id)); };
  A.docWa = function (id) { const d = doc(id), s = socioDe(d), link = location.origin + location.pathname.replace(/club-panel\.html$/, "") + "socio-login.html", listo = d.solo || d.firmaFamilia; MD.abrirWa("Hola" + (d.acudiente ? " " + MD.pri(d.acudiente) : "") + ", " + (listo ? "ya está listo este documento de " : "tienes un documento por firmar de ") + d.socioNombre + ": " + d.titulo + ".\n\nEntra a tu panel, pestaña Mi club, " + (listo ? "y descárgalo" : "léelo y fírmalo con el dedo") + ":\n" + link + "\n\n" + (club.clubNombre || ""), s.telefono); };
  A.borrarDoc = function (id) { const d = doc(id); if (!confirm("Se borrará \"" + d.titulo + "\" de " + d.socioNombre + (d.firmaClub || d.firmaFamilia ? ", con sus firmas" : "") + ". No se puede recuperar. ¿Lo borramos?")) return; base.collection("documentos").doc(id).delete().then(function () { registrarAuditoria("Documento borrado", club.id, club.clubNombre); MD.cerrar(); MD.aviso("Documento borrado."); }).catch(MD.fallo); };

  /* ═════ Nómina ═════ */
  // Descuentos, primas y aguinaldos salen de las reglas del país del club.
  const REG = function () { return nominaDePais(club.clubPais); }, prima = function (k) { return REG().primas.find(function (x) { return x.k === k; }); };
  const QUI = { "1": "1.ª quincena", "2": "2.ª quincena", m: "Mes completo" }, perN = function (k) { return QUI[k] || (prima(k) || {}).n || "Pago especial"; };
  let GENTE = [], MESN = MD.iso().slice(0, 7), P = null, NOMS = {}, PAGOS = [], cortes = [], cargo = [false, false];
  const clave = function (p) { return MESN + "-" + (p || P); }, perTxt = function (x) { const k = x ? x.per : P, m = x ? x.mes : MESN; return (x && x.perNombre || perN(k)) + (QUI[k] ? " de " + MD.mesLargo(m) : ". Año " + m.slice(0, 4)); };
  const nom = function () { return NOMS[clave()] || { novedades: {}, aprobada: false }; };
  const pagoDe = function (pid) { return PAGOS.find(function (x) { return x.per === P && x.personaId === pid; }); };
  function liquida(p) {
    return Object.assign({ id: p.id, nombre: p.nombre, cargo: p.cargo || "", vinculo: p.vinculo, telefono: p.telefono || "", mensual: p.mensual }, calcularNomina(REG(), p, P, (nom().novedades || {})[p.id], +MESN.slice(0, 4)));
  }
  // Aprobada: lo que quedó fijado ese día. Sin aprobar: con los sueldos de hoy.
  const filas = function () { return nom().aprobada ? nom().personas || [] : ordenada(GENTE).filter(function (p) { return QUI[P] || p.vinculo === "Empleado"; }).map(liquida); };
  base.collection("nominaPersonas").onSnapshot(function (s) { GENTE = lista(s); pintarNomina(); }, function () {});
  function escucharMes() {
    cortes.forEach(function (f) { f(); }); NOMS = {}; PAGOS = []; cargo = [false, false]; const m = MESN;
    cortes = [base.collection("nominas").where("mes", "==", m).onSnapshot(function (s) { NOMS = {}; lista(s).forEach(function (x) { NOMS[x.id] = x; }); cargo[0] = true; pintarNomina(); }, function () {}),
      base.collection("nominaPagos").where("mes", "==", m).onSnapshot(function (s) { PAGOS = lista(s).filter(function (x) { return x.mes === m; }); cargo[1] = true; pintarNomina(); }, function () {})];
  }
  P = !REG().quincena ? "m" : +MD.iso().slice(8) > 15 ? "2" : "1"; escucharMes();
  const guardaNom = function (x) { const n = nom(); return base.collection("nominas").doc(clave()).set(Object.assign({ mes: MESN, per: P, novedades: n.novedades || {}, aprobada: n.aprobada, personas: n.personas || [] }, x)); };
  function pintarNomina() {
    const caja = $("#tab-nomina"); if (!activa || !cargo[0] || !cargo[1]) return;
    if (!QUI[P] && !prima(P)) P = "m"; // el club cambió de país
    const R = REG(), pr = prima(P), n = nom(), l = filas(), T = l.reduce(function (t, x) { t.n += x.neto; t.b += x.neto + x.aporte + x.adelanto; t.a += x.aporte + x.adelanto; return t; }, { n: 0, b: 0, a: 0 }), pag = l.filter(function (x) { return pagoDe(x.id); }).length, paso = !n.aprobada ? 0 : pag < l.length ? 1 : 2;
    const pais = club.clubPais || "Colombia", grupo = function (t, ks) { return '<optgroup label="' + t + '">' + ks.map(function (k) { return '<option value="' + k + '"' + (k === P ? " selected" : "") + ">" + perN(k) + "</option>"; }).join("") + "</optgroup>"; };
    const cab = MD.cabeza("Nómina", "Paga a tu equipo sin hojas de cálculo. Cada pago deja un recibo firmado y se suma solo en los gastos del club. Los sueldos solo los ve tu cuenta.");
    const nueva = '<button type="button" class="btn btn-ghost btn-sm" data-md="persona">' + ico("plus") + " Agregar persona</button>", falta = PROFESORES.filter(function (p) { return p.nombre && !GENTE.some(function (g) { return g.nombre === p.nombre; }); });
    const traer = falta.length ? '<button type="button" class="btn btn-ghost btn-sm" data-md="traerProfes">Traer mis profesores (' + falta.length + ")</button>" : "";
    if (!GENTE.length && !l.length && !Object.keys(NOMS).length) { caja.innerHTML = cab + '<div class="card md-inicio0"><h3>¿A quién le paga tu club?</h3><p class="md-p">Agrega a tu equipo una sola vez: nombre, cargo y sueldo del mes. Desde ahí la app calcula cada pago.</p><div class="md-acciones">' + traer.replace("btn-ghost btn-sm", "btn-primary") + nueva.replace(" btn-sm", "").replace("btn-ghost", falta.length ? "btn-ghost" : "btn-primary") + "</div></div>"; return; }
    caja.innerHTML = cab + '<div class="md-heroe col"><div class="md-heroe-top"><div><span>Total ' + perTxt() + "</span><strong>" + plata(T.n) + '</strong></div><div class="md-controles"><label>Mes<input id="mdMes" type="month" value="' + MESN + '"></label><label>Periodo<select id="mdPer">' + grupo("Sueldo", ["1", "2", "m"]) + grupo(pais === "Otro" ? "Bonos" : "Primas y bonos de " + pais, R.primas.map(function (x) { return x.k; })) + '</select></label></div></div><ol class="md-pasos">' + ["Revisar", "Aprobar y pagar", "Pagada"].map(function (t, i) { return '<li class="' + (i < paso || paso === 2 ? "si" : i === paso ? "va" : "") + '">' + t + "</li>"; }).join("") + "</ol><dl><div><dt>Pagos</dt><dd>" + plata(T.b) + "</dd></div><div><dt>Descuentos</dt><dd>" + plata(T.a) + "</dd></div><div><dt>Personas pagadas</dt><dd>" + pag + " de " + l.length + "</dd></div></dl>" + (n.aprobada ? (pag ? "" : '<button type="button" class="btn md-blanco" data-md="reabrirNomina">Volver a revisar</button>') : '<button type="button" class="btn md-am" data-md="aprobarNomina">Aprobar nómina</button>') + "</div>" +
      '<div class="md-fila entre md-cabl"><h3 class="md-sub">Cuánto se le paga a cada quien</h3>' + (n.aprobada ? "" : '<div class="md-fila">' + traer + nueva + "</div>") + '</div><div class="card md-lista">' + (l.map(function (x) {
        const p = pagoDe(x.id), nov = [pr && x.meses < pr.de ? x.meses + (x.meses === 1 ? " mes trabajado" : " meses trabajados") : "", x.faltas ? x.faltas + (x.faltas > 1 ? " faltas" : " falta") : "", x.extra ? "bono " + plata(x.extra) : "", x.adelanto ? "adelanto " + plata(x.adelanto) : ""].filter(Boolean).join(", ");
        return '<div class="md-item">' + MD.av(x.nombre) + "<div><b>" + esc(x.nombre) + "</b><span>" + esc(x.cargo || "Sin cargo") + (nov ? ". Tiene " + nov : "") + '</span></div><strong class="md-monto">' + (x.mensual ? plata(x.neto) : "Falta el sueldo") + "</strong>" + (p ? '<button type="button" class="btn btn-ghost btn-sm" data-md="reciboNom:' + p.id + '">Ver recibo</button>' : n.aprobada ? '<button type="button" class="btn btn-primary btn-sm" data-md="pagarNom:' + x.id + '">Pagar</button>' : (x.mensual ? '<button type="button" class="btn btn-ghost btn-sm" data-md="novedad:' + x.id + '">Novedades</button>' : "") + '<button type="button" class="btn btn-ghost btn-sm" data-md="persona:' + x.id + '">Editar</button>') + "</div>";
      }).join("") || '<p class="md-vacio">' + (pr && GENTE.length ? "Este pago es para empleados. Las personas por prestación de servicios no lo reciben." : "Agrega a las personas que trabajan en tu club.") + "</p>") + "</div>" + (pr ? '<p class="md-nota"><b>' + pr.n + ".</b> Se paga hasta el " + pr.hasta + ". " + (pr.libre ? "Escribe el valor en Novedades." : "La calculamos con el sueldo actual. Si alguien no trabajó todo el periodo, cambia sus meses en Novedades.") + "</p>" : "") +
      '<p class="md-nota">Reglas de ' + (pais === "Otro" ? "tu país" : pais) + ": " + (R.txt ? "al empleado se le descuenta " + R.txt + ". " : "") + R.ojo + " La app no calcula lo que aporta el club ni reemplaza la nómina electrónica. Confírmalo con tu contador.</p>";
    $("#mdMes").onchange = function () { if (!this.value) return; const q = prima(P); MESN = q ? this.value.slice(0, 5) + String(q.mes).padStart(2, "0") : this.value; escucharMes(); };
    $("#mdPer").onchange = function () { P = this.value; const q = prima(P); if (q) { MESN = MESN.slice(0, 5) + String(q.mes).padStart(2, "0"); escucharMes(); } else pintarNomina(); };
  }
  A.traerProfes = function () {
    const l = PROFESORES.filter(function (p) { return p.nombre && !GENTE.some(function (g) { return g.nombre === p.nombre; }); }), b = db.batch();
    l.forEach(function (p) { b.set(base.collection("nominaPersonas").doc(), { nombre: p.nombre, cargo: "Entrenador", vinculo: "Honorarios", telefono: p.telefono || "", mensual: 0 }); });
    b.commit().then(function () { MD.aviso("Listo. Ahora ponle el sueldo a cada uno con Editar."); }).catch(MD.fallo);
  };
  A.persona = function (id) {
    const p = GENTE.find(function (x) { return x.id === id; }) || { nombre: "", cargo: "", vinculo: "Honorarios", telefono: "", mensual: "" }, R = REG();
    MD.abrir(id ? "Editar a " + MD.pri(p.nombre) : "Agregar persona", '<form id="mdPer1"><div class="field"><label for="mdPn">Nombre completo</label><input id="mdPn" maxlength="80" required value="' + esc(p.nombre) + '"></div><div class="field"><label for="mdPc">Cargo</label><input id="mdPc" maxlength="80" required placeholder="Entrenador Sub-12" value="' + esc(p.cargo) + '"></div><div class="field"><label for="mdPm">Sueldo del mes completo (' + (club.moneda || "COP") + ')</label><input id="mdPm" type="number" inputmode="numeric" min="1" required value="' + (p.mensual || "") + '"></div><div class="field"><label for="mdPv">¿Cómo está contratado?</label><select id="mdPv"><option value="Honorarios">Prestación de servicios (sin descuento)</option><option value="Empleado"' + (p.vinculo === "Empleado" ? " selected" : "") + '>Empleado (con descuento y primas)</option></select></div><div id="mdEmp"><div class="field"><label for="mdPd">Descuento al empleado, %</label><input id="mdPd" type="number" inputmode="decimal" min="0" max="50" step="any" value="' + (typeof p.desc === "number" ? p.desc : "") + '"><small id="mdPdA"></small></div>' + (R.aux ? '<div class="field"><label for="mdPx">' + R.aux.n + " (" + (club.moneda || "COP") + ')</label><input id="mdPx" type="number" inputmode="numeric" min="0" value="' + (p.aux || "") + '"><small>' + R.aux.ay + "</small></div>" : "") + '</div><div class="field"><label for="mdPt">WhatsApp con indicativo (opcional)</label><input id="mdPt" type="tel" maxlength="20" placeholder="57 300 123 4567" value="' + esc(p.telefono) + '"></div><button class="btn btn-primary btn-block">Guardar</button>' + (id ? '<button type="button" class="btn btn-ghost btn-block md-borra" data-md="quitarPersona:' + id + '">Quitar de la nómina</button>' : "") + "</form>");
    const ver = function () {
      const e = $("#mdPv").value === "Empleado", d = Math.round(R.desc(+$("#mdPm").value || 0) * 100) / 100; $("#mdEmp").hidden = !e;
      $("#mdPd").placeholder = d; $("#mdPdA").textContent = R.txt ? "Déjalo vacío para usar la regla de tu país: " + R.txt + "." : "Escribe el porcentaje de tu país.";
    }; ver(); $("#mdPv").onchange = $("#mdPm").oninput = ver;
    $("#mdPer1").onsubmit = function (e) {
      e.preventDefault(); const b = $("button.btn-primary", this), x = { nombre: $("#mdPn").value.trim(), cargo: $("#mdPc").value.trim(), mensual: Math.round(+$("#mdPm").value) || 0, vinculo: $("#mdPv").value, telefono: $("#mdPt").value.trim() }; if (x.vinculo === "Empleado") { if ($("#mdPd").value !== "") x.desc = +$("#mdPd").value; if ($("#mdPx")) x.aux = Math.round(+$("#mdPx").value) || 0; } b.disabled = true;
      (id ? base.collection("nominaPersonas").doc(id).set(x) : base.collection("nominaPersonas").add(x)).then(function () { MD.cerrar(); MD.aviso("Guardado."); }).catch(function (y) { b.disabled = false; MD.fallo(y); });
    };
  };
  A.quitarPersona = function (id) { const p = GENTE.find(function (x) { return x.id === id; }); if (!confirm("Se quitará a " + p.nombre + " de la nómina. Sus recibos anteriores se conservan. ¿Seguimos?")) return; base.collection("nominaPersonas").doc(id).delete().then(function () { MD.cerrar(); MD.aviso("Listo, ya no aparece en la nómina."); }).catch(MD.fallo); };
  A.novedad = function (id) {
    const p = GENTE.find(function (x) { return x.id === id; }), v = (nom().novedades || {})[id] || {}, tope = P === "m" ? 30 : 15, pr = prima(P), c = function (k, t, x, m) { return '<div class="field"><label for="mdN' + k + '">' + t + '</label><input id="mdN' + k + '" type="number" inputmode="numeric" min="0"' + (m ? ' max="' + m + '"' : "") + ' value="' + (x == null ? 0 : x) + '"></div>'; };
    MD.abrir("Novedades de " + MD.pri(p.nombre), '<form id="mdNov"><p class="md-p">' + perTxt() + "</p>" + (pr ? (pr.libre ? "" : c("m", "Meses trabajados de " + pr.de, v.meses == null ? pr.de : v.meses, pr.de)) + (pr.dias ? c("d", "Días de sueldo que le corresponden", v.diasPrima || pr.dias, 120) : "") : c("f", "Días que faltó", v.faltas, tope)) + c("e", (pr ? (pr.libre ? "Valor del aguinaldo (" : "Valor adicional (") : "Bono o clase extra (") + (club.moneda || "COP") + ")", v.extra) + c("a", "Adelanto por descontar (" + (club.moneda || "COP") + ")", v.adelanto) + '<button class="btn btn-primary btn-block">Guardar</button></form>');
    $("#mdNov").onsubmit = function (e) { e.preventDefault(); const nv = Object.assign({}, nom().novedades), z = function (s) { return Math.max(0, Math.round(+$(s).value) || 0); }; nv[id] = { extra: z("#mdNe"), adelanto: z("#mdNa") }; if (!pr) nv[id].faltas = Math.min(tope, z("#mdNf")); if ($("#mdNm")) nv[id].meses = Math.min(pr.de, z("#mdNm")); if ($("#mdNd")) nv[id].diasPrima = z("#mdNd"); guardaNom({ novedades: nv }).then(function () { MD.cerrar(); }).catch(MD.fallo); };
  };
  A.aprobarNomina = function () {
    const l = filas(), sin = l.filter(function (x) { return !x.mensual; }), neg = l.filter(function (x) { return x.neto <= 0; }), otra = (P === "m" ? ["1", "2"] : QUI[P] ? ["m"] : []).find(function (k) { return NOMS[clave(k)] && NOMS[clave(k)].aprobada; });
    if (!l.length) return MD.aviso("Primero agrega a las personas de tu equipo.", true);
    if (sin.length) return MD.aviso("Falta el sueldo de " + sin.map(function (x) { return MD.pri(x.nombre); }).join(", ") + ".", true);
    if (neg.length) return MD.aviso("A " + MD.pri(neg[0].nombre) + " no le queda nada por pagar. Revisa sus novedades.", true);
    if (otra) return MD.aviso("Ya aprobaste " + QUI[otra] + " de este mes. Así evitamos pagar dos veces los mismos días.", true);
    if (!confirm("Vas a aprobar " + perTxt() + " por " + plata(l.reduce(function (t, x) { return t + x.neto; }, 0)) + " para " + l.length + (l.length === 1 ? " persona" : " personas") + ". ¿Seguimos?")) return;
    guardaNom({ aprobada: true, personas: l }).then(function () { registrarAuditoria("Nómina aprobada", club.id, club.clubNombre); MD.aviso("Nómina aprobada. Ya puedes pagar a cada persona."); }).catch(MD.fallo);
  };
  A.reabrirNomina = function () { guardaNom({ aprobada: false, personas: [] }).catch(MD.fallo); };
  A.pagarNom = function (id) {
    const x = filas().find(function (y) { return y.id === id; }), per = P, mes = MESN;
    conFirma(function (f) {
      MD.abrir("Pagar a " + MD.pri(x.nombre), '<form id="mdPago"><div class="md-total"><span>' + perTxt() + "</span><strong>" + plata(x.neto) + '</strong></div><p class="md-p">La app deja el registro. El dinero lo envías tú como siempre.</p><div class="field"><label for="mdMet">¿Cómo le pagas?</label><select id="mdMet"><option>Transferencia</option><option>' + esc(club.pagoNequiApp || "Nequi") + '</option><option>Efectivo</option></select></div><p class="md-p">' + esc(MD.pri(x.nombre)) + " firma que recibió:</p>" + MD.padHtml + '<label class="md-check"><input type="checkbox" id="mdSin"> <span>No está aquí, registrar el pago sin su firma</span></label><button class="btn btn-primary btn-block">Registrar pago</button></form>');
      const p = MD.pad($("#mdModal"));
      $("#mdPago").onsubmit = function (e) {
        e.preventDefault(); const i = $("#mdSin").checked ? null : p.img(), bt = $("button.btn-primary", this); if (!i && !$("#mdSin").checked) return; bt.disabled = true;
        const b = db.batch(), g = base.collection("gastos").doc(), k = mes + "-" + per + "_" + id, num = "N-" + mes.replace("-", "") + "-" + (per === "m" ? "M" : QUI[per] ? "Q" + per : "P" + per.toUpperCase()) + "-" + String(filas().findIndex(function (y) { return y.id === id; }) + 1).padStart(2, "0"), met = $("#mdMet").value;
        const pago = Object.assign({}, x, { personaId: id, mes: mes, per: per, perNombre: perN(per), num: num, metodo: met, fecha: MD.iso(), firma: i, firmaClub: f.img, firmaClubNombre: f.nombre, firmaClubCargo: f.cargo, gastoId: g.id, creado: ahora() }); delete pago.id;
        b.set(base.collection("nominaPagos").doc(k), pago);
        b.set(g, { concepto: (QUI[per] ? "Nómina: " : perN(per) + ": ") + x.nombre, categoria: "Nómina y honorarios", valor: x.neto, fecha: MD.iso(), notas: perTxt({ per: per, mes: mes }) + ". Recibo " + num, fechaRegistro: ahora() });
        b.commit().then(function () { registrarAuditoria("Pago de nómina registrado", club.id, club.clubNombre); A.reciboNom(k); MD.aviso("Pago registrado y sumado en los gastos."); }).catch(function (y) { bt.disabled = false; MD.fallo(y); });
      };
    });
  };
  const pago = function (k) { return PAGOS.find(function (x) { return x.id === k; }); };
  const renglones = function (x) { return [x.sueldo && [QUI[x.per] ? "Pago por " + x.dias + " días" : x.perNombre, plata(x.sueldo)], x.auxilio && [REG().aux ? REG().aux.n.replace(" del mes", "") : "Auxilio", plata(x.auxilio)], x.adicional && ["Bonificación extraordinaria", plata(x.adicional)], x.extra && [QUI[x.per] ? "Bono o clase extra" : "Valor adicional", plata(x.extra)], x.aporte && ["Descuento del empleado", "-" + plata(x.aporte)], x.adelanto && ["Adelanto", "-" + plata(x.adelanto)]].filter(Boolean); };
  A.reciboNom = function (k) {
    const x = pago(k); if (!x) return;
    MD.abrir("Recibo " + x.num, '<article class="md-papel"><h4>' + esc(x.nombre) + "</h4><p>" + esc(x.cargo) + ". " + perTxt(x) + ". Pagado el " + MD.fechaLarga(x.fecha) + " por " + esc(x.metodo) + '.</p><dl class="md-recibo">' + renglones(x).map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>"; }).join("") + "<div><dt><b>Recibe</b></dt><dd><b>" + plata(x.neto) + '</b></dd></div></dl><div class="md-firmas">' + MD.cajaFirma(x.firmaClub, x.firmaClubNombre, x.firmaClubCargo) + MD.cajaFirma(x.firma, x.nombre, "Recibí conforme") + '</div></article><div class="md-acciones"><button type="button" class="btn btn-primary" data-md="nomPdf:' + k + '">' + ico("file-pdf") + ' Descargar PDF</button><button type="button" class="btn btn-ghost" data-md="nomWa:' + k + '">' + MD.wa + ' Enviar aviso</button><button type="button" class="btn btn-ghost md-borra" data-md="anularPago:' + k + '">Anular pago</button></div>', true);
  };
  A.nomPdf = function (k) {
    const x = pago(k);
    MD.hacerPdf(club, "Recibo de pago " + x.num, "Recibo de " + (club.clubNombre || "tu club") + " con BioFutbol.").then(function (d) { d.parrafo(x.nombre + ", " + x.cargo + ". " + perTxt(x) + ". Pagado el " + MD.fechaLarga(x.fecha) + " por " + x.metodo + "."); d.y += 4; renglones(x).forEach(function (r) { d.fila(r[0], r[1]); }); d.fila("Recibe", plata(x.neto), true); d.firmas([{ img: x.firmaClub, nombre: x.firmaClubNombre, cargo: x.firmaClubCargo }, { img: x.firma, nombre: x.nombre, cargo: "Recibí conforme" }]); d.fin("Recibo " + x.num + " " + x.nombre); }).catch(function () { MD.aviso("No se pudo crear el PDF. Intenta de nuevo.", true); });
  };
  A.nomWa = function (k) { const x = pago(k); MD.abrirWa("Hola " + MD.pri(x.nombre) + ", ya registramos tu pago de " + perTxt(x) + " por " + plata(x.neto) + ". Tu recibo es el " + x.num + ". Gracias por tu trabajo.\n" + (club.clubNombre || ""), x.telefono); };
  A.anularPago = function (k) {
    const x = pago(k); if (!confirm("Se anulará el pago de " + plata(x.neto) + " a " + x.nombre + ": se borran el recibo y el gasto. ¿Seguimos?")) return;
    const b = db.batch(); b.delete(base.collection("nominaPagos").doc(k)); if (x.gastoId) b.delete(base.collection("gastos").doc(x.gastoId));
    b.commit().then(function () { registrarAuditoria("Pago de nómina anulado", club.id, club.clubNombre); MD.cerrar(); MD.aviso("Pago anulado."); }).catch(MD.fallo);
  };

  // Va de último: su primera respuesta enciende todo lo anterior.
  base.collection("documentos").onSnapshot(function (snap) {
    DOCS = lista(snap).sort(function (a, b) { const t = function (d) { return d.creado && d.creado.seconds || 1e12; }; return t(b) - t(a); });
    activar(); pintarDocs(); pintarInicio();
  }, function () { /* todavía sin permiso: las pestañas siguen ocultas */ });

  // Al abrir cada pestaña se pinta con lo último de socios y profesores.
  return { alAbrir: function (t) { if (!activa) return; if (t === "nomina") pintarNomina(); if (t === "informe-mes") informes.pintar(); } };
}
