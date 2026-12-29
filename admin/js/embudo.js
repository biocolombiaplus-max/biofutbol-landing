// ── Embudo de ventas y remarketing por WhatsApp ──
// Junta tres orígenes en una sola lista: quien pidió cotización en la página
// (colección "prospectos"), los clubes que se registraron y no han pagado, y los
// clubes que pagaban y dejaron de hacerlo (estado "inactivo"). La gestión de un
// club registrado vive en prospectos/cli_<id>, nunca en el documento del club,
// porque ese lo puede leer el dueño del club.
const HORA = 3600000, DEMO_URL = "https://biocolombiaplus-max.github.io/biofutbol-landing/admin/demo.html";
const ETAPAS = { nuevo: "Nuevo", seguimiento: "En seguimiento", conversando: "Conversando", propuesta: "Propuesta enviada", perdido: "No compró", ganado: "Cliente" };
const TIPOS = { nuevo: "Pidió cotización", registrado: "Se registró y no ha pagado", volver: "Dejó de pagar" };

// h: horas que hay que esperar después de ese mensaje. g: en qué se apoya.
// Todo lo que prometen es cierto: nada de cupos ni plazos inventados.
const MENSAJES = {
  nuevo: [
    { t: "Bienvenida y demo", g: "Reciprocidad", h: 24, m: "Hola {nombre}, {saludo} ⚽ Gracias por interesarte para {club}.\n\nTe dejo la demo para que la recorras desde tu celular, sin registrarte:\n{demo}\n\nPara darte el valor exacto: ¿cuántos deportistas tienen hoy?" },
    { t: "Una sola pregunta", g: "Compromiso pequeño", h: 48, m: "Hola {nombre}. Una pregunta rápida, respóndeme solo con el número:\n\n¿Qué le quita más tiempo a {club}?\n1. Cobrar las mensualidades\n2. Llevar listas, asistencia y documentos\n3. Responderle a las familias\n\nSegún lo que me digas te muestro cómo se resuelve." },
    { t: "La plata que no entra", g: "Evitar pérdidas", h: 72, m: "{nombre}, haz esta cuenta de un minuto:\n\nFamilias que deben hoy × valor de la mensualidad = lo que *{club}* ya trabajó y no ha recibido.\n\nEntre más pasa el tiempo, más difícil es recuperarlo. En BioFutbol ves quién debe y le recuerdas por WhatsApp con un toque.\n\n¿Cuánto te dio la cuenta?" },
    { t: "Tu club, con tu escudo", g: "Imaginarlo propio", h: 72, m: "{nombre}, imagina abrir el celular y ver la app de *{club}* con tu escudo y tus colores: los equipos, quién vino a entrenar y quién está al día.\n\nY cada familia entrando a esa misma app para ver a su hijo.\n\n¿Me compartes el escudo y te cuento cómo quedaría?" },
    { t: "Lo que ven las familias", g: "Confianza", h: 96, m: "Hola {nombre}. Las familias se quedan donde sienten orden.\n\nCon BioFutbol cada una recibe el recibo de su pago, el horario y un informe mensual de cómo va su deportista. Eso habla bien de {club} sin que tú escribas nada.\n\n¿Quieres que te mande un ejemplo del informe?" },
    { t: "Cuánto cuesta de verdad", g: "Contraste", h: 120, m: "{nombre}, hablemos de precio sin rodeos.\n\nLos planes empiezan en *{precio}* al mes para todo el club, no por deportista.\n\nCompáralo con lo que paga un solo deportista al mes en {club}. Si la app te ayuda a recuperar una o dos mensualidades atrasadas, ya se pagó.\n\n¿Te digo cuál plan te corresponde?" },
    { t: "Empezar sin riesgo", g: "Quitar el miedo", h: 168, m: "Hola {nombre}. Si lo que te frena es amarrarte a algo, aquí eso no pasa:\n\n✅ La implementación es gratis\n✅ No hay contrato de permanencia\n✅ Te explicamos todo en una reunión virtual\n\nPruebas un mes con {club} y decides con hechos. ¿Lo intentamos?" },
    { t: "¿Qué te frena?", g: "Escuchar la objeción", h: 240, m: "{nombre}, quiero entenderte mejor. ¿Qué hace falta para que {club} dé el paso?\n\nA. El precio\nB. El tiempo para montarla\nC. Hablarlo con alguien más\nD. No es el momento\n\nCon la letra me basta, y te respondo con honestidad si te conviene o no." },
    { t: "Dos meses gratis", g: "Ahorro real", h: 336, m: "Hola {nombre}. Un dato que casi nadie nota en la página:\n\nCon el pago anual pagas *10 meses y usas 12*. Son dos meses de {club} sin costo, y te olvidas del cobro todo el año.\n\n¿Te saco la cuenta con el número de deportistas que tienen?" },
    { t: "¿Cierro tu solicitud?", g: "Dejarlo decidir", h: 24, m: "{nombre}, no quiero llenarte de mensajes, así que este es el último.\n\n¿Dejo abierta la solicitud de *{club}* o la cierro por ahora?\n\nSi me respondes \"abierta\", retomamos donde íbamos. Si la cierras, no pasa nada: aquí estaremos cuando lo necesites. Éxitos con el equipo ⚽" }
  ],
  registrado: [
    { t: "Tu registro está listo", g: "Ya empezaste", h: 48, m: "Hola {nombre}, {saludo} ⚽ El registro de *{club}* ya está en nuestro sistema.\n\nSolo falta el primer pago para activar la app con tu escudo y crear los accesos.\n\n¿Te ayudo a dejarla funcionando?" },
    { t: "Estás a un paso", g: "Terminar lo empezado", h: 72, m: "{nombre}, así va {club}:\n\n✅ Registro\n✅ Datos del club\n⬜ Activación\n\nLo más largo ya lo hiciste. ¿Qué medio de pago te queda más fácil y lo terminamos?" },
    { t: "Resolver la duda", g: "Escuchar la objeción", h: 96, m: "Hola {nombre}. Muchas veces el registro queda a medias por una duda sencilla.\n\n¿Cuál es la tuya?\n1. El precio\n2. Cómo se paga\n3. Si es difícil de usar\n\nRespóndeme con el número y lo aclaramos ahora mismo." },
    { t: "Lo que se queda sin cobrar", g: "Evitar pérdidas", h: 120, m: "{nombre}, piensa en las familias de {club} que hoy están atrasadas.\n\nCon la app activa las ves en una sola lista y les recuerdas por WhatsApp con un toque. Mientras tanto, esa plata sigue sin entrar.\n\n¿Activamos y empiezas por ahí?" },
    { t: "Te acompañamos", g: "Quitar el miedo", h: 168, m: "Hola {nombre}. No tienes que montar nada a solas: la implementación es gratis y en una reunión virtual te explicamos la app a ti y a tus entrenadores.\n\nSin contrato de permanencia. ¿Qué día te queda bien para {club}?" },
    { t: "Dos meses gratis", g: "Ahorro real", h: 240, m: "{nombre}, si prefieres pagar una sola vez: con el plan anual pagas *10 meses y usas 12*.\n\n¿Te paso el valor exacto para {club}?" },
    { t: "¿Cierro tu registro?", g: "Dejarlo decidir", h: 24, m: "{nombre}, este es mi último mensaje para no incomodarte.\n\n¿Dejo activo el registro de *{club}* o lo cierro por ahora? Con un \"activo\" o \"cierra\" me basta. Gracias por tu tiempo ⚽" }
  ],
  volver: [
    { t: "¿Qué pasó?", g: "Escuchar primero", h: 72, m: "Hola {nombre}, {saludo}. Te escribo por *{club}*, y no es para cobrarte.\n\nQuiero saber qué pasó: ¿hubo algo de la app que no funcionó como esperabas, o cambió la situación del club?\n\nLo que me cuentes nos sirve para mejorar." },
    { t: "Lo que ya construiste", g: "Cuidar lo propio", h: 120, m: "{nombre}, la información que cargaste de {club} sigue guardada: deportistas, equipos y pagos.\n\nSi vuelves no empiezas de cero, retomas donde quedaste.\n\n¿Te la dejo lista de nuevo?" },
    { t: "Lo nuevo de la app", g: "Curiosidad", h: 168, m: "Hola {nombre}. Desde que {club} dejó de usarla, BioFutbol cambió bastante:\n\n🆕 Firmas y documentos desde el celular\n🆕 Informe mensual para cada familia\n🆕 Crecimiento y nutrición de cada deportista\n🆕 Nómina de entrenadores\n\nMíralo aquí:\n{demo}\n\n¿Cuál le serviría más a tu club?" },
    { t: "¿Fue el precio?", g: "Facilitar el sí", h: 240, m: "{nombre}, si el valor fue el motivo, miremos cuántos deportistas tiene {club} hoy. Puede que te corresponda un plan más económico: empiezan en *{precio}* al mes.\n\n¿Cuántos son ahora?" },
    { t: "Volver es fácil", g: "Quitar el miedo", h: 336, m: "Hola {nombre}. Para que {club} vuelva no hay que instalar ni registrar nada: se confirma el pago y entran con los mismos usuarios. Sin permanencia.\n\n¿Lo activamos para este mes?" },
    { t: "La puerta queda abierta", g: "Dejarlo decidir", h: 24, m: "{nombre}, no te escribo más por ahora. Gracias por el tiempo que {club} estuvo con nosotros.\n\nSi algún día quieres volver, respóndeme este mensaje y lo dejamos funcionando. ¡Éxitos en la cancha! ⚽" }
  ]
};
const RITMOS = { 0.6: "Rápido", 1: "Normal", 1.6: "Tranquilo" };

function ms(t) { return !t ? 0 : t.toMillis ? t.toMillis() : t.toDate ? t.toDate().getTime() : new Date(t).getTime() || 0; }
function soloNumeros(t) { return String(t || "").replace(/\D/g, ""); }
// Paga: tiene pagos y no se le ha pasado al embudo.
function clubPagando(c) { return Array.isArray(c.pagos) && c.pagos.length > 0 && c.estado !== "inactivo"; }

// Arma la lista del embudo. docs: prospectos; clubes: clientes.
// deVentas: la mira una persona de ventas, que no ve los clubes del propietario.
function armarEmbudo(docs, clubes, deVentas) {
  const porId = {}, porTel = {}, lista = [], usados = {}, grupos = {};
  clubes.forEach(function (c) { porId[c.id] = c; const t = soloNumeros(c.repTelefono); if (t && (!porTel[t] || clubPagando(c))) porTel[t] = c; });
  docs.forEach(function (d) {
    const suyo = d.id.indexOf("cli_") === 0 ? d.id.slice(4) : d.clienteId, tel = soloNumeros(d.telefono);
    const c = suyo ? porId[suyo] : porTel[tel];
    if (suyo && !c && (deVentas || d.id.indexOf("cli_") === 0)) return; // el club se borró
    const k = c ? "c" + c.id : tel ? "t" + tel : "d" + d.id;
    (grupos[k] = grupos[k] || { club: c, docs: [] }).docs.push(d);
  });
  clubes.forEach(function (c) { if (!clubPagando(c) && !grupos["c" + c.id]) grupos["c" + c.id] = { club: c, docs: [] }; });
  Object.keys(grupos).forEach(function (k) {
    const g = grupos[k], c = g.club, pide = g.docs.filter(function (d) { return d.id.indexOf("cli_") !== 0; }).sort(function (a, b) { return ms(a.creado) - ms(b.creado); });
    // Manda el que ya se ha trabajado; si ninguno, el más antiguo.
    const d = g.docs.find(function (x) { return x.id.indexOf("cli_") === 0; }) || g.docs.filter(function (x) { return x.etapa; }).sort(function (a, b) { return ms(b.cambio) - ms(a.cambio); })[0] || pide[0] || {};
    const paga = c && clubPagando(c), tipo = !c ? "nuevo" : (c.pagos || []).length ? "volver" : "registrado";
    const otro = (d.tipo || "nuevo") !== tipo && !paga, ultimo = pide.length ? ms(pide[pide.length - 1].creado) : 0;
    let etapa = paga ? "ganado" : d.etapa || (c && c.estado === "inactivo" && tipo === "registrado" ? "perdido" : "nuevo");
    let paso = otro ? 0 : Number(d.paso) || 0, noEscribir = !!d.noEscribir;
    if (!paga && etapa === "ganado") etapa = c ? "nuevo" : "perdido"; // sin club: lo borraron
    if (otro && d.etapa === "perdido") etapa = "nuevo"; // se registró, o pagó y volvió a irse
    // Volvió a pedir cotización después de cerrarse: se reabre.
    const volvio = etapa === "perdido" && ultimo > ms(d.cerradoEl) && ms(d.cerradoEl) > 0;
    if (volvio) { etapa = "nuevo"; noEscribir = false; paso = 0; }
    lista.push({
      id: d.id || "cli_" + c.id, existe: !!d.id, clubId: c ? c.id : "", club: c || null, tipo: tipo, etapa: etapa, paso: paso, noEscribir: noEscribir,
      nombre: (c && c.repNombre) || d.nombre || "", nombreClub: (c && c.clubNombre) || d.club || "Sin nombre", pais: (c && c.clubPais) || d.pais || "Colombia",
      telefono: soloNumeros(d.telefonoNuevo || (c && c.repTelefono) || d.telefono), interes: pide.length ? pide[pide.length - 1].interes || "" : "",
      creado: d.creado ? ms(d.creado) : c ? ms(c.fechaRegistro) : 0, pedidos: pide.length, ultimoPedido: ultimo, volvio: volvio,
      ultimoEnvio: ms(d.ultimoEnvio), bloqueo: ms(d.bloqueadoHasta), proximo: volvio ? 0 : ms(d.proximo), cerradoEl: ms(d.cerradoEl), historial: d.historial || [], doc: d
    });
  });
  return lista;
}

// Qué toca con cada uno: { m, n, total, cuando } o null si no hay nada que enviar.
function loQueSigue(p, ajustes) {
  const s = MENSAJES[p.tipo];
  if (p.etapa === "ganado" || p.etapa === "perdido" || p.noEscribir || !p.telefono || p.paso >= s.length) return null;
  return { m: s[p.paso], n: p.paso + 1, total: s.length, cuando: Math.max(p.bloqueo, p.proximo) };
}
function espera(m, ajustes) { return Math.max(24, Math.round(m.h * (Number(ajustes && ajustes.ritmo) || 1))); }
function textoMensaje(p, paso, ajustes, asesor) {
  const m = MENSAJES[p.tipo][paso], propio = ajustes && ajustes.textos && ajustes.textos[p.tipo + "_" + paso];
  const v = {
    nombre: primerNombre(p.nombre), club: p.nombreClub === "Sin nombre" ? "tu club" : p.nombreClub, demo: DEMO_URL,
    saludo: asesor ? "soy " + asesor + ", de BioFutbol" : "te escribo de BioFutbol", precio: formatPrecio(precioPlan("basico", p.pais), p.pais)
  };
  return (propio || m.m).replace(/\{(\w+)\}/g, function (x, k) { return v[k] === undefined ? x : v[k]; }).replace(/^Hola ([.,])/, "Hola$1").replace(/^, /, "").replace(/^./, function (l) { return l.toUpperCase(); });
}
function primerNombre(n) { const x = String(n || "").trim().split(/\s+/)[0] || ""; return x ? x[0].toUpperCase() + x.slice(1).toLowerCase() : ""; }
function cuantosPorEscribir(lista, ajustes) { const ya = Date.now(); return lista.filter(function (p) { const s = loQueSigue(p, ajustes); return s && s.cuando <= ya; }).length; }

// Quién más ve la gestión de este club o prospecto, según de quién sea.
function alcance(c) { return c && c.id ? { venta: c.porVender === true, comercial: c.comercial || null } : { venta: true }; }

// Pasa al embudo un club que dejó de pagar. Vuelve solo a la lista de clientes
// cuando se le confirme un pago (eso lo deja en estado "activo").
function pasarAlEmbudo(c, motivo, suspender, por) {
  const b = db.batch(), ref = db.collection("clientes").doc(c.id), ya = firebase.firestore.Timestamp.now();
  const cambios = { estado: "inactivo" };
  if (suspender) { cambios.accesoSuspendido = true; b.set(ref.collection("publico").doc("marca"), { accesoSuspendido: true }, { merge: true }); }
  b.update(ref, cambios);
  b.set(db.collection("prospectos").doc("cli_" + c.id), Object.assign(alcance(c), {
    clienteId: c.id, tipo: "volver", etapa: "nuevo", paso: 0, noEscribir: false, proximo: null, cerradoEl: null, creado: ya, cambio: ya,
    historial: firebase.firestore.FieldValue.arrayUnion({ f: ya, q: "etapa", t: "Pasó al embudo: " + motivo, por: por })
  }), { merge: true });
  return b.commit().then(function () { registrarAuditoria("Club pasado al embudo de ventas", c.id, c.clubNombre, motivo); });
}
