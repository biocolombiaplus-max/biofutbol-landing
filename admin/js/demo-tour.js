// ── VISITA GUIADA DE LA DEMO ──
// Recorrido paso a paso, ligero y sin librerías externas: cambia de pestaña
// solo, resalta el elemento de cada paso con un "spotlight", y muestra una
// tarjeta con explicación + Anterior/Siguiente/Saltar. Pensado para que
// cualquier interesado entienda la app completa en menos de 2 minutos.

const TOUR_PASOS = [
  { tab: "inicio", selector: "#tab-inicio #heroStats", titulo: "Tu panel, de un vistazo", texto: "Cuántos socios tienes, cuántos partidos van jugados y quién debe — todo lo importante, en la primera pantalla." },
  { tab: "inicio", selector: "#tab-inicio #nextTrainingCard", titulo: "El próximo entrenamiento, imposible de perder", texto: "Brilla solo, respeta los días festivos si tu club así lo maneja, y desde aquí mismo activas la asistencia con un toque." },
  { tab: "inicio", selector: "#tab-inicio .quick-grid", titulo: "Todo tu club, a un toque", texto: "Cada módulo de la app accesible desde el inicio — nadie en tu equipo se pierde buscando dónde hacer algo." },
  { tab: "socios", selector: "#tab-socios #listaSocios", titulo: "Cada jugador, con su estado de pago al día", texto: "Verde, amarillo o rojo: sabes quién está al día y a quién recordarle, sin cuadernos ni Excel." },
  { tab: "profesores", selector: "#tab-profesores #listaProfesores", titulo: "Un acceso propio para cada profesor", texto: "Cada entrenador ve solo sus categorías, toma su propia asistencia y consulta a sus alumnos — sin tocar nada administrativo." },
  { tab: "imagenes", selector: "#tab-imagenes .img-preview-wrap", accion: tourGenerarEjemploPartido, titulo: "Imágenes profesionales en segundos", texto: "Mira: este ejemplo se generó solo, con los datos de tu próximo partido, el escudo y los colores de tu club — listo para WhatsApp e Instagram. Convocatorias, resultados, cumpleaños, torneos... todo así de profesional." },
  { tab: "patrocinadores", selector: "#tab-patrocinadores #listaPatrocinadores", titulo: "Consigue y muestra a tus patrocinadores", texto: "Dale visibilidad a los negocios que apoyan tu escuela — y úsalo para conseguir más aliados." },
  { tab: "entrenamientos", selector: "#tab-entrenamientos #asistenciaCard", titulo: "Asistencia en vivo, sin quitarle tiempo al entrenador", texto: "Se activa con un toque y todos quedan presentes por defecto — el profe solo marca a quien falta." },
  { tab: "fixture", selector: "#tab-fixture #listaPartidos", titulo: "Fixture y resultados, compartibles con un clic", texto: "Programa el partido y envía toda la info a los papás: fecha, hora, cancha, uniforme y hasta el arbitraje." },
  { tab: "tabla", selector: "#tab-tabla #tablaPosiciones", titulo: "Tabla de posiciones siempre actualizada", texto: "Se calcula sola con cada resultado que registras — cero cálculos a mano." },
  { tab: "torneos", selector: "#tab-torneos #listaTorneos", titulo: "Controla cada torneo de principio a fin", texto: "Inscripciones, tarjetas, sanciones y recordatorios de pago — con imágenes que incluyen el logo del torneo." },
  { tab: "informes", selector: "#tab-informes #excSocio", titulo: "Hasta las excusas del colegio, resueltas", texto: "Genera una constancia deportiva profesional en PDF y envíasela al papá o la mamá por WhatsApp en segundos." },
  { tab: "informes", selector: "#tab-informes #nutriTabla", titulo: "El estado nutricional de todo tu club, de un vistazo", texto: "Detecta a tiempo si el peso o la talla de algún deportista pueden estar afectando su rendimiento, con recomendaciones listas para compartir con los padres." },
  { tab: "documentos", selector: "#tab-documentos .md-heroe", titulo: "Documentos que se firman desde el celular", texto: "Excusas, constancias, permisos de viaje y convenios con el escudo del club. Firma el club, firma la familia y queda el PDF." },
  { tab: "nomina", selector: "#tab-nomina .md-heroe", titulo: "La nómina de tu equipo, sin Excel", texto: "Revisas, apruebas y pagas. Cada persona firma su recibo y el gasto queda sumado solo." },
  { tab: "informe", selector: "#tab-informe .md-heroe", titulo: "Un informe que las familias agradecen", texto: "El entrenador valora con cinco toques y la familia recibe asistencia, partidos y un mensaje." },
  { tab: "alineacion", selector: "#tab-alineacion .md-cancha", titulo: "Arma el equipo y envía la convocatoria", texto: "Toca un puesto, elige al jugador y compártela por WhatsApp. El día del partido anotas en vivo." },
  { tab: "miclub", selector: "#tab-miclub #mcLogoBox", accion: function () { abrirConfig("escudo"); }, titulo: "Con tu escudo y tus colores", texto: "Toda la app toma la imagen de tu club, con tu mensualidad y tus datos de pago." },
  { tab: "medida", selector: "#tab-medida .md-menu", titulo: "Y se ajusta a lo que tu club necesita", texto: "Marca las funciones que quieres, cuéntanos cómo trabajas y te armamos la app a la medida." }
];

// Genera automáticamente un ejemplo real de "Próximo partido" (con el
// primer partido pendiente del club de ejemplo) para que el paso de
// imágenes del recorrido muestre un resultado terminado, no solo el
// formulario vacío — vende mucho más así.
function tourGenerarEjemploPartido() {
  const card = document.querySelector('.tpl-card[data-tpl="partido"]');
  if (card && !card.classList.contains("on")) card.click();
  const select = document.getElementById("pImgPartido");
  if (select && select.options.length > 1) {
    select.value = select.options[1].value;
    select.dispatchEvent(new Event("change"));
  }
  const btn = document.getElementById("btnGenerarImagen");
  if (btn) btn.click();
}

let tourPasoActual = -1;
let tourResizeHandler = null;
let tourResizeDebounce = null;

function tourCrearElementos() {
  if (document.getElementById("tourSpotlight")) return;
  const spot = document.createElement("div");
  spot.id = "tourSpotlight";
  spot.className = "tour-spotlight";
  document.body.appendChild(spot);

  const card = document.createElement("div");
  card.id = "tourCard";
  card.className = "tour-card";
  card.innerHTML =
    '<div class="tc-progress"><span class="tc-progress-fill" id="tourProgressFill"></span></div>' +
    '<div class="tc-step" id="tourStepTxt"></div>' +
    '<h4 id="tourTitulo"></h4>' +
    '<p id="tourTexto"></p>' +
    '<div class="tc-actions">' +
    '<button type="button" class="btn btn-ghost btn-sm" id="tourAnterior">Anterior</button>' +
    '<button type="button" class="btn btn-primary btn-sm" id="tourSiguiente">Siguiente</button>' +
    '</div>' +
    '<a href="#" id="tourSaltar" class="tour-saltar">Saltar recorrido</a>';
  document.body.appendChild(card);

  document.getElementById("tourAnterior").addEventListener("click", tourAnterior);
  document.getElementById("tourSiguiente").addEventListener("click", tourSiguiente);
  document.getElementById("tourSaltar").addEventListener("click", function (e) { e.preventDefault(); tourFinalizar(); });
}

function tourIniciar() {
  tourCrearElementos();
  document.getElementById("tourSpotlight").style.display = "block";
  document.getElementById("tourCard").style.display = "block";
  // El botón flotante de Bioagente vive en la misma esquina donde cae la
  // tarjeta del tour en celular y la tapaba (bloqueaba el clic en
  // "Siguiente") — se oculta mientras dura el recorrido.
  var fab = document.getElementById("bioagenteBtn");
  var panel = document.getElementById("bioagentePanel");
  if (fab) fab.style.display = "none";
  if (panel) panel.classList.remove("on");
  tourResizeHandler = function () {
    // Reacomoda la tarjeta si la ventana cambia de tamaño con el tour
    // abierto, con un pequeño "debounce" para no recalcular en cada
    // píxel mientras se arrastra el borde de la ventana.
    clearTimeout(tourResizeDebounce);
    tourResizeDebounce = setTimeout(tourReposicionar, 120);
  };
  window.addEventListener("resize", tourResizeHandler);
  tourMostrarPaso(0);
}

function tourFinalizar() {
  const spot = document.getElementById("tourSpotlight");
  const card = document.getElementById("tourCard");
  if (spot) { spot.style.display = "none"; spot.classList.remove("tour-spot-soft"); }
  if (card) card.style.display = "none";
  var fab = document.getElementById("bioagenteBtn");
  if (fab) fab.style.display = "";
  if (tourResizeHandler) { window.removeEventListener("resize", tourResizeHandler); tourResizeHandler = null; }
  clearTimeout(tourResizeDebounce);
  tourPasoActual = -1;
}

function tourSiguiente() {
  if (tourPasoActual >= TOUR_PASOS.length - 1) { tourFinalizar(); return; }
  tourMostrarPaso(tourPasoActual + 1);
}

function tourAnterior() {
  if (tourPasoActual <= 0) return;
  tourMostrarPaso(tourPasoActual - 1);
}

let tourCambioToken = 0;

// Reinicia la animación de entrada del texto (tourFade) cada vez que
// cambia el contenido, no solo la primera vez que el elemento se crea
// (asignar textContent no reinicia por sí solo una animación CSS).
function tourSetTexto(el, texto) {
  if (!el) return;
  el.style.animation = "none";
  el.textContent = texto;
  void el.offsetWidth; // fuerza reflow para poder reiniciar la animación
  el.style.animation = "";
}

function tourActualizarProgreso(i) {
  const fill = document.getElementById("tourProgressFill");
  if (fill) fill.style.width = (((i + 1) / TOUR_PASOS.length) * 100) + "%";
}

function tourMostrarPaso(i) {
  const miToken = ++tourCambioToken;
  tourPasoActual = i;
  const paso = TOUR_PASOS[i];
  const card = document.getElementById("tourCard");

  // Evita que un clic repetido en "Siguiente"/"Anterior" dispare varias
  // transiciones encimadas (eso era parte de la sensación de que el tour
  // "giraba" sin dejar ver nada): mientras se cambia de paso, se bloquean
  // los botones un instante.
  const btnAnt = document.getElementById("tourAnterior");
  const btnSig = document.getElementById("tourSiguiente");
  btnAnt.disabled = true;
  btnSig.disabled = true;
  if (card) card.classList.add("tc-switching");

  const btnTab = document.querySelector('.tab-btn[data-tab="' + paso.tab + '"]');
  if (btnTab && !btnTab.classList.contains("on")) btnTab.click();

  document.getElementById("tourStepTxt").textContent = "Paso " + (i + 1) + " de " + TOUR_PASOS.length;
  tourSetTexto(document.getElementById("tourTitulo"), paso.titulo);
  tourSetTexto(document.getElementById("tourTexto"), paso.texto);
  btnAnt.style.visibility = i === 0 ? "hidden" : "visible";
  btnSig.textContent = i === TOUR_PASOS.length - 1 ? "Terminar" : "Siguiente";
  tourActualizarProgreso(i);

  if (typeof paso.accion === "function") paso.accion();

  setTimeout(function () {
    if (miToken !== tourCambioToken) return; // el usuario ya avanzó a otro paso
    tourPosicionar(paso, function () {
      if (miToken !== tourCambioToken) return;
      if (card) requestAnimationFrame(function () { card.classList.remove("tc-switching"); });
      btnAnt.disabled = false;
      btnSig.disabled = false;
    });
  }, paso.accion ? 650 : 400);
}

// ¿La tarjeta debe comportarse como "hoja inferior" fija (celular) en vez
// de perseguir al elemento resaltado (PC/tablet)? Mismo punto de corte que
// ya usa el CSS para ese modo (media query de 560px).
function tourEsMovil() {
  return window.matchMedia("(max-width:560px)").matches;
}

function tourPosicionar(paso, alTerminar) {
  const el = document.querySelector(paso.selector);
  if (!el) { if (alTerminar) alTerminar(); return; }
  el.scrollIntoView({ behavior: "smooth", block: "center" });
  setTimeout(function () {
    tourColocar(el);
    if (alTerminar) alTerminar();
  }, 380);
}

// Reacomoda spotlight + tarjeta sin volver a hacer scroll — se usa al
// redimensionar la ventana con el tour abierto (ver tourResizeHandler).
function tourReposicionar() {
  if (tourPasoActual < 0) return;
  const el = document.querySelector(TOUR_PASOS[tourPasoActual].selector);
  if (el) tourColocar(el);
}

function tourColocar(el) {
  const spot = document.getElementById("tourSpotlight");
  const card = document.getElementById("tourCard");
  if (!el || !spot || !card) return;

  const r = el.getBoundingClientRect();
  const pad = 10;
  const spotRect = {
    left: r.left - pad, top: r.top - pad,
    right: r.right + pad, bottom: r.bottom + pad,
    width: r.width + pad * 2, height: r.height + pad * 2
  };
  spot.style.left = spotRect.left + "px";
  spot.style.top = spotRect.top + "px";
  spot.style.width = spotRect.width + "px";
  spot.style.height = spotRect.height + "px";

  if (tourEsMovil()) tourCardModoHoja(card);
  else tourCardModoFlotante(card, spotRect);
}

// Celular: vuelve al patrón de "hoja inferior" fija de siempre (lo define
// el CSS); solo hay que limpiar lo que haya dejado el modo de escritorio.
function tourCardModoHoja(card) {
  card.classList.remove("tc-arrow-up", "tc-arrow-down", "tc-arrow-left", "tc-arrow-right", "tc-fija");
  card.style.top = "";
  card.style.left = "";
  card.style.right = "";
  card.style.bottom = "";
  card.style.transform = "";
  const spot = document.getElementById("tourSpotlight");
  if (spot) spot.classList.remove("tour-spot-soft");
}

// PC/tablet: coloca la tarjeta junto al elemento resaltado (debajo, arriba
// o a un lado — lo primero que quepa entero en la pantalla) para que nunca
// lo tape. Si el elemento es tan alto que no cabe en ningún lado con un
// margen seguro, cae de vuelta a la posición fija centrada abajo, pero
// atenuando un poco el fondo para que la tarjeta se sienta menos "encima"
// del contenido.
function tourCardModoFlotante(card, r) {
  const margen = 18;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const spot = document.getElementById("tourSpotlight");

  card.classList.remove("tc-arrow-up", "tc-arrow-down", "tc-arrow-left", "tc-arrow-right", "tc-fija");
  card.style.right = "auto";
  card.style.transform = "none";

  const anchoCard = card.offsetWidth || 400;
  const altoCard = card.offsetHeight || 170;

  const espacioAbajo = vh - r.bottom - margen;
  const espacioArriba = r.top - margen;
  const espacioDerecha = vw - r.right - margen;
  const espacioIzquierda = r.left - margen;

  let top, left, arrow;

  if (espacioAbajo >= altoCard) {
    top = r.bottom + 14;
    arrow = "tc-arrow-up";
  } else if (espacioArriba >= altoCard) {
    top = r.top - altoCard - 14;
    arrow = "tc-arrow-down";
  } else if (espacioDerecha >= anchoCard) {
    top = Math.max(margen, Math.min(r.top, vh - altoCard - margen));
    left = r.right + 14;
    arrow = "tc-arrow-left";
  } else if (espacioIzquierda >= anchoCard) {
    top = Math.max(margen, Math.min(r.top, vh - altoCard - margen));
    left = r.left - anchoCard - 14;
    arrow = "tc-arrow-right";
  } else {
    // Ningún lado tiene hueco seguro: el elemento ocupa casi toda la
    // pantalla. Respaldo fijo centrado abajo, con el fondo algo más claro.
    card.classList.add("tc-fija");
    card.style.left = "50%";
    card.style.top = "auto";
    card.style.bottom = "22px";
    card.style.transform = "translateX(-50%)";
    if (spot) spot.classList.add("tour-spot-soft");
    return;
  }

  if (spot) spot.classList.remove("tour-spot-soft");

  if (left === undefined) {
    left = r.left + r.width / 2 - anchoCard / 2;
    left = Math.max(margen, Math.min(left, vw - anchoCard - margen));
    const flechaX = Math.max(20, Math.min(r.left + r.width / 2 - left, anchoCard - 20));
    card.style.setProperty("--arrow-pos", flechaX + "px");
  } else {
    const flechaY = Math.max(20, Math.min(r.top + r.height / 2 - top, altoCard - 20));
    card.style.setProperty("--arrow-pos", flechaY + "px");
  }

  left = Math.max(margen, Math.min(left, vw - anchoCard - margen));
  top = Math.max(margen, Math.min(top, vh - altoCard - margen));

  card.style.left = left + "px";
  card.style.top = top + "px";
  card.style.bottom = "auto";
  card.classList.add(arrow);
}

function tourMostrarBienvenida() {
  const div = document.createElement("div");
  div.className = "tour-welcome";
  div.id = "tourWelcome";
  div.innerHTML =
    '<div class="tour-welcome-card">' +
    '<button type="button" class="tour-welcome-close" id="tourBtnCerrar" aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button>' +
    '<h3>Conoce BioFutbol por dentro</h3>' +
    '<p>Este es el panel de un club de ejemplo, <b id="tourClubNombre">' + esc(DEMO_CLUB.clubNombre) + '</b>. Prueba lo que quieras: nada se guarda.</p>' +
    '<div class="tour-pais-picker">' +
    '<label for="tourPaisSelect"><i class="fa-solid fa-earth-americas"></i> ¿De qué país es tu club?</label>' +
    '<select id="tourPaisSelect"></select>' +
    '<small>Cambia la moneda, el indicativo y los medios de pago.</small>' +
    '</div>' +
    '<button type="button" class="btn btn-primary btn-block" id="tourBtnEmpezar"><i class="fa-solid fa-play"></i> Empezar el recorrido</button>' +
    '<button type="button" class="btn btn-ghost btn-block" id="tourBtnExplorar" style="margin-top:10px">Prefiero explorar libremente</button>' +
    '</div>';
  document.body.appendChild(div);

  const selectPais = document.getElementById("tourPaisSelect");
  llenarSelectPaises(selectPais, DEMO_CLUB.clubPais);
  selectPais.addEventListener("change", function () { demoIrAPais(this.value); });

  document.getElementById("tourBtnEmpezar").addEventListener("click", function () {
    div.remove();
    tourIniciar();
  });
  document.getElementById("tourBtnExplorar").addEventListener("click", function () { div.remove(); });
  document.getElementById("tourBtnCerrar").addEventListener("click", function () { div.remove(); });
}
