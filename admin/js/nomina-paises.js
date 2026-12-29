// Reglas básicas de nómina por país (revisadas en diciembre de 2026).
// Son un punto de partida: el club puede cambiar el descuento de cada
// persona y siempre se le pide confirmarlo con su contador.
//   desc(sueldo): % que pone el empleado.  txt: de dónde sale.
//   aux: pago mensual aparte. conDesc = entra en el descuento; enPrima = suma en primas.
//   primas: k clave, n nombre, mes en que se paga, hasta cuándo, f parte del
//     sueldo (o dias / 30, o fijo por año), de = meses que cubre,
//     desc = % propio (sin él, no lleva descuento), mas = adicional sobre el valor.
const NOMINA_PAISES = (function () {
  const fijo = function (n) { return function () { return n; }; };
  // Brasil: INSS progresivo 2026, por tramos, hasta el tope.
  const inss = function (s) { let t = 0, a = 0; [[1621, .075], [2902.84, .09], [4354.27, .12], [8475.55, .14]].forEach(function (f) { if (s > a) t += (Math.min(s, f[0]) - a) * f[1]; a = f[0]; }); return s ? t / s * 100 : 0; };
  const jd = function (n, desc) { return [{ k: "jun", n: n + " de junio", mes: 6, hasta: "30 de junio", f: .5, de: 6, desc: desc }, { k: "dic", n: n + " de diciembre", mes: 12, hasta: "20 de diciembre", f: .5, de: 6, desc: desc }]; };
  const dic = function (n, hasta) { return { k: "dic", n: n, mes: 12, hasta: hasta, f: 1, de: 12 }; };
  const AR = jd("Aguinaldo", 17); AR[1].hasta = "18 de diciembre";
  return {
    "Colombia": { quincena: true, desc: fijo(8), txt: "4% de salud y 4% de pensión", aux: { n: "Auxilio de transporte del mes", ay: "Es obligatorio para quien gana hasta 2 salarios mínimos. No lleva descuento.", enPrima: true }, primas: jd("Prima"), ojo: "Quien gana 4 salarios mínimos o más aporta además al fondo de solidaridad. Las cesantías y sus intereses van aparte." },
    "México": { quincena: true, desc: fijo(2.375), txt: "cuota obrera del IMSS, cerca de 2,4%", primas: [{ k: "dic", n: "Aguinaldo", mes: 12, hasta: "20 de diciembre", dias: 15, de: 12 }], ojo: "El ISR y la cuota adicional de sueldos altos van aparte. La prima vacacional es mínimo el 25% de los días de vacaciones: agrégala como bono." },
    "Venezuela": { quincena: true, desc: fijo(5.5), txt: "4% seguro social, 0,5% empleo y 1% vivienda", aux: { n: "Cestaticket del mes", ay: "Bono de alimentación. No lleva descuento." }, primas: [{ k: "dic", n: "Utilidades", mes: 12, hasta: "15 de diciembre", dias: 30, de: 12 }], ojo: "El seguro social y el de empleo tienen tope. El bono vacacional va aparte: agrégalo como bono." },
    "Ecuador": { desc: fijo(9.45), txt: "9,45% de aporte personal al IESS", aux: { n: "Fondos de reserva del mes", ay: "Desde el segundo año de trabajo, si se los pagas cada mes. No llevan descuento." }, primas: [Object.assign(dic("Décimo tercero", "24 de diciembre")), { k: "d14c", n: "Décimo cuarto, Costa y Galápagos", mes: 3, hasta: "15 de marzo", fijo: { 2026: 482, 2027: 500 }, de: 12 }, { k: "d14s", n: "Décimo cuarto, Sierra y Amazonía", mes: 8, hasta: "15 de agosto", fijo: { 2026: 482, 2027: 500 }, de: 12 }], ojo: "A finales de 2026 se aprobó una ley que pone aporte al IESS en los décimos desde 2027. Confirma cómo se aplica antes de pagarlos." },
    "Perú": { desc: fijo(13), txt: "13% de ONP. En AFP va cerca de 12,8% a 13,1%", aux: { n: "Asignación familiar del mes", ay: "Para quien tiene hijos menores: 10% del sueldo mínimo.", conDesc: true, enPrima: true }, primas: [{ k: "jul", n: "Gratificación de julio", mes: 7, hasta: "15 de julio", f: 1, de: 6, mas: .09 }, { k: "dic", n: "Gratificación de diciembre", mes: 12, hasta: "15 de diciembre", f: 1, de: 6, mas: .09 }], ojo: "La gratificación incluye el 9% de bonificación extraordinaria. En una microempresa no es obligatoria y en una pequeña empresa es la mitad. La CTS se deposita en mayo y noviembre, aparte." },
    "Bolivia": { desc: fijo(12.71), txt: "12,71% de aporte laboral a la Gestora", aux: { n: "Bono de antigüedad del mes", ay: "Si le corresponde por sus años de trabajo.", conDesc: true, enPrima: true }, primas: [dic("Aguinaldo de Navidad", "20 de diciembre")], ojo: "Para el aguinaldo se usa el promedio de los últimos 3 meses. El segundo aguinaldo solo se paga si el Gobierno lo confirma ese año." },
    "Chile": { desc: fijo(18.6), txt: "10% AFP, 7% salud, 0,6% cesantía y cerca de 1% de comisión de la AFP", aux: { n: "Gratificación legal del mes", ay: "Si la pagas cada mes: 25% del sueldo, con tope.", conDesc: true }, primas: [{ k: "sep", n: "Aguinaldo de Fiestas Patrias", mes: 9, hasta: "17 de septiembre, si lo acordaron", libre: true, conAporte: true, de: 12 }, { k: "dic", n: "Aguinaldo de Navidad", mes: 12, hasta: "24 de diciembre, si lo acordaron", libre: true, conAporte: true, de: 12 }], ojo: "Los aguinaldos no son obligatorios para clubes privados: escribe el valor que acordaste. El impuesto único va aparte." },
    "Argentina": { desc: fijo(17), txt: "11% jubilación, 3% obra social y 3% PAMI", primas: AR, ojo: "El aguinaldo es la mitad del mejor sueldo del semestre. La cuota sindical y Ganancias van aparte." },
    "Uruguay": { desc: fijo(18.1), txt: "15% jubilatorio, 3% FONASA y 0,1% FRL", primas: jd("Aguinaldo", 15.1), ojo: "El FONASA sube según el sueldo, los hijos y el cónyuge a cargo: ajústalo en cada persona. En el aguinaldo dejamos 15,1%, sin FONASA; confírmalo en BPS. El salario vacacional y el IRPF van aparte." },
    "Paraguay": { desc: fijo(9), txt: "9% de aporte obrero al IPS", aux: { n: "Bonificación familiar del mes", ay: "5% del sueldo mínimo por cada hijo menor, si le corresponde. No lleva descuento." }, primas: [dic("Aguinaldo", "31 de diciembre")], ojo: "El aguinaldo es la doceava parte de todo lo ganado en el año." },
    "Brasil": { desc: inss, txt: "INSS de 2026, por tramos del 7,5% al 14%", primas: [{ k: "nov", n: "13.º salario, 1.ª parte", mes: 11, hasta: "30 de noviembre", f: .5, de: 12 }, { k: "dic", n: "13.º salario, 2.ª parte", mes: 12, hasta: "20 de diciembre", f: .5, de: 12, descTotal: true }], ojo: "En la 2.ª parte se descuenta el INSS de todo el 13.º. El IRRF y las vacaciones con un tercio adicional van aparte." },
    "Panamá": { quincena: true, desc: fijo(11), txt: "9,75% seguro social y 1,25% seguro educativo", primas: [["abr", 4, "abril"], ["ago", 8, "agosto"], ["dic", 12, "diciembre"]].map(function (x) { return { k: x[0], n: "Décimo tercer mes, " + x[2], mes: x[1], hasta: "15 de " + x[2], f: 1 / 3, de: 4, desc: 7.25 }; }), ojo: "El impuesto sobre la renta va aparte." },
    "Costa Rica": { quincena: true, desc: fijo(10.83), txt: "10,83% de cargas sociales del trabajador", primas: [dic("Aguinaldo", "20 de diciembre")], ojo: "El aguinaldo es la doceava parte de lo ganado de diciembre a noviembre. El impuesto sobre la renta va aparte." },
    "Nicaragua": { quincena: true, desc: fijo(7), txt: "7% de INSS laboral", primas: [dic("Décimo tercer mes", "10 de diciembre")], ojo: "El IR va aparte." },
    // IHSS: 5% hasta el techo de L 11.903,13; RAP: 1,5% sobre lo que pase de ahí.
    "Honduras": { quincena: true, desc: function (s) { const t = 11903.13; return s ? (Math.min(s, t) * .05 + Math.max(0, s - t) * .015) / s * 100 : 0; }, txt: "5% del IHSS hasta su techo y 1,5% del RAP sobre el resto", primas: [{ k: "jun", n: "Décimo cuarto mes", mes: 6, hasta: "30 de junio", f: 1, de: 12 }, dic("Décimo tercer mes", "20 de diciembre")], ojo: "Usamos el último techo del IHSS que se conoce, L 11.903,13. Confirma el vigente." },
    "El Salvador": { quincena: true, desc: function (s) { return 7.25 + (s > 1000 ? 3000 / s : 3); }, txt: "7,25% AFP y 3% ISSS (máximo $30 al mes)", primas: [{ k: "dic", n: "Aguinaldo", mes: 12, hasta: "20 de diciembre", dias: 15, de: 12 }], ojo: "El aguinaldo es de 15 días con 1 a 3 años de trabajo, 19 días con 3 a 10 años y 21 días desde los 10. Cámbialo en cada persona. La renta va aparte." },
    "Guatemala": { quincena: true, desc: fijo(4.83), txt: "4,83% de cuota laboral al IGSS", aux: { n: "Bonificación incentivo del mes", ay: "Mínimo Q250. No lleva descuento." }, primas: [{ k: "jul", n: "Bono 14", mes: 7, hasta: "15 de julio", f: 1, de: 12 }, dic("Aguinaldo", "15 de diciembre")], ojo: "El aguinaldo también se puede pagar en dos partes: la mitad en diciembre y la mitad en enero." },
    "Otro": { desc: fijo(0), txt: "", primas: [{ k: "dic", n: "Bono de fin de año", mes: 12, hasta: "diciembre", f: 1, de: 12 }], ojo: "No tenemos las reglas de tu país. Escribe el descuento de cada persona." }
  };
})();
function nominaDePais(pais) { return NOMINA_PAISES[pais || "Colombia"] || NOMINA_PAISES["Otro"]; }

// Cálculo de una persona en un periodo. Función pura, sin pantalla ni base de datos.
//   per: "1" | "2" | "m" o la clave de una prima.  v: novedades del periodo.
function calcularNomina(R, p, per, v, anio) {
  v = v || {};
  const emp = p.vinculo === "Empleado", pr = R.primas.find(function (x) { return x.k === per; }), aux = R.aux ? p.aux || 0 : 0, extra = v.extra || 0, adelanto = v.adelanto || 0;
  const conDesc = R.aux && R.aux.conDesc ? aux : 0, pct = !emp ? 0 : typeof p.desc === "number" ? p.desc : R.desc(p.mensual + conDesc);
  const r = { faltas: v.faltas || 0, extra: extra, adelanto: adelanto, auxilio: 0, adicional: 0 };
  if (!pr) {
    const tope = per === "m" ? 30 : 15; r.dias = Math.max(0, tope - r.faltas);
    r.sueldo = Math.round(p.mensual / 30 * r.dias * 100) / 100; r.auxilio = Math.round(aux / 30 * r.dias * 100) / 100;
    r.aporte = (r.sueldo + (conDesc ? r.auxilio : 0)) * pct / 100;
  } else {
    r.meses = Math.min(pr.de, v.meses == null ? pr.de : v.meses); r.diasPrima = pr.dias ? (v.diasPrima || pr.dias) : 0;
    const base = p.mensual + (R.aux && R.aux.enPrima ? aux : 0), entero = pr.fijo ? pr.fijo[anio] || pr.fijo[Math.max.apply(null, Object.keys(pr.fijo))] : pr.libre ? 0 : base * (pr.dias ? r.diasPrima / 30 : pr.f);
    r.sueldo = entero * r.meses / pr.de; r.adicional = r.sueldo * (pr.mas || 0);
    r.aporte = pr.descTotal ? r.sueldo * 2 * (typeof p.desc === "number" ? p.desc : R.desc(r.sueldo * 2)) / 100 : pr.conAporte ? extra * pct / 100 : r.sueldo * (pr.desc || 0) / 100;
    if (!emp) r.sueldo = r.adicional = r.aporte = 0;
  }
  // La app muestra el dinero sin decimales: se redondea igual en todos lados.
  ["sueldo", "auxilio", "adicional", "aporte"].forEach(function (k) { r[k] = Math.round(r[k]); });
  r.neto = r.sueldo + r.auxilio + r.adicional + extra - r.aporte - adelanto;
  return r;
}
