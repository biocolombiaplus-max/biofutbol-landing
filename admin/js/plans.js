// Precios de BioFutbol. Se cambian en precios.html (superadministrador) y se
// guardan en config/planes; de ahí los toman el registro, el cotizador, el
// contrato, los cobros, el panel del club y la página pública. Los de aquí son
// los de partida, por si todavía no se ha guardado ninguno.
// Valor fijo al mes dentro del rango, implementación gratis y pago anual con
// 2 meses gratis. cop: Colombia. usd: cualquier otro país.
const PLANES = {
  basico: { label: "Básico, hasta 100 deportistas", hasta: 100, cop: 79000, usd: 25 },
  esencial: { label: "Esencial, 101 a 200 deportistas", hasta: 200, cop: 139000, usd: 45 },
  avanzado: { label: "Avanzado, 201 a 400 deportistas", hasta: 400, cop: 240000, usd: 70 },
  premium: { label: "Premium, 401 a 800 deportistas", hasta: 800, cop: 450000, usd: 130 },
  personalizado: { label: "Personalizado, más de 800 deportistas", hasta: Infinity, cop: 0, usd: 0 }
};

// Al llegar los precios guardados se avisa con el evento "precios" para repintar.
function aplicarPrecios(d) {
  Object.keys(PLANES).forEach(function (k) { ["cop", "usd"].forEach(function (m) { const n = d && d[k] && Number(d[k][m]); if (n > 0) PLANES[k][m] = n; }); });
}
try { aplicarPrecios(JSON.parse(localStorage.getItem("bf_precios"))); } catch (e) { /* sin copia guardada */ }
const PRECIOS_LISTOS = Promise.resolve().then(function () { return db.collection("config").doc("planes").get(); }).then(function (doc) {
  if (!doc.exists) return;
  aplicarPrecios(doc.data());
  try { localStorage.setItem("bf_precios", JSON.stringify(doc.data())); } catch (e) { /* navegación privada */ }
  document.dispatchEvent(new Event("precios"));
}).catch(function (err) { console.warn("No se pudieron leer los precios guardados:", err && err.message); });

// Llaves de planes que ya no se venden, para clubes registrados con ellas.
const PLANES_ANTERIORES = {
  hasta100: "basico", "101-200": "esencial", "201-500": "avanzado", mas1000: "premium",
  intl_hasta50: "basico", intl_51_100: "basico", intl_101_200: "esencial", intl_201_500: "avanzado", intl_mas500: "premium"
};

function formatCOP(n) {
  return "$" + Number(n || 0).toLocaleString("es-CO");
}

function esColombiaPais(pais) {
  return !pais || pais === "Colombia";
}

// El plan que corresponde a un número de deportistas.
function planClavePorNumSocios(numSocios) {
  const n = Number(numSocios) || 0;
  return Object.keys(PLANES).find(function (k) { return n <= PLANES[k].hasta; });
}

// La llave del plan de un club. Si tiene un plan que ya no se vende, le
// corresponde el de su número de deportistas.
function planClaveDeClub(c) {
  if (PLANES[c.plan]) return c.plan;
  if (Number(c.numSocios) > 0) return planClavePorNumSocios(c.numSocios);
  return PLANES_ANTERIORES[c.plan] || null;
}

function precioPlan(clave, pais) {
  const p = PLANES[clave];
  return p ? (esColombiaPais(pais) ? p.cop : p.usd) : 0;
}

// $79.000 en Colombia, $25 USD en los demás países.
function formatPrecio(n, pais) {
  return esColombiaPais(pais) ? formatCOP(n) : "$" + Number(n || 0).toLocaleString("es-CO") + " USD";
}

function planPrecioMensualTexto(clave, pais) {
  const n = precioPlan(clave, pais);
  return n ? formatPrecio(n, pais) + " al mes" : "Precio a tu medida";
}

// Un club con precio especial: valor por deportista con un mínimo pautado.
function tienePrecioEspecial(c) {
  return c.planNegociadoActivo !== false && Number(c.deportistasPautados) > 0 && Number(c.valorPorDeportista) > 0;
}

// El precio especial siempre se escribe en pesos; los planes, según el país.
function paisDelPrecio(c) { return tienePrecioEspecial(c) ? "Colombia" : c.clubPais; }

// Lo que paga un club al mes, antes de descuentos por referidos: su precio
// especial, la mensualidad acordada con ese club (precioClub) o el precio del plan.
function mensualidadDeClub(c, deportistas) {
  if (tienePrecioEspecial(c)) return Math.max(Number(c.deportistasPautados), Number(deportistas) || 0) * Number(c.valorPorDeportista);
  const clave = planClaveDeClub(c);
  return clave === "personalizado" ? Number(c.mensualidadPlan) || 0 : Number(c.precioClub) || precioPlan(clave, c.clubPais);
}

function formatFecha(ts) {
  if (!ts) return "—";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" });
}

function diasHasta(ts) {
  if (!ts) return null;
  // "2026-12-29" sola se leería en hora de Londres: en América quedaba un día antes.
  const d = ts.toDate ? ts.toDate() : new Date(/^\d{4}-\d\d-\d\d$/.test(ts) ? ts + "T12:00:00" : ts);
  const hoy = new Date();
  d.setHours(0, 0, 0, 0);
  hoy.setHours(0, 0, 0, 0);
  return Math.round((d - hoy) / 86400000);
}

// Genera un usuario sugerido a partir del nombre del club, ej: "Halcones FC" -> "halcones.fc"
function generarUsuarioApp(nombreClub) {
  const base = (nombreClub || "club")
    .toLowerCase()
    .normalize("NFD").replace(/[̀-ͯ]/g, "") // quita tildes
    .replace(/[^a-z0-9\s]/g, "")
    .trim()
    .replace(/\s+/g, ".");
  const sufijo = Math.floor(100 + Math.random() * 900);
  return (base || "club") + "." + sufijo;
}

// Genera una clave temporal legible, ej: "BF-7K2P9Q"
function generarClaveApp() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return "BF-" + out;
}

// Valor real a cobrarle a un socio: $0 si está becado; si no, su propio
// valor (el admin lo puede dejar distinto a la mensualidad estándar del
// club, por ejemplo con un descuento por hermanos) o, si no tiene uno
// propio, la mensualidad estándar del club.
function valorCobroSocio(socio, club) {
  if (socio && socio.becado) return 0;
  return (socio && socio.pagoValor) || (club && club.pagoMensualidad) || 0;
}

// Devuelve { texto, clase } para pintar el estado de pago de un cliente
function estadoPago(cliente) {
  if (cliente.estado === "pendiente") return { texto: "Registro pendiente", clase: "muted" };
  if (cliente.estado === "inactivo") return { texto: "Inactivo", clase: "muted" };
  const dias = diasHasta(cliente.proximoPago);
  if (dias === null) return { texto: "Sin definir", clase: "muted" };
  if (dias < 0) return { texto: `Vencido hace ${Math.abs(dias)}d`, clase: "bad" };
  if (dias <= 5) return { texto: `Vence en ${dias}d`, clase: "warn" };
  return { texto: `Al día (${dias}d)`, clase: "ok" };
}

// Calcula el siguiente vencimiento al registrar un pago, SIN dejar que un
// pago atrasado corra el ciclo de cobro del cliente: si ya tenía una fecha
// de vencimiento, avanza de 30 en 30 días desde ESA fecha (nunca desde el
// día en que pagó) hasta quedar después de hoy y después del pago — así el
// día de cobro del cliente se mantiene siempre igual, sin importar qué tan
// tarde haya pagado esta vez (incluso si quedó debiendo varios meses). Si
// es su primer pago (todavía no tiene vencimiento), sí arranca desde la
// fecha de este pago.
function calcularProximoPago(proximoPagoActual, fechaPago) {
  const base = proximoPagoActual ? (proximoPagoActual.toDate ? proximoPagoActual.toDate() : new Date(proximoPagoActual)) : null;
  if (!base || isNaN(base.getTime())) {
    const proximo = new Date(fechaPago);
    proximo.setDate(proximo.getDate() + 30);
    return proximo;
  }
  const hoy = new Date();
  const umbral = fechaPago > hoy ? fechaPago : hoy;
  const proximo = new Date(base);
  while (proximo <= umbral) {
    proximo.setDate(proximo.getDate() + 30);
  }
  return proximo;
}
