// ── GENERADOR DE RECIBOS DE PAGO (PDF) ── reutilizable para:
// (a) el pago del club a BioFutbol, (b) el pago de un socio a su club.
// Requiere jsPDF ya cargado (window.jspdf).

function reciboHexToRgb(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || "18A83A");
  return m ? { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) } : { r: 24, g: 168, b: 58 };
}

function reciboNumero() {
  const n = Math.floor(100000 + Math.random() * 900000);
  return "BF-" + n;
}

// Dibuja el ícono de BioFutbol (el mismo "celular con balón" del logo del
// panel) directo con primitivas de jsPDF — así el recibo lleva el logo real
// sin depender de cargar una imagen externa (que volvería async la función).
function dibujarLogoBioFutbol(doc, x, y, w) {
  const e = w / 100; // escala: el ícono original está dibujado en un viewBox de 100x140
  doc.setFillColor(11, 22, 38);
  doc.setDrawColor(24, 168, 58);
  doc.setLineWidth(5 * e);
  doc.roundedRect(x + 4 * e, y + 4 * e, 92 * e, 132 * e, 24 * e, 24 * e, "FD");
  doc.setFillColor(24, 168, 58);
  doc.roundedRect(x + 16 * e, y + 26 * e, 68 * e, 90 * e, 6 * e, 6 * e, "F");
  doc.setDrawColor(255, 255, 255);
  doc.setLineWidth(2.4 * e);
  doc.line(x + 16 * e, y + 71 * e, x + 84 * e, y + 71 * e);
  doc.circle(x + 50 * e, y + 71 * e, 15 * e, "D");
}

// opts = {
//   emisorNombre, emisorLogoUrl, colorPrimario,
//   emisorLegal (opcional — {razonSocial, nit, pais}: datos legales de
//   quien EMITE el recibo, ej. la empresa dueña de BioFutbol cobrándole la
//   suscripción al club. NO se usa en el recibo que un club le da a su
//   propio socio — ahí quien emite es el club, no BioFutbol),
//   pagadorNombre, pagadorDoc (NIT/documento, opcional),
//   concepto, valor, moneda (opcional — código ISO, ej. "ARS"; sin
//   moneda se factura en COP, que es el caso del pago del club a
//   BioFutbol), fecha (Date), numSocios (opcional, número),
//   proximoPago (opcional — Date, Timestamp de Firestore o string
//   "YYYY-MM-DD": cuándo vence el siguiente pago, se muestra en una caja
//   junto al valor pagado), partes (opcional — array [{valor, moneda}, ...]
//   para un pago dividido en más de una moneda, ej. parte en bolívares y
//   parte en dólares: si viene, reemplaza a "valor"/"moneda" como lo que se
//   muestra en la caja de VALOR PAGADO), notaPie (opcional)
// }
// Devuelve el objeto jsPDF (doc) ya armado — el llamador decide si
// hace doc.save(), doc.output("blob"), etc.
function reciboComoFecha(v) {
  if (!v) return null;
  if (v instanceof Date) return v;
  if (typeof v.toDate === "function") return v.toDate();
  const d = new Date(v);
  return isNaN(d.getTime()) ? null : d;
}

function generarReciboPDF(opts) {
  const { jsPDF } = window.jspdf;
  const partes = Array.isArray(opts.partes) && opts.partes.length ? opts.partes : null;
  const proximoPago = reciboComoFecha(opts.proximoPago);
  // Un pago dividido en varias monedas necesita más alto (una línea extra
  // por cada parte adicional, y la caja de próximo pago ya no cabe al lado
  // sino debajo) — se calcula antes de crear el PDF para no cortar nada.
  const altoExtra = (partes ? (18 * Math.max(0, partes.length - 1)) + (proximoPago ? 70 : 0) : 0) + (opts.emisorLegal ? 66 : 0);
  const doc = new jsPDF({ unit: "pt", format: [340, (opts.numSocios ? 526 : 496) + altoExtra] });
  const W = 340;
  const rgb = reciboHexToRgb(opts.colorPrimario);
  const numero = reciboNumero();
  const fecha = opts.fecha || new Date();

  // Encabezado — logo a la izquierda, datos del recibo a la derecha (en vez
  // de todo centrado): se ve más a una factura real y deja espacio para el
  // ícono sin apretar el texto.
  doc.setFillColor(rgb.r, rgb.g, rgb.b);
  doc.rect(0, 0, W, 92, "F");
  doc.setFillColor(Math.max(rgb.r - 25, 0), Math.max(rgb.g - 25, 0), Math.max(rgb.b - 25, 0));
  doc.rect(0, 88, W, 4, "F");
  dibujarLogoBioFutbol(doc, 24, 20, 24);
  doc.setFont("helvetica", "bold"); doc.setFontSize(15); doc.setTextColor(255, 255, 255);
  doc.text(opts.emisorNombre || "BioFutbol", 62, 38);
  doc.setFont("helvetica", "normal"); doc.setFontSize(9);
  doc.text("RECIBO DE PAGO", 62, 55);
  doc.setFontSize(8);
  doc.text("N.° " + numero, 62, 69);

  let y = 122;
  doc.setTextColor(30, 30, 30);

  function row(label, value) {
    doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor(130, 130, 130);
    doc.text(label.toUpperCase(), 28, y);
    doc.setFont("helvetica", "bold"); doc.setFontSize(12.5); doc.setTextColor(25, 25, 25);
    const lines = doc.splitTextToSize(String(value), W - 56);
    lines.forEach(function (line, i) { doc.text(line, 28, y + 16 + i * 15); });
    y += 34 + Math.max(0, lines.length - 1) * 15;
  }

  row("Recibido de", opts.pagadorNombre || "—");
  if (opts.pagadorDoc) row("Documento / NIT", opts.pagadorDoc);
  row("Concepto", opts.concepto || "—");
  if (opts.numSocios) row("Número de socios/deportistas", String(opts.numSocios));
  row("Fecha de pago", fecha.toLocaleDateString("es-CO", { day: "2-digit", month: "long", year: "numeric" }));

  y += 4;
  if (partes) {
    // Pago dividido en más de una moneda (ej: una parte en bolívares y otra
    // en dólares, típico en clubes de Venezuela) — todas las partes van
    // listadas dentro de una sola caja destacada; si además hay próxima
    // fecha de pago, va debajo en su propia caja (ya no cabe al lado, al
    // tener varias líneas de valor).
    const altoValor = 40 + partes.length * 18;
    doc.setFillColor(rgb.r, rgb.g, rgb.b);
    doc.roundedRect(28, y, W - 56, altoValor, 8, 8, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(8.5); doc.setTextColor(255, 255, 255);
    doc.text("VALOR PAGADO (" + partes.length + " MONEDAS)", 40, y + 18);
    doc.setFontSize(13);
    partes.forEach(function (p, i) {
      // Se agrega el código de moneda aparte del símbolo: dos monedas
      // distintas pueden compartir el mismo símbolo "$" (COP y USD, por
      // ejemplo) y aquí la diferencia es justamente lo que importa.
      doc.text(formatMoneda(p.valor, p.moneda) + " " + (p.moneda || ""), 40, y + 38 + i * 18);
    });
    y += altoValor + (proximoPago ? 14 : 24);
    if (proximoPago) {
      doc.setFillColor(248, 248, 248);
      doc.setDrawColor(rgb.r, rgb.g, rgb.b);
      doc.setLineWidth(1.1);
      doc.roundedRect(28, y, W - 56, 44, 8, 8, "FD");
      doc.setFont("helvetica", "bold"); doc.setFontSize(8); doc.setTextColor(Math.max(rgb.r - 45, 0), Math.max(rgb.g - 45, 0), Math.max(rgb.b - 45, 0));
      doc.text("PRÓXIMO PAGO", 40, y + 17);
      doc.setFontSize(11.5); doc.setTextColor(30, 30, 30);
      doc.text(proximoPago.toLocaleDateString("es-CO", { day: "2-digit", month: "long", year: "numeric" }), 40, y + 34);
      y += 44 + 24;
    }
  } else if (proximoPago) {
    // Dos cajas lado a lado: lo pagado (destacado en el color de marca) y
    // cuándo vence el próximo pago (caja clara, con borde del mismo color)
    // — así el recibo no solo soporta el pago, también deja claro cuándo
    // vuelve a cobrarse, sin necesidad de una fila extra ni más alto de PDF.
    const mitad = (W - 56 - 10) / 2;
    doc.setFillColor(rgb.r, rgb.g, rgb.b);
    doc.roundedRect(28, y, mitad, 54, 8, 8, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(8); doc.setTextColor(255, 255, 255);
    doc.text("VALOR PAGADO", 38, y + 19);
    doc.setFontSize(14.5);
    doc.splitTextToSize(formatMoneda(opts.valor, opts.moneda), mitad - 18).slice(0, 2).forEach(function (line, i) {
      doc.text(line, 38, y + 39 + i * 15);
    });

    const xDer = 28 + mitad + 10;
    doc.setFillColor(248, 248, 248);
    doc.setDrawColor(rgb.r, rgb.g, rgb.b);
    doc.setLineWidth(1.1);
    doc.roundedRect(xDer, y, mitad, 54, 8, 8, "FD");
    doc.setFont("helvetica", "bold"); doc.setFontSize(8); doc.setTextColor(Math.max(rgb.r - 45, 0), Math.max(rgb.g - 45, 0), Math.max(rgb.b - 45, 0));
    doc.text("PRÓXIMO PAGO", xDer + 10, y + 19);
    doc.setFontSize(12.5); doc.setTextColor(30, 30, 30);
    doc.splitTextToSize(proximoPago.toLocaleDateString("es-CO", { day: "2-digit", month: "short", year: "numeric" }), mitad - 18).slice(0, 2).forEach(function (line, i) {
      doc.text(line, xDer + 10, y + 39 + i * 14);
    });
    y += 54 + 24;
  } else {
    doc.setFillColor(rgb.r, rgb.g, rgb.b);
    doc.roundedRect(28, y, W - 56, 54, 8, 8, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(255, 255, 255);
    doc.text("VALOR PAGADO", 40, y + 20);
    doc.setFontSize(19);
    doc.text(formatMoneda(opts.valor, opts.moneda), 40, y + 42);
    y += 54 + 24;
  }

  if (opts.emisorLegal) {
    // Identidad legal de quien emite el recibo (razón social + NIT) — le da
    // al PDF el respaldo de un documento real, no solo un comprobante
    // genérico. Caja clara con una franja de color a la izquierda, al
    // estilo de las tarjetas del panel.
    const legal = opts.emisorLegal;
    doc.setFillColor(248, 248, 248);
    doc.roundedRect(28, y, W - 56, 48, 7, 7, "F");
    doc.setFillColor(rgb.r, rgb.g, rgb.b);
    doc.rect(28, y, 4, 48, "F");
    doc.setFont("helvetica", "bold"); doc.setFontSize(9.5); doc.setTextColor(25, 25, 25);
    doc.text(legal.razonSocial || "—", 40, y + 20);
    doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(120, 120, 120);
    const linea2 = [legal.nit ? "NIT " + legal.nit : null, legal.pais].filter(Boolean).join(" · ");
    doc.text(linea2, 40, y + 35);
    y += 48 + 18;
  }

  doc.setDrawColor(225, 225, 225); doc.line(28, y, W - 28, y); y += 18;
  doc.setFont("helvetica", "normal"); doc.setFontSize(7.6); doc.setTextColor(150, 150, 150);
  const nota = opts.notaPie || "Este recibo es soporte del pago realizado. Consérvalo para tu control.";
  doc.splitTextToSize(nota, W - 56).forEach(function (line) { doc.text(line, W / 2, y, { align: "center" }); y += 11; });
  doc.setFontSize(7); doc.text("Generado con BioFutbol", W / 2, y + 6, { align: "center" });

  return doc;
}

// Sube el PDF a Cloudinary y devuelve la URL (requiere cloudinary-config.js).
// Si falla subido como "raw" (algunas cuentas de Cloudinary lo restringen),
// reintenta una sola vez forzando "image" antes de rendirse — así una
// configuración distinta de la cuenta no le falla al cliente.
function subirReciboPDF(doc, nombreArchivo) {
  const blob = doc.output("blob");
  return subirACloudinary(blob, "recibos", nombreArchivo).catch(function (err) {
    console.warn("Falló la subida del recibo como 'raw', reintentando como imagen:", err.message);
    return subirACloudinary(blob, "recibos", nombreArchivo, "image");
  });
}

// ── Red de seguridad cuando Cloudinary no está disponible (cuenta
// deshabilitada, sin internet, etc.) ── el PDF ya está generado en el
// dispositivo; en vez de perderlo, se descarga directo al celular/PC para
// que se pueda enviar a mano por WhatsApp o correo mientras se resuelve lo
// de Cloudinary. Acepta tanto un objeto jsPDF (tiene .save) como un Blob
// ya generado (ej. el de un contrato).
function descargarBlobLocal(doc, nombreArchivo) {
  if (doc && typeof doc.save === "function") { doc.save(nombreArchivo); return; }
  const url = URL.createObjectURL(doc);
  const a = document.createElement("a");
  a.href = url; a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
}
