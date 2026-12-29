// Mi club: toda la configuración fija en un solo lugar, por secciones.
// En computador se ve la lista al lado; en el celular se entra y se vuelve.
let cfgSec = null;
function cfgMetodos() {
  const c = clubActual || {}; return [c.pagoNequiNumero && (c.pagoNequiApp || "Billetera digital"), c.pagoBancoNumero && (c.pagoBancoNombre || "Banco"), c.pagoEfectivo && "Efectivo", c.pagoWompiLink && "Link de pago"].filter(Boolean);
}
function configCobroLista() { return !!(clubActual && clubActual.pagoMensualidad && cfgMetodos().length); }
// [clave, nombre, ícono, listo (null = no cuenta), resumen]
function cfgSecciones() {
  const c = clubActual || {}, n = function (k, uno, varios) { return k === 1 ? "1 " + uno : k + " " + varios; }, cats = catsDelClub(c), m = cfgMetodos();
  return [
    ["Tu club"],
    ["datos", "Datos del club", "shield-halved", !!(c.clubNombre && c.clubCiudad), !c.clubNombre ? "Falta el nombre" : !c.clubCiudad ? "Falta la ciudad" : c.clubNombre + ", " + c.clubCiudad],
    ["escudo", "Escudo y colores", "palette", !!c.logoUrl, c.logoUrl ? "Escudo puesto" : "Falta subir el escudo"],
    ["uniformes", "Uniformes", "shirt", !!UNIFORMES.length, UNIFORMES.length ? n(UNIFORMES.length, "uniforme", "uniformes") : "Falta agregar el titular"],
    ["Cobros"],
    ["cobros", "Mensualidad y cuentas", "money-bill-wave", configCobroLista(), configCobroLista() ? formatMoneda(c.pagoMensualidad, c.moneda) + " al mes. " + m.join(", ") : !c.pagoMensualidad ? "Falta la mensualidad" : "Falta a dónde te pagan"],
    ["recordatorios", "Recordatorios por correo", "envelope", null, c.recordatoriosAutoActivo ? "Encendidos" : "Apagados"],
    ["Entrenamientos"],
    ["categorias", "Categorías", "layer-group", null, n(cats, "categoría", "categorías")],
    ["sedes", "Sedes", "location-dot", !!SEDES.length, SEDES.length ? n(SEDES.length, "sede", "sedes") : "Falta dónde entrenan"],
    ["horarios", "Horarios", "calendar-week", !!HORARIOS.length, HORARIOS.length ? n(HORARIOS.length, "horario", "horarios") + " por semana" : "Falta cuándo entrenan"],
    ["Tu cuenta"],
    ["clave", "Cambiar la clave", "key", null, "Para entrar a este panel"]
  ];
}
function catsDelClub(c) { return ((c.categoriasEstandar && c.categoriasEstandar.length ? c.categoriasEstandar : CATEGORIAS_FUTBOL) || []).length + (c.categoriasPersonalizadas || []).length; }
function pintarConfig() {
  const nav = document.getElementById("cfgNav"); if (!nav || !clubActual) return;
  const S = cfgSecciones(), cuentan = S.filter(function (s) { return s[1] && s[3] !== null; }), ok = cuentan.filter(function (s) { return s[3]; }).length, falta = cuentan.find(function (s) { return !s[3]; }), pc = Math.round(ok / cuentan.length * 100);
  document.getElementById("cfgAvance").innerHTML = '<div><strong>' + (falta ? "Vas en " + ok + " de " + cuentan.length : "Tu club está listo") + "</strong><p>" + (falta ? "Sigue con " + falta[1].toLowerCase() + ". " + falta[4] + "." : "Lo que cambies aquí se actualiza en cobros, carnets, imágenes y paneles.") + '</p><div class="cfg-barra" role="img" aria-label="' + pc + '% completo"><i style="width:' + pc + '%"></i></div></div>' + (falta ? '<button type="button" class="btn md-am" data-cfg="' + falta[0] + '">Completar</button>' : "");
  nav.innerHTML = S.map(function (s) {
    if (!s[1]) return '<h3>' + s[0] + "</h3>";
    return '<button type="button" data-cfg="' + s[0] + '" aria-current="' + (cfgSec === s[0]) + '"><i class="fa-solid fa-' + s[2] + '"></i><span><b>' + s[1] + "</b><small" + (s[3] === false ? ' class="falta"' : "") + ">" + esc(s[4]) + '</small></span><i class="fa-solid fa-' + (s[3] ? "circle-check si" : "chevron-right") + '"></i></button>';
  }).join("");
}
function abrirConfig(sec, quieto) {
  cfgSec = sec || null; const caja = document.getElementById("cfgCaja"); caja.classList.toggle("dentro", !!cfgSec);
  document.querySelectorAll("#cfgDetalle [data-cfgsec]").forEach(function (x) { x.hidden = x.dataset.cfgsec !== (cfgSec || "datos"); });
  pintarConfig(); if (!cfgSec) document.querySelector('#cfgNav [data-cfg="datos"]').setAttribute("aria-current", "true");
  if (!quieto) window.scrollTo({ top: 0 });
}
function irAConfig(sec) { irATab("miclub"); abrirConfig(sec); }
document.addEventListener("click", function (e) {
  const b = e.target.closest("[data-cfg],[data-cfgir]"); if (!b) return;
  if (b.dataset.cfgir) irAConfig(b.dataset.cfgir); else abrirConfig(b.dataset.cfg);
});
