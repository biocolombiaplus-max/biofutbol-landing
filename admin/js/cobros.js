// Cobros: la lista de deportistas con todos los filtros. Los datos fijos
// (mensualidad, cuentas, recordatorios) viven en Mi club (config-club.js).
const COBRO_ESTADOS = [["todos", "Todos"], ["vencidos", "Vencidos"], ["porvencer", "Por vencer"], ["aldia", "Al día"], ["becados", "Becados"], ["sindefinir", "Sin cobro"]];
const COBRO_FILTROS = {
  categoria: { n: "Categoría", todos: "Todas" }, profesor: { n: "Profesor", todos: "Todos" },
  aviso: { n: "Aviso de cobro", todos: "Todos", op: [["sinhoy", "Sin avisar hoy"], ["hoy", "Avisados hoy"], ["semana", "Sin avisar hace 7 días o más"], ["nunca", "Nunca avisados"]] },
  mora: { n: "Días de mora", todos: "Todos", op: [["30", "1 a 30 días"], ["60", "31 a 60 días"], ["mas", "Más de 60 días"]] },
  contacto: { n: "WhatsApp", todos: "Todos", op: [["si", "Con número"], ["no", "Sin número"]] }
};
const COBRO_ORDEN = [["mora", "Más días de mora"], ["nombre", "Nombre"], ["valor", "Mayor valor"], ["categoria", "Categoría"]];
let cobroF = { estado: "todos", orden: "mora" }, cobroVer = 40;

function cobroProfesores(s) { return PROFESORES.filter(function (p) { return s.categoria && (p.categorias || []).indexOf(s.categoria) !== -1; }); }
function cobroPendiente(s) { const c = categoriaPago(s); return c === "vencidos" || c === "porvencer"; }
function cobroHoy() { return new Date().toISOString().slice(0, 10); }
function cobroPasa(s, sinEstado) {
  const f = cobroF, q = sinTildes(document.getElementById("pagosBuscar").value), u = s.fechaUltimoRecordatorio || "", d = s.pagoProximo ? -diasHasta(s.pagoProximo) : 0, mora = categoriaPago(s) === "vencidos";
  if (q && sinTildes([s.nombre, s.acudiente, s.documento, s.telefono].join(" ")).indexOf(q) === -1) return false;
  if (!sinEstado && f.estado !== "todos" && categoriaPago(s) !== f.estado) return false;
  if (f.categoria && (s.categoria || "-") !== f.categoria) return false;
  if (f.profesor && !(f.profesor === "-" ? !cobroProfesores(s).length : cobroProfesores(s).some(function (p) { return p.id === f.profesor; }))) return false;
  if (f.aviso) { const dias = u ? -diasHasta(u) : null; if (f.aviso === "hoy" ? u !== cobroHoy() : f.aviso === "sinhoy" ? u === cobroHoy() : f.aviso === "nunca" ? !!u : dias !== null && dias < 7) return false; }
  if (f.mora && (!mora || !(f.mora === "30" ? d <= 30 : f.mora === "60" ? d > 30 && d <= 60 : d > 60))) return false;
  if (f.contacto && (f.contacto === "si") !== !!String(s.telefono || "").replace(/\D/g, "")) return false;
  return true;
}
function sinTildes(t) { return String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim(); }
// Lo que está a la vista: los recordatorios en grupo solo van a estos.
function cobroLista() { return SOCIOS.filter(function (s) { return cobroPasa(s); }); }

function pintarResumenPagos() {
  const cont = document.getElementById("pagosResumen"); if (!cont) return;
  const suma = function (l) { return l.reduce(function (t, s) { return t + valorCobroSocio(s, clubActual); }, 0); }, cuantos = function (c) { return SOCIOS.filter(function (s) { return categoriaPago(s) === c; }); }, v = cuantos("vencidos"), pend = cobroLista().filter(cobroPendiente);
  cont.innerHTML = '<div class="md-heroe-top"><div><span>Por cobrar, en mora</span><strong>' + formatMoneda(suma(v), clubActual.moneda) + "</strong><p>" + (v.length ? (v.length === 1 ? "1 deportista vencido" : v.length + " deportistas vencidos") : "Nadie está en mora") + '</p></div><button type="button" class="btn md-blanco" data-cfgir="cobros"><i class="fa-solid fa-gear"></i> <span>Mensualidad y cuentas</span></button></div>' +
    "<dl><div><dt>Total de mensualidades</dt><dd>" + formatMoneda(suma(SOCIOS.filter(function (s) { return !s.becado && s.pagoProximo; })), clubActual.moneda) + "</dd></div><div><dt>Por vencer</dt><dd>" + cuantos("porvencer").length + "</dd></div><div><dt>Avisados hoy</dt><dd>" + SOCIOS.filter(function (s) { return s.fechaUltimoRecordatorio === cobroHoy(); }).length + "</dd></div></dl>";
  const b = document.getElementById("btnColaWhatsapp"); b.disabled = !pend.length;
  b.innerHTML = '<i class="fa-brands fa-whatsapp"></i> ' + (pend.length ? "Enviar " + pend.length + (pend.length === 1 ? " recordatorio" : " recordatorios") : "Sin recordatorios por enviar");
  document.getElementById("cobroAviso").hidden = configCobroLista();
  pintarControlFinanciero();
}

function pintarFiltrosCobro() {
  const cats = Array.from(new Set(SOCIOS.map(function (s) { return s.categoria || "-"; }))).sort(function (a, b) { return a.localeCompare(b, "es", { numeric: true }); });
  COBRO_FILTROS.categoria.op = cats.map(function (c) { return [c, c === "-" ? "Sin categoría" : c]; });
  COBRO_FILTROS.profesor.op = PROFESORES.filter(function (p) { return p.nombre; }).map(function (p) { return [p.id, p.nombre]; }).concat(SOCIOS.some(function (s) { return !cobroProfesores(s).length; }) ? [["-", "Sin profesor"]] : []);
  Object.keys(COBRO_FILTROS).forEach(function (k) { if (cobroF[k] && !COBRO_FILTROS[k].op.some(function (o) { return o[0] === cobroF[k]; })) delete cobroF[k]; });
  const op = function (l, v) { return l.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (o[0] === v ? " selected" : "") + ">" + esc(o[1]) + "</option>"; }).join(""); };
  const html = Object.keys(COBRO_FILTROS).map(function (k) { const f = COBRO_FILTROS[k]; return "<label>" + f.n + '<select data-cobrof="' + k + '"' + (cobroF[k] ? ' class="puesto"' : "") + '><option value="">' + f.todos + "</option>" + op(f.op, cobroF[k]) + "</select></label>"; }).join("") + '<label>Ordenar por<select data-cobrof="orden">' + op(COBRO_ORDEN, cobroF.orden) + "</select></label>";
  const box = document.getElementById("cobroFiltros"); if (box.dataset.html !== html) { const foco = document.activeElement && document.activeElement.dataset.cobrof; box.innerHTML = html; box.dataset.html = html; if (foco) box.querySelector('[data-cobrof="' + foco + '"]').focus(); }
  const activos = Object.keys(COBRO_FILTROS).filter(function (k) { return cobroF[k]; });
  document.getElementById("btnCobroFiltros").innerHTML = '<i class="fa-solid fa-sliders"></i> Filtros' + (activos.length ? " (" + activos.length + ")" : "");
  document.getElementById("cobroPuestos").innerHTML = activos.map(function (k) { return '<button type="button" data-cobroquita="' + k + '" aria-label="Quitar ' + COBRO_FILTROS[k].n + '">' + esc(COBRO_FILTROS[k].op.find(function (o) { return o[0] === cobroF[k]; })[1]) + ' <i class="fa-solid fa-xmark"></i></button>'; }).join("") + (activos.length ? '<button type="button" class="todo" data-cobroquita="">Quitar filtros</button>' : "");
  const sin = SOCIOS.filter(function (s) { return cobroPasa(s, true); });
  document.getElementById("cobroEstados").innerHTML = COBRO_ESTADOS.map(function (e) { const n = e[0] === "todos" ? sin.length : sin.filter(function (s) { return categoriaPago(s) === e[0]; }).length; return e[0] === "sindefinir" && !n && cobroF.estado !== e[0] ? "" : '<button type="button" data-cobroestado="' + e[0] + '" aria-pressed="' + (cobroF.estado === e[0]) + '">' + e[1] + " " + n + "</button>"; }).join("");
}

function filaPago(s) {
  const c = categoriaPago(s), ep = estadoPagoSocioCrm(s), valor = valorCobroSocio(s, clubActual), profes = cobroProfesores(s).map(function (p) { return p.nombre; }).join(", "), b = function (f, i, t, cl) { return '<button type="button"' + (/correo/.test(cl) ? ' aria-label="Enviar por correo"' : "") + ' class="btn ' + (cl || "btn-ghost") + ' btn-sm" onclick="' + f + "('" + s.id + '\',this)"><i class="' + i + '"></i> ' + t + "</button>"; }, W = "fa-brands fa-whatsapp", url = "socio.html?cliente=" + clubActual.id + "&id=" + s.id, ficha = '<a class="btn btn-ghost btn-sm ficha" href="' + url + '">Ver ficha</a>';
  const soporte = c === "aldia" && (s.historialPagosSocio || []).length;
  const acciones = cobroPendiente(s) ? b("enviarRecordatorioWhatsapp", W, "Recordar", "btn-primary") + b("abrirModalPagoSocio", "fa-solid fa-check", "Marcar pagado") : soporte ? b("enviarSoporteWhatsapp", W, "Enviar recibo") : "";
  const mas = (cobroPendiente(s) && s.correo ? b("enviarRecordatorioCorreoLista", "fa-solid fa-envelope", "<span>Por correo</span>", "btn-ghost correo") : "") + (soporte && s.correo ? b("enviarSoporteCorreo", "fa-solid fa-envelope", "<span>Por correo</span>", "btn-ghost correo") : "");
  return '<div class="cobro-fila"><img src="' + esc(s.fotoUrl || avatarJerseyDataUrl(clubActual, s.camiseta)) + '" alt="" loading="lazy"><div class="cobro-quien"><a href="' + url + '">' + esc(s.nombre || "Sin nombre") + "</a><span>" + esc([s.categoria || "Sin categoría", profes && "Prof. " + profes].filter(Boolean).join(", ")) + (s.fechaUltimoRecordatorio === cobroHoy() ? ". <em>Avisado hoy</em>" : "") + '</span></div><div class="cobro-cuanto">' + (valor && !s.becado ? "<b>" + formatMoneda(valor, clubActual.moneda) + "</b>" : "") + '<span class="pill ' + ep.clase + '">' + ep.texto.replace(/(\d+)d\b/, "$1 días").replace(/^Vencido hace 1 días/, "Vencido hace 1 día").replace("Vence en 0 días", "Vence hoy").replace("Vence en 1 días", "Vence mañana") + '</span></div><div class="cobro-botones">' + acciones + mas + ficha + "</div></div>";
}

function pintarListaPagos() {
  const box = document.getElementById("listaPagos"); if (!box) return;
  pintarFiltrosCobro(); pintarResumenPagos();
  const l = cobroLista(), nom = function (a, b) { return (a.nombre || "").localeCompare(b.nombre || ""); }, dias = function (s) { return s.becado || !s.pagoProximo ? 9999 : diasHasta(s.pagoProximo); }, val = function (s) { return s.becado ? 0 : valorCobroSocio(s, clubActual); };
  l.sort({ nombre: nom, valor: function (a, b) { return val(b) - val(a) || nom(a, b); }, categoria: function (a, b) { return (a.categoria || "zz").localeCompare(b.categoria || "zz", "es", { numeric: true }) || nom(a, b); }, mora: function (a, b) { return dias(a) - dias(b) || nom(a, b); } }[cobroF.orden]);
  const p = l.filter(cobroPendiente), t = p.reduce(function (x, s) { return x + valorCobroSocio(s, clubActual); }, 0);
  document.getElementById("cobroCuenta").innerHTML = "<b>" + l.length + (l.length === 1 ? " deportista" : " deportistas") + "</b>" + (t ? ", " + formatMoneda(t, clubActual.moneda) + " por cobrar" : "");
  box.innerHTML = l.slice(0, cobroVer).map(filaPago).join("") + (l.length > cobroVer ? '<button type="button" class="btn btn-ghost btn-block" id="btnCobroMas">Ver ' + Math.min(40, l.length - cobroVer) + " más</button>" : "") || '<div class="md-vacio"><p>' + (SOCIOS.length ? "Ningún deportista cumple esos filtros." : "Todavía no tienes deportistas. Agrégalos en Socios.") + "</p>" + (SOCIOS.length ? '<button type="button" class="btn btn-ghost btn-sm" data-cobroquita="">Quitar filtros</button>' : "") + "</div>";
}

document.addEventListener("change", function (e) { const k = e.target.dataset && e.target.dataset.cobrof; if (!k) return; if (e.target.value) cobroF[k] = e.target.value; else delete cobroF[k]; cobroVer = 40; pintarListaPagos(); });
document.addEventListener("input", function (e) { if (e.target.id === "pagosBuscar") { cobroVer = 40; pintarListaPagos(); } });
document.addEventListener("click", function (e) {
  const b = e.target.closest("[data-cobroestado],[data-cobroquita],#btnCobroMas,#btnCobroFiltros"); if (!b) return;
  if (b.id === "btnCobroFiltros") { const c = document.getElementById("cobroFiltros"), on = c.classList.toggle("abierto"); b.setAttribute("aria-expanded", on); return; }
  if (b.id === "btnCobroMas") cobroVer += 40;
  else if (b.dataset.cobroestado) { cobroF.estado = b.dataset.cobroestado; cobroVer = 40; }
  else if (b.dataset.cobroquita) delete cobroF[b.dataset.cobroquita];
  else { cobroF = { estado: "todos", orden: cobroF.orden }; document.getElementById("pagosBuscar").value = ""; }
  pintarListaPagos();
});
