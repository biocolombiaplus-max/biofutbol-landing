// Calendario de partidos: tarjetas con escudos, marcador, goles y tarjetas.
// Lo usan club-panel.html y demo.html, con sus variables PARTIDOS, EQUIPOS,
// SOCIOS y clubActual.

// ── Escudos ── el que subió el club o, si no hay, uno dibujado con sus iniciales.
const ESCUDO_COLORES = [["#12305E", "#C8102E"], ["#6D1230", "#F2B632"], ["#3B1F78", "#FFFFFF"], ["#1C7FC4", "#FFFFFF"], ["#17191F", "#F2B632"], ["#D9480F", "#1B1B1F"], ["#B3131B", "#FFFFFF"], ["#1746A2", "#FFD21E"]];
const ESCUDO_FORMAS = [
  '<path d="M18 0h9v72h-9zM37 0h9v72h-9z"/>',
  '<path d="M32 0h32v72H32z"/>',
  '<path d="M-6 20 50 76l14-14L8 6z"/>',
  '<path d="M0 14h64v9H0zM0 49h64v9H0z"/>'
];
const escudosHechos = {};

function sinTildes(s) { return String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }

// Un equipo es del club si su nombre empieza con el del club ("Unión Tenerife Sub-12").
function esEquipoPropio(nombre) {
  const club = sinTildes(clubActual && clubActual.clubNombre).replace(/\b(f\.?\s?c|c\.?\s?d|club|escuela|academia|de|futbol)\b\.?/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
  return club.length > 2 && sinTildes(nombre).replace(/[^a-z0-9]+/g, " ").indexOf(club) >= 0;
}

function escudoDibujado(nombre, propio) {
  const color = function (c, d) { return /^#[0-9a-f]{6}$/i.test(c || "") ? c : d; };
  let h = 0;
  sinTildes(nombre).split("").forEach(function (l) { h = (h * 31 + l.charCodeAt(0)) >>> 0; });
  const c = propio ? [color(clubActual.colorPrimario, "#18A83A"), color(clubActual.colorSecundario, "#0E7D29")] : ESCUDO_COLORES[h % ESCUDO_COLORES.length];
  const clave = nombre + c.join();
  if (escudosHechos[clave]) return escudosHechos[clave];
  const letras = nombre.replace(/\bsub[- ]?\d+\w*/ig, "").split(/[^\p{L}\p{N}]+/u).filter(function (p) { return p && !/^(de|del|la|las|los|el|y|fc|cd|f|c|club|escuela|deportivo)$/i.test(p); })
    .slice(0, 2).map(function (p) { return p[0]; }).join("").toUpperCase() || "FC";
  const borde = "M32 2 61 11v27c0 17-14 27-29 32C17 65 3 55 3 38V11z";
  const svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 72" width="128" height="144"><clipPath id="e"><path d="' + borde + '"/></clipPath><g clip-path="url(#e)"><path fill="' + c[0] + '" d="M0 0h64v72H0z"/><g fill="' + c[1] + '">' +
    ESCUDO_FORMAS[propio ? 0 : (h >>> 4) % ESCUDO_FORMAS.length] + '</g><path fill="#fff" fill-opacity=".14" d="M0 0h32v72H0z"/></g><path fill="none" stroke="#fff" stroke-width="3.500" stroke-linejoin="round" d="' + borde + '"/>' +
    '<text x="32" y="44" text-anchor="middle" font-family="Archivo,Arial Black,Arial,sans-serif" font-weight="900" font-size="24" fill="#fff" stroke="#0A1511" stroke-width="5" stroke-linejoin="round" paint-order="stroke">' + esc(letras) + '</text></svg>';
  return (escudosHechos[clave] = "data:image/svg+xml," + encodeURIComponent(svg));
}

function escudoEquipo(e) {
  if (!e) return escudoDibujado("—", false);
  const propio = esEquipoPropio(e.nombre);
  return e.logoUrl || (propio && clubActual.logoUrl) || escudoDibujado(e.nombre || "—", propio);
}
function escudoImg(id, clase) {
  return '<img class="' + clase + '" src="' + esc(escudoEquipo(EQUIPOS.find(function (x) { return x.id === id; }))) + '" alt="">';
}

// ── Tarjetas ──
let partidoAbierto = { id: null, panel: "" }; // panel: "marcador" o "eventos"

function abrirPanelPartido(id, panel) {
  partidoAbierto = partidoAbierto.id === id && partidoAbierto.panel === panel ? { id: null, panel: "" } : { id: id, panel: panel };
  pintarPartidos();
}

function fechaPartido(p) { return p.fecha ? (p.fecha.toDate ? p.fecha.toDate() : new Date(p.fecha)) : null; }

function estadoPartido(p) {
  if (p.jugado) return { texto: "Final", clase: "" };
  const f = fechaPartido(p);
  if (!f) return { texto: "Por definir", clase: "" };
  const dias = Math.round((new Date(f).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400000);
  if (dias < 0) return { texto: "Falta el resultado", clase: " aviso" };
  return { texto: dias === 0 ? "Hoy" : dias === 1 ? "Mañana" : "En " + dias + " días", clase: dias < 2 ? " aviso" : "" };
}

function equipoTarjeta(id) {
  const nombre = nombreEquipo(id), m = nombre.match(/^(.+?)[\s-]+(sub[- ]?\d+\w*)$/i);
  return '<div class="pt-eq">' + escudoImg(id, "pt-escudo") + '<b>' + esc(m ? m[1] : nombre) + '</b>' + (m ? '<small>' + esc(m[2]) + '</small>' : "") + '</div>';
}

// Una fila por jugador: escudo de su equipo (el mismo del marcador), nombre y qué hizo.
function eventosPartido(p) {
  const editar = partidoAbierto.id === p.id && partidoAbierto.panel === "eventos";
  const fila = function (x, i, marca, quitar) {
    return '<li>' + escudoImg(x.equipoId, "pt-mini").replace('alt=""', 'alt="' + esc(nombreEquipo(x.equipoId)) + '"') + '<div><b>' + esc(x.nombre) + '</b><small>' + marca + '</small></div>' +
      (editar ? '<button type="button" onclick="' + quitar + "('" + p.id + "'," + i + ')" aria-label="Quitar a ' + esc(x.nombre) + '">Quitar</button>' : "") + '</li>';
  };
  // Primero los del equipo local; el índice es el de la lista guardada.
  const lista = function (l, pintar) {
    return (l || []).map(function (x, i) { return { x: x, i: i }; })
      .sort(function (a, b) { return (a.x.equipoId === p.local ? 0 : 1) - (b.x.equipoId === p.local ? 0 : 1) || a.i - b.i; })
      .map(function (o) { return pintar(o.x, o.i); }).join("");
  };
  const goles = lista(p.goleadores, function (g, i) { const n = g.goles || 1; return fila(g, i, '<i class="fa-solid fa-futbol"></i> ' + n + (n === 1 ? " gol" : " goles"), "quitarGoleador"); });
  const tarjetas = lista(p.tarjetas, function (t, i) { const roja = t.tipo === "roja"; return fila(t, i, '<i class="pt-tj' + (roja ? " roja" : "") + '"></i> Tarjeta ' + (roja ? "roja" : "amarilla"), "quitarTarjeta"); });
  const grupo = function (titulo, filas) { return filas ? '<h5>' + titulo + '</h5><ul>' + filas + '</ul>' : ""; };
  return goles || tarjetas ? '<div class="pt-ev">' + grupo("Goles", goles) + grupo("Tarjetas", tarjetas) + '</div>' : "";
}

function panelMarcador(p) {
  const lado = function (id, campo, valor) {
    return '<div class="pt-paso"><label for="' + campo + '-' + p.id + '">' + esc(nombreEquipo(id)) + '</label><div><button type="button" onclick="pasoMarcador(\'' + campo + '-' + p.id + '\',-1)" aria-label="Quitar un gol">−</button>' +
      '<input type="number" min="0" max="99" inputmode="numeric" id="' + campo + '-' + p.id + '" value="' + (Number(valor) || 0) + '"><button type="button" onclick="pasoMarcador(\'' + campo + '-' + p.id + '\',1)" aria-label="Sumar un gol">+</button></div></div>';
  };
  return '<div class="pt-panel"><div class="pt-pasos">' + lado(p.local, "gl", p.golesLocal) + lado(p.visitante, "gv", p.golesVisitante) + '</div>' +
    '<button type="button" class="btn btn-primary btn-block" onclick="guardarMarcador(\'' + p.id + '\')">Guardar resultado</button></div>';
}
function pasoMarcador(campo, n) {
  const i = document.getElementById(campo);
  i.value = Math.min(99, Math.max(0, (Number(i.value) || 0) + n));
}
function guardarMarcador(id) {
  const n = ["gl-", "gv-"].map(function (x) { return Number(document.getElementById(x + id).value); });
  if (n.some(function (x) { return !Number.isInteger(x) || x < 0; })) { mostrarError("Ingresa un marcador válido para ambos equipos."); return; }
  const antes = partidoAbierto;
  partidoAbierto = { id: id, panel: "eventos" };
  db.collection("clientes").doc(clubActual.id).collection("partidos").doc(id).update({ golesLocal: n[0], golesVisitante: n[1], jugado: true })
    .then(function () { mostrarExito("Resultado guardado."); })
    .catch(function (err) { partidoAbierto = antes; mostrarError("No se pudo guardar: " + err.message); });
}

function panelEventos(p) {
  const faltan = [[p.local, p.golesLocal], [p.visitante, p.golesVisitante]].map(function (x) {
    const n = (Number(x[1]) || 0) - (p.goleadores || []).reduce(function (a, g) { return a + (g.equipoId === x[0] ? g.goles || 1 : 0); }, 0);
    return n > 0 ? (n === 1 ? "1 gol de " : n + " goles de ") + esc(nombreEquipo(x[0])) : "";
  }).filter(Boolean);
  const op = function (grupo, valor, html, on) { return '<label><input type="radio" name="' + grupo + '-' + p.id + '" value="' + valor + '"' + (on ? " checked" : "") + '><span>' + html + '</span></label>'; };
  const nuestro = !esEquipoPropio(nombreEquipo(p.local)) && esEquipoPropio(nombreEquipo(p.visitante));
  return '<form class="pt-panel" onsubmit="event.preventDefault();agregarEvento(\'' + p.id + '\')"><h5>Agregar gol o tarjeta</h5>' +
    '<div class="pt-op">' + op("ev", "gol", '<i class="fa-solid fa-futbol"></i> Gol', true) + op("ev", "amarilla", '<i class="pt-tj"></i> Amarilla') + op("ev", "roja", '<i class="pt-tj roja"></i> Roja') + '</div>' +
    '<div class="pt-op">' + op("eq", p.local, escudoImg(p.local, "pt-mini") + esc(nombreEquipo(p.local)), !nuestro) + op("eq", p.visitante, escudoImg(p.visitante, "pt-mini") + esc(nombreEquipo(p.visitante)), nuestro) + '</div>' +
    '<div class="pt-nom"><input type="text" id="evNom-' + p.id + '" list="ptJugadores" autocomplete="off" placeholder="Nombre del jugador" aria-label="Nombre del jugador"><button class="btn btn-primary">Agregar</button></div>' +
    (faltan.length ? '<p>Falta anotar ' + faltan.join(" y ") + '.</p>' : "") +
    '<div class="pt-mas"><button type="button" onclick="abrirPanelPartido(\'' + p.id + '\',\'marcador\')">Corregir marcador</button><button type="button" class="borrar" onclick="borrarPartido(\'' + p.id + '\')">Borrar partido</button></div></form>';
}

// Si el jugador ya marcó en este partido, se suma a su línea.
function agregarEvento(id) {
  const p = PARTIDOS.find(function (x) { return x.id === id; });
  const campo = document.getElementById("evNom-" + id), nombre = campo.value.trim();
  if (!p) return;
  if (!nombre) { mostrarError("Escribe el nombre del jugador."); campo.focus(); return; }
  const de = function (g) { return document.querySelector('input[name="' + g + '-' + id + '"]:checked').value; };
  const tipo = de("ev"), equipoId = de("eq"), cambio = {};
  if (tipo === "gol") {
    const goles = (p.goleadores || []).map(function (g) { return Object.assign({}, g); });
    const ya = goles.find(function (g) { return g.equipoId === equipoId && sinTildes(g.nombre) === sinTildes(nombre); });
    if (ya) ya.goles = (ya.goles || 1) + 1; else goles.push({ nombre: nombre, equipoId: equipoId, goles: 1 });
    cambio.goleadores = goles;
  } else {
    cambio.tarjetas = (p.tarjetas || []).concat({ nombre: nombre, equipoId: equipoId, tipo: tipo });
  }
  db.collection("clientes").doc(clubActual.id).collection("partidos").doc(id).update(cambio)
    .then(function () { mostrarExito(tipo === "gol" ? "Gol agregado." : "Tarjeta agregada."); })
    .catch(function (err) { mostrarError("No se pudo agregar: " + err.message); });
}

function compartirResultado(id) {
  const p = PARTIDOS.find(function (x) { return x.id === id; });
  if (!p) return;
  const goles = (p.goleadores || []).map(function (g) { return "⚽ " + g.nombre + (g.goles > 1 ? " x" + g.goles : "") + " (" + nombreEquipo(g.equipoId) + ")"; });
  const texto = "*Resultado final*\n\n*" + nombreEquipo(p.local) + " " + p.golesLocal + " - " + p.golesVisitante + " " + nombreEquipo(p.visitante) + "*\n" +
    [p.fecha ? formatFechaSimple(p.fecha) : "", p.cancha, p.torneoId ? nombreTorneo(p.torneoId) : ""].filter(Boolean).join(" · ") + (goles.length ? "\n\n" + goles.join("\n") : "");
  window.open("https://wa.me/?text=" + encodeURIComponent(texto), "_blank");
  registrarAuditoria("Resultado de partido compartido", clubActual.id, clubActual.clubNombre);
}

function tarjetaPartido(p) {
  const f = fechaPartido(p), est = estadoPartido(p), panel = partidoAbierto.id === p.id ? partidoAbierto.panel : "";
  const torneo = p.torneoId ? nombreTorneo(p.torneoId) : "", gl = Number(p.golesLocal) || 0, gv = Number(p.golesVisitante) || 0;
  const fecha = f ? f.toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" }) : "Sin fecha";
  const boton = function (panelBoton, texto, clase) { return '<button type="button" class="btn ' + clase + ' btn-sm" aria-expanded="' + (panel === panelBoton) + '" onclick="abrirPanelPartido(\'' + p.id + '\',\'' + panelBoton + '\')">' + texto + '</button>'; };
  return '<article class="pt"><div class="pt-campo"><div class="pt-sup"><span>' + esc(fecha.charAt(0).toUpperCase() + fecha.slice(1)) + '</span><b class="pt-est' + est.clase + '">' + est.texto + '</b></div>' +
    '<div class="pt-marc">' + equipoTarjeta(p.local) +
    (p.jugado ? '<div class="pt-num"><span' + (gl < gv ? ' class="menos"' : "") + '>' + gl + '</span><i>-</i><span' + (gv < gl ? ' class="menos"' : "") + '>' + gv + '</span></div>'
      : '<div class="pt-vs"><span>VS</span>' + (p.hora ? '<b>' + formatoHora12(p.hora) + '</b>' : "") + '</div>') +
    equipoTarjeta(p.visitante) + '</div>' +
    (torneo || p.cancha ? '<div class="pt-lugar">' + (torneo ? '<span><i class="fa-solid fa-trophy"></i>' + esc(torneo) + '</span>' : "") + (p.cancha ? '<span><i class="fa-solid fa-location-dot"></i>' + esc(p.cancha) + '</span>' : "") + '</div>' : "") + '</div>' +
    (p.jugado ? eventosPartido(p) : "") +
    (panel === "marcador" ? panelMarcador(p) : panel === "eventos" && p.jugado ? panelEventos(p) : "") +
    '<div class="pt-acc">' + (p.jugado
      ? boton("eventos", panel === "eventos" ? "Listo" : "Goles y tarjetas", "btn-primary") + '<button type="button" class="btn btn-ghost btn-sm" onclick="compartirResultado(\'' + p.id + '\')"><i class="fa-brands fa-whatsapp"></i> Compartir</button>'
      : boton("marcador", panel === "marcador" ? "Cancelar" : "Poner resultado", panel === "marcador" ? "btn-ghost" : "btn-primary") + '<button type="button" class="btn btn-ghost btn-sm" onclick="compartirPartido(\'' + p.id + '\')"><i class="fa-brands fa-whatsapp"></i> Compartir</button>') +
    (p.jugado ? "" : '<button type="button" class="btn btn-ghost btn-sm pt-ico" onclick="borrarPartido(\'' + p.id + '\')" aria-label="Borrar partido" title="Borrar partido"><i class="fa-solid fa-trash"></i></button>') + '</div></article>';
}

function pintarPartidos() {
  const box = document.getElementById("listaPartidos");
  if (!PARTIDOS.length) { box.innerHTML = '<p class="empty">Todavía no has programado partidos.</p>'; return; }
  const orden = function (a, b) { return (fechaPartido(a) || 0) - (fechaPartido(b) || 0); };
  const grupo = function (titulo, l) { return l.length ? '<h4 class="pt-tit">' + titulo + '</h4><div class="pt-lista">' + l.map(tarjetaPartido).join("") + '</div>' : ""; };
  box.innerHTML = grupo("Próximos partidos", PARTIDOS.filter(function (p) { return !p.jugado; }).sort(orden)) +
    grupo("Resultados", PARTIDOS.filter(function (p) { return p.jugado; }).sort(orden).reverse()) +
    '<datalist id="ptJugadores">' + SOCIOS.map(function (s) { return '<option value="' + esc(s.nombre || "") + '">'; }).join("") + '</datalist>';
}
