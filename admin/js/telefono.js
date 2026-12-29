// Celulares de WhatsApp por país: indicativo, cifras que lleva y con qué empieza.
// Lo usan el formulario de la página pública y el embudo de ventas.
const TEL_PAISES = {
  "Colombia": { b: "🇨🇴", i: "57", n: [10], e: /^3/, x: "300 123 4567" },
  "Venezuela": { b: "🇻🇪", i: "58", n: [10], e: /^4/, x: "412 123 4567" },
  "Ecuador": { b: "🇪🇨", i: "593", n: [9], e: /^9/, x: "99 123 4567" },
  "México": { b: "🇲🇽", i: "52", n: [10], x: "55 1234 5678" },
  "Perú": { b: "🇵🇪", i: "51", n: [9], e: /^9/, x: "912 345 678" },
  "Bolivia": { b: "🇧🇴", i: "591", n: [8], e: /^[67]/, x: "7123 4567" },
  "Chile": { b: "🇨🇱", i: "56", n: [9], e: /^9/, x: "9 1234 5678" },
  "Argentina": { b: "🇦🇷", i: "549", n: [10], x: "11 2345 6789" },
  "Uruguay": { b: "🇺🇾", i: "598", n: [8], e: /^9/, x: "94 123 456" },
  "Paraguay": { b: "🇵🇾", i: "595", n: [9], e: /^9/, x: "981 123 456" },
  "Brasil": { b: "🇧🇷", i: "55", n: [10, 11], x: "11 91234 5678" },
  "Panamá": { b: "🇵🇦", i: "507", n: [8], e: /^6/, x: "6123 4567" },
  "Costa Rica": { b: "🇨🇷", i: "506", n: [8], e: /^[5-8]/, x: "8312 3456" },
  "Nicaragua": { b: "🇳🇮", i: "505", n: [8], e: /^[5-8]/, x: "8123 4567" },
  "Honduras": { b: "🇭🇳", i: "504", n: [8], e: /^[3789]/, x: "9123 4567" },
  "El Salvador": { b: "🇸🇻", i: "503", n: [8], e: /^[67]/, x: "7012 3456" },
  "Guatemala": { b: "🇬🇹", i: "502", n: [8], e: /^[3-5]/, x: "5123 4567" },
  "Otro": { b: "🌎", i: "", n: [8, 9, 10, 11, 12, 13, 14, 15], x: "34 612 345 678" }
};

// Deja solo el número local: sin espacios, sin el 0 de adelante y sin el
// indicativo cuando pegan el número completo.
function telLimpio(pais, texto) {
  const p = TEL_PAISES[pais] || TEL_PAISES.Otro, max = Math.max.apply(null, p.n);
  let d = String(texto || "").replace(/\D/g, "").replace(/^0+/, "");
  ["Argentina" === pais ? "549" : "", "Argentina" === pais ? "54" : p.i].forEach(function (i) {
    if (i && d.length > max && d.indexOf(i) === 0) d = d.slice(i.length).replace(/^0+/, "");
  });
  if (pais === "Argentina" && d.length === 11 && d[0] === "9") d = d.slice(1);
  return d.slice(0, max);
}
// Devuelve "" si el número sirve, o qué le falta.
function telError(pais, texto) {
  const p = TEL_PAISES[pais] || TEL_PAISES.Otro, d = telLimpio(pais, texto);
  if (!d) return "Escribe tu número de WhatsApp.";
  if (p.n.indexOf(d.length) === -1) return pais === "Otro" ? "Escribe el número con el código de tu país." : "En " + pais + " son " + p.n.join(" u ") + " números. Llevas " + d.length + ".";
  if (p.e && !p.e.test(d)) return "Revisa el número: en " + pais + " un celular se ve así, " + p.x + ".";
  return "";
}
function telCompleto(pais, texto) { return (TEL_PAISES[pais] || TEL_PAISES.Otro).i + telLimpio(pais, texto); }

// Une un <select> de país, el indicativo y la casilla del número.
function telConectar(sel, pre, inp, pais) {
  sel.innerHTML = Object.keys(TEL_PAISES).map(function (p) { return '<option value="' + p + '">' + TEL_PAISES[p].b + " " + (p === "Otro" ? "Otro país" : p) + "</option>"; }).join("");
  sel.value = TEL_PAISES[pais] ? pais : "Colombia";
  function pintar() { const p = TEL_PAISES[sel.value]; pre.textContent = p.i ? "+" + p.i : "+"; inp.placeholder = p.x; inp.value = telLimpio(sel.value, inp.value); }
  inp.addEventListener("input", function () { const l = telLimpio(sel.value, inp.value); if (l !== inp.value) inp.value = l; });
  sel.addEventListener("change", pintar);
  pintar();
}
