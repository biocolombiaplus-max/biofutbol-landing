/* ══════════════════════════════════════════════════════════════════════════
   FICHA DEL DEPORTISTA
   Una sola ficha para el dueño, el profesor, la familia y el portal: cabecera
   con foto, pestañas, tarjetas de datos, crecimiento con las curvas de la OMS
   y alimentación. El cálculo del crecimiento está en crece.js.
   ══════════════════════════════════════════════════════════════════════════ */
const Ficha = (function () {
  "use strict";
  const K = window.CRECE, DIA = 864e5;
  const MES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const e = function (t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (m) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]; }); };
  const $ = function (q, d) { return (d || document).querySelector(q); }, $$ = function (q, d) { return Array.from((d || document).querySelectorAll(q)); };
  const i = function (n) { return '<i class="fa-solid fa-' + n + '" aria-hidden="true"></i>'; };
  const n1 = function (n, d) { return Number(n).toLocaleString("es-CO", { maximumFractionDigits: d == null ? 1 : d }); };
  const dos = function (n) { return String(n).padStart(2, "0"); };
  const iso = function (d) { return d.getFullYear() + "-" + dos(d.getMonth() + 1) + "-" + dos(d.getDate()); }, hoy = function () { return iso(new Date()); };
  const esFecha = function (f) { return /^\d{4}-\d\d-\d\d/.test(f || ""); };
  const fecha = function (f, corta) { if (!esFecha(f)) return ""; const p = f.split("-"); return +p[2].slice(0, 2) + (corta ? " " + MES[p[1] - 1].slice(0, 3) : " de " + MES[p[1] - 1] + " de " + p[0]); };
  const primero = function (s) { return String(s.nombre || "").trim().split(" ")[0] || "el deportista"; };
  const sexoDe = function (s) { return K.sexoDe(s.genero); };
  const edad = function (s) { return esFecha(s.fechaNacimiento) ? calcularEdad(s.fechaNacimiento.slice(0, 10) + "T12:00:00") : null; };
  const NIV = { ok: ["ok", "check"], ojo: ["ojo", "exclamation"], alto: ["alto", "triangle-exclamation"] };
  const chip = function (nivel, t) { return nivel ? '<span class="fi-chip ' + nivel + '">' + i(NIV[nivel][1]) + "<span>" + e(t) + "</span></span>" : '<span class="fi-chip sin">' + e(t) + "</span>"; };

  /* ── Avisos, ventanas y pantallas completas ── */
  function aviso(t, mal) {
    let a = $("#fiAviso"); if (!a) { a = document.createElement("div"); a.id = "fiAviso"; a.setAttribute("role", "status"); document.body.appendChild(a); }
    a.className = mal ? "mal" : ""; a.textContent = t; a.hidden = false; clearTimeout(a._t); a._t = setTimeout(function () { a.hidden = true; }, mal ? 5000 : 3000);
  }
  function ventana(titulo, cuerpo, ok, alAceptar) {
    const antes = document.activeElement, v = document.createElement("div"); v.className = "md-modal fi-ventana";
    v.innerHTML = '<div class="md-hoja" role="dialog" aria-modal="true" aria-label="' + e(titulo) + '"><div class="md-hoja-cab"><h3>' + e(titulo) + '</h3><button type="button" class="md-x" aria-label="Cerrar">' + i("xmark") + '</button></div><form class="md-hoja-cuerpo" novalidate>' + cuerpo + (ok ? '<p class="fi-mal" role="alert" hidden></p><button class="btn btn-primary btn-block">' + e(ok) + "</button>" : "") + "</form></div>";
    const cerrar = function () { document.removeEventListener("keydown", tecla); v.remove(); if (antes && antes.focus) antes.focus(); };
    const tecla = function (x) { if (x.key === "Escape") cerrar(); };
    v.onclick = function (x) { if (x.target === v || x.target.closest(".md-x")) cerrar(); };
    v.cerrar = cerrar; v.mal = function (t) { const p = $(".fi-mal", v); p.textContent = t; p.hidden = !t; };
    $("form", v).onsubmit = function (x) { x.preventDefault(); if (!alAceptar) return; const b = $("form>.btn-primary", v); b.disabled = true; v.mal("");
      Promise.resolve().then(function () { return alAceptar(v); }).then(function (r) { if (r === false) b.disabled = false; else cerrar(); }, function (err) { console.error(err); b.disabled = false; v.mal("No se pudo guardar. Revisa tu internet e intenta de nuevo."); }); };
    document.addEventListener("keydown", tecla); document.body.appendChild(v); return v;
  }
  // Pantalla completa encima del panel. El botón "atrás" del celular la cierra.
  let abiertas = [];
  function pantalla(volver, pintar, antesDeCerrar) {
    const h = document.createElement("div"); h.className = "fi-hoja"; h.setAttribute("role", "dialog"); h.setAttribute("aria-modal", "true"); h.setAttribute("aria-label", volver);
    h.innerHTML = '<div class="fi-hoja-in"><button type="button" class="fi-volver">' + i("arrow-left") + " " + e(volver) + '</button><div class="fi-hoja-c"></div></div>';
    h.quitar = function () { abiertas = abiertas.filter(function (x) { return x !== h; }); h.remove(); if (!abiertas.length) document.body.classList.remove("fi-quieta"); };
    h.salir = function () { if (antesDeCerrar && !antesDeCerrar()) return; h.cerrar(); };
    h.cerrar = function () { if (history.state && history.state.fiHoja) history.back(); else h.quitar(); };
    $(".fi-volver", h).onclick = h.salir; history.pushState({ fiHoja: 1 }, ""); abiertas.push(h);
    document.body.classList.add("fi-quieta"); document.body.appendChild(h); pintar($(".fi-hoja-c", h), h); $(".fi-volver", h).focus({ preventScroll: true }); return h;
  }
  window.addEventListener("popstate", function () { const u = abiertas[abiertas.length - 1]; if (u) u.quitar(); });

  /* ── Mediciones ── */
  function serie(s) {
    return (Array.isArray(s.crecimiento) ? s.crecimiento : []).filter(function (m) { return m && esFecha(m.fecha); })
      .map(function (m) { return { fecha: m.fecha.slice(0, 10), peso: +m.peso, estatura: +m.estatura }; })
      .sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; })
      .map(function (m) { return K.evaluar({ sexo: s.genero, nacimiento: esFecha(s.fechaNacimiento) ? s.fechaNacimiento.slice(0, 10) : "", fecha: m.fecha, peso: m.peso, estatura: m.estatura }) || (m.peso > 0 && m.estatura > 0 ? { fecha: m.fecha, peso: m.peso, estatura: m.estatura, imc: K.imc(m.peso, m.estatura), falta: "nacimiento" } : null); })
      .filter(Boolean);
  }
  function resumen(s) {
    const l = serie(s), u = l[l.length - 1]; if (!u) return { s: s, l: l, al: [], nivel: null, texto: "Sin medir", medido: false };
    const al = K.alertas(l), medido = u.fecha.slice(0, 7) === hoy().slice(0, 7);
    return { s: s, l: l, u: u, al: al, medido: medido, nivel: u.estado ? K.nivel(u, al) : null, texto: u.estado ? u.estado.nombre : u.falta === "genero" ? "Falta el sexo" : u.falta === "nacimiento" ? "Falta la edad" : "Menor de 3 años" };
  }

  /* Guarda en la ficha del club. Lee antes de escribir para no pisar lo de otro. */
  function guardador(clienteId, alCambiar) {
    const ref = function (s) { return db.collection("clientes").doc(clienteId).collection("socios").doc(s.id); };
    const audita = function (t, s) { if (typeof registrarAuditoria === "function") registrarAuditoria(t, clienteId, s.nombre); };
    const cambia = function (s, f, t) { return ref(s).get().then(function (d) { const a = f((d.exists && d.data().crecimiento || []).slice()).sort(function (x, y) { return String(x.fecha) < String(y.fecha) ? -1 : 1; }); return ref(s).update({ crecimiento: a }).then(function () { s.crecimiento = a; audita(t, s); if (alCambiar) alCambiar(s); }); }); };
    return {
      medir: function (s, m, vieja) { return cambia(s, function (a) { return a.filter(function (x) { return x.fecha !== m.fecha && x.fecha !== vieja; }).concat([m]); }, vieja ? "Medición corregida" : "Medición registrada"); },
      borrar: function (s, f) { return cambia(s, function (a) { return a.filter(function (x) { return x.fecha !== f; }); }, "Medición eliminada"); },
      sexo: function (s, v) { return ref(s).update({ genero: v }).then(function () { s.genero = v; audita("Sexo del deportista completado", s); if (alCambiar) alCambiar(s); }); }
    };
  }

  const num = function (v) { const n = parseFloat(String(v).replace(",", ".")); return n > 0 ? Math.round(n * 100) / 100 : 0; };
  const cm = function (v) { const n = num(v); return n > 0 && n < 2.5 ? Math.round(n * 1000) / 10 : n; }; // 1,45 se entiende como 145 cm
  const fuera = function (p, h) { return !(p >= 8 && p <= 200) ? "Revisa el peso." : !(h >= 70 && h <= 230) ? "Revisa la estatura." : ""; };
  const previa = function (s, f) { return serie(s).filter(function (x) { return x.fecha < f; }).pop(); };
  const dudasDe = function (s, f, p, h) { const n = K.evaluar({ sexo: s.genero, nacimiento: s.fechaNacimiento, fecha: f, peso: p, estatura: h }); return n ? K.dudas(n, previa(s, f)) : []; };
  const COMO = '<details class="fi-como"><summary>Cómo medir bien</summary><ul><li>Sin zapatos, con ropa ligera y sin nada en los bolsillos.</li><li>Báscula en piso firme y plano, siempre la misma.</li><li>De espaldas a la pared, talones juntos y mirada al frente.</li><li>De uno en uno y en privado. No digas los resultados delante del grupo.</li></ul></details>';

  function medirUno(s, g, m, listo) {
    let seguro = "";
    const v = ventana(m ? "Corregir medición" : "Medir a " + primero(s),
      '<div class="fi-dos"><div class="field"><label for="fiP">Peso en kg</label><input id="fiP" inputmode="decimal" autocomplete="off" placeholder="Ej: 41,5" value="' + (m ? n1(m.peso, 2) : "") + '"></div><div class="field"><label for="fiE">Estatura en cm</label><input id="fiE" inputmode="decimal" autocomplete="off" placeholder="Ej: 148" value="' + (m ? n1(m.estatura, 2) : "") + '"></div></div><div class="field"><label for="fiF">Fecha</label><input type="date" id="fiF" max="' + hoy() + '" value="' + (m ? m.fecha : hoy()) + '"></div>' + COMO + (m ? '<button type="button" class="fi-lnk mal" id="fiBorra">Eliminar esta medición</button>' : ""),
      m ? "Guardar corrección" : "Guardar medición", function (v) {
        const p = num($("#fiP", v).value), h = cm($("#fiE", v).value), f = $("#fiF", v).value, x = fuera(p, h) || (!f || f > hoy() ? "Revisa la fecha." : ""); if (x) { v.mal(x); return false; }
        const d = dudasDe(s, f, p, h), clave = [p, h, f].join(); if (d.length && seguro !== clave) { seguro = clave; v.mal("Revisa los números: " + d.join("; ") + ". Si están bien, vuelve a tocar Guardar."); return false; }
        return g.medir(s, { fecha: f, peso: p, estatura: h }, m && m.fecha).then(function () { aviso("Medición guardada"); listo(); });
      });
    if (m) $("#fiBorra", v).onclick = function () { if (!confirm("¿Eliminar la medición del " + fecha(m.fecha) + "?")) return; g.borrar(s, m.fecha).then(function () { v.cerrar(); aviso("Medición eliminada"); listo(); }, function () { v.mal("No se pudo eliminar. Intenta de nuevo."); }); };
    $("#fiP", v).focus();
  }

  /* ── Barra del IMC: franjas para su edad y dónde está ── */
  function barra(u) {
    const cs = K.cortes(u.meses).filter(function (c) { return c[0] !== "delgadez2"; }), v = function (z) { return u.adulto ? z : K.valor("imc", u.sexo, u.meses, z); };
    const L = cs.slice(0, -1).map(function (c) { return v(c[1]); }), a = L[0] - (L[1] - L[0]) * .45, b = L[L.length - 1] + (L[1] - L[0]) * .55;
    const x = function (n) { return Math.max(5, Math.min(95, (n - a) / (b - a) * 100)).toFixed(2); }, pts = [a].concat(L, b);
    return '<div class="nu-bar" role="img" aria-label="IMC ' + n1(u.imc) + ", " + e(u.estado.nombre) + '"><i class="nu-pin" style="left:' + x(u.imc) + '%"><b>' + n1(u.imc) + '</b></i><div class="nu-seg">' + cs.map(function (c, k) { return '<span class="z-' + c[0] + (c[0] === u.id || (u.id === "delgadez2" && c[0] === "delgadez") ? " on" : "") + '" style="flex:' + (pts[k + 1] - pts[k]).toFixed(2) + '"></span>'; }).join("") + "</div>" + L.map(function (l) { return '<u style="left:' + x(l) + '%">' + n1(l) + "</u>"; }).join("") + "</div>";
  }

  /* ── Curvas de la OMS ── */
  const IND = { imc: { t: "IMC", u: "", z: [-2, 0, 1, 2, 3], d: "Compara su peso con su estatura y su edad." }, talla: { t: "Estatura", u: " cm", z: [-2, 0, 2, 3], d: "Muestra si crece al ritmo esperado para su edad." }, peso: { t: "Peso", u: " kg", z: [-2, 0, 2, 3], d: "La OMS solo lo usa hasta los 10 años. Después se mira el IMC." } };
  const campo = { imc: "imc", talla: "estatura", peso: "peso" };
  const enCurva = function (l, ind) { return l.filter(function (p) { return !p.adulto && !p.falta && (ind !== "peso" || p.meses <= 120); }); };
  function curva(l, ind, todo, ancho) {
    const pts = enCurva(l, ind); if (!pts.length) return "";
    const s = pts[0].sexo, u = pts[pts.length - 1], fin = ind === "peso" ? 120 : 228, W = Math.max(290, Math.min(760, ancho || 340)), H = W < 500 ? 320 : 360, m = { l: 34, r: W < 500 ? 74 : 92, t: 14, b: 40 };
    let a = 36, b = fin; if (!todo) { const c = (pts[0].meses + u.meses) / 2, r = Math.max(12, (u.meses - pts[0].meses) / 2 + 8); a = Math.max(36, c - r); b = Math.min(fin, Math.max(c + r, a + 2 * r)); if (b - a < 2 * r) a = Math.max(36, b - 2 * r); }
    const V = function (x, z) { return K.valor(ind, s, x, z); }, xs = []; for (let x = a; x < b; x += (b - a) / 48) xs.push(x); xs.push(b);
    const vals = pts.map(function (p) { return p[campo[ind]]; }); let lo = Math.min.apply(null, xs.map(function (x) { return V(x, -3); }).concat(vals)), hi = Math.max.apply(null, xs.map(function (x) { return V(x, 3); }).concat(vals)); const pad = (hi - lo) * .04; lo -= pad; hi += pad;
    const f = function (n) { return n.toFixed(1); }, X = function (x) { return m.l + (x - a) / (b - a) * (W - m.l - m.r); }, Y = function (v) { return m.t + (hi - v) / (hi - lo) * (H - m.t - m.b); };
    const linea = function (z) { return xs.map(function (x) { return f(X(x)) + "," + f(Y(V(x, z))); }); };
    const franja = function (z1, z2, c) { return '<path class="' + c + '" d="M' + linea(z1).join("L") + "L" + linea(z2).reverse().join("L") + 'Z"/>'; };
    const chico = u.meses <= 60, imc = ind === "imc", topes = imc ? (chico ? [[1, "c-riesgo"], [2, "c-sobre"], [3, "c-alto"]] : [[1, "c-sobre"], [2, "c-alto"]]) : [];
    const bandas = '<rect class="' + (imc ? "c-alto" : "c-sano") + '" x="' + m.l + '" y="' + m.t + '" width="' + (W - m.l - m.r) + '" height="' + (H - m.t - m.b) + '"/>' + (imc ? topes.slice(0, -1).map(function (t, k) { return franja(t[0], topes[k + 1][0], t[1]); }).join("") + franja(-2, 1, "c-sano") : "") + '<path class="c-bajo" d="M' + f(X(a)) + "," + (H - m.b) + "L" + linea(-2).join("L") + "L" + f(X(b)) + "," + (H - m.b) + 'Z"/>';
    const paso = function (p) { const q = Math.pow(10, Math.floor(Math.log10(p))); return [1, 2, 5, 10].map(function (k) { return k * q; }).find(function (k) { return k >= p; }); }, st = paso((hi - lo) / 5), ys = []; for (let y = Math.ceil(lo / st) * st; y <= hi; y += st) ys.push(y);
    const an = (b - a) / 12, pa = an > 9 ? 3 : an > 5 ? 2 : 1, xt = []; for (let y = Math.ceil(a / 12 / pa) * pa; y * 12 <= b; y += pa) xt.push(y);
    const nombres = imc ? (chico ? [[-2.55, "Delgadez"], [-.5, "Adecuado"], [1.5, "Riesgo"], [2.5, "Sobrepeso"], [3.4, "Obesidad"]] : [[-2.55, "Delgadez"], [-.5, "Adecuado"], [1.5, "Sobrepeso"], [2.55, "Obesidad"]]) : [[-2.6, ind === "peso" ? "Bajo" : "Baja"], [0, "Promedio"], [2.6, ind === "peso" ? "Alto" : "Alta"]];
    let ult = H; const etq = nombres.map(function (n) { return [Math.max(m.t + 10, Math.min(H - m.b - 4, Y(V(b, n[0])) + 4)), n[1]]; }).sort(function (p, q) { return q[0] - p[0]; }).map(function (n) { const y = Math.min(n[0], ult - 15); ult = y; return '<text class="c-et" x="' + (W - m.r + 8) + '" y="' + f(y) + '">' + n[1] + "</text>"; }).join("");
    const P = pts.map(function (p) { return [X(p.meses), Y(p[campo[ind]])]; });
    return '<div class="nu-svg"><svg viewBox="0 0 ' + W + " " + H + '" role="img" aria-label="' + IND[ind].t + " por edad. Última medición: " + n1(u[campo[ind]]) + IND[ind].u + '">' + bandas +
      ys.map(function (y) { return '<line class="c-gr" x1="' + m.l + '" x2="' + (W - m.r) + '" y1="' + f(Y(y)) + '" y2="' + f(Y(y)) + '"/><text class="c-tk" text-anchor="end" x="' + (m.l - 7) + '" y="' + f(Y(y) + 4) + '">' + n1(y) + "</text>"; }).join("") +
      IND[ind].z.filter(function (z) { return !(imc && z === 3 && !chico); }).map(function (z) { return '<path class="' + (z === 0 ? "c-med" : "c-ln") + '" d="M' + linea(z).join("L") + '"/>'; }).join("") +
      xt.map(function (y) { return '<text class="c-tk" text-anchor="middle" x="' + f(X(y * 12)) + '" y="' + (H - m.b + 17) + '">' + y + "</text>"; }).join("") + '<text class="c-tk" text-anchor="middle" x="' + f((m.l + W - m.r) / 2) + '" y="' + (H - 4) + '">Edad en años</text>' + etq +
      '<line class="c-guia" y1="' + m.t + '" y2="' + (H - m.b) + '" x1="-9" x2="-9"/><path class="c-at" d="M' + P.map(function (p) { return f(p[0]) + "," + f(p[1]); }).join("L") + '"/>' + P.map(function (p, k) { const u = k === P.length - 1; return '<circle class="c-pt' + (u ? " ult" : "") + '" cx="' + f(p[0]) + '" cy="' + f(p[1]) + '" r="' + (u ? 7 : W < 500 ? 3.5 : 4.5) + '"/>'; }).join("") + '</svg><div class="nu-tip" hidden></div></div>';
  }
  function tocar(box, l, ind) { // el punto más cercano al dedo o al cursor
    const sv = $(".nu-svg svg", box); if (!sv) return; const tip = $(".nu-tip", box), g = $(".c-guia", box), pts = enCurva(l, ind), cs = $$(".c-pt", sv);
    const guia = function (x) { g.setAttribute("x1", x); g.setAttribute("x2", x); };
    const mov = function (ev) {
      const r = sv.getBoundingClientRect(), W = sv.viewBox.baseVal.width, k = r.width / W, x = (ev.clientX - r.left) / k; let n = 0; cs.forEach(function (c, j) { if (Math.abs(c.getAttribute("cx") - x) < Math.abs(cs[n].getAttribute("cx") - x)) n = j; });
      const p = pts[n], cx = +cs[n].getAttribute("cx"); guia(cx); tip.hidden = false; tip.innerHTML = "<b>" + n1(p[campo[ind]]) + (ind === "imc" ? " de IMC" : IND[ind].u) + "</b><span>" + fecha(p.fecha) + "</span><span>" + n1(p.peso) + " kg, " + n1(p.estatura) + " cm</span>";
      tip.style.left = Math.max(4, Math.min(r.width - tip.offsetWidth - 4, cx * k - tip.offsetWidth / 2)) + "px"; tip.style.top = Math.max(2, cs[n].getAttribute("cy") * k - tip.offsetHeight - 14) + "px";
    };
    sv.addEventListener("pointermove", mov); sv.addEventListener("pointerdown", mov); sv.addEventListener("pointerleave", function (ev) { if (ev.pointerType === "mouse") { tip.hidden = true; guia(-9); } });
  }

  /* ── Crecimiento de un deportista ── g: guardador, o nada si solo mira */
  const cu = { ind: "imc", todo: false };
  const cambio = function (n, un) { return Math.abs(n) < .05 ? "Igual que la anterior" : (n > 0 ? "+" : "−") + n1(Math.abs(n)) + un + " desde la anterior"; };
  const NOTA = '<p class="nu-pie">Calculado con los patrones de crecimiento de la Organización Mundial de la Salud (2006 y 2007). Es una orientación y no reemplaza la valoración de un pediatra o nutricionista.</p>';
  function crecimiento(box, s, o) {
    o = o || {}; const g = o.guardar, club = o.rol === "club" || o.rol === "profe", r = resumen(s), l = r.l, u = r.u, al = r.al, nombre = e(primero(s)), otra = function () { crecimiento(box, s, o); };
    const medir = g ? '<button type="button" class="btn btn-primary" data-n="medir">' + i("ruler-vertical") + " Registrar medición</button>" : "";
    const enlaza = function () { $$("[data-n]", box).forEach(function (b) { b.onclick = function () { ({ medir: function () { medirUno(s, g, null, otra); }, wa: function () { avisar(s, o.club, u, al); } })[b.dataset.n](); }; }); $$("[data-ed]", box).forEach(function (b) { b.onclick = function () { medirUno(s, g, l.find(function (x) { return x.fecha === b.dataset.ed; }), otra); }; }); $$("[data-sexo]", box).forEach(function (b) { b.onclick = function () { b.disabled = true; g.sexo(s, b.dataset.sexo).then(otra, function () { b.disabled = false; aviso("No se pudo guardar. Intenta de nuevo.", 1); }); }; }); };
    if (!u) { box.innerHTML = '<div class="fi-t fi-nada">' + i("ruler-vertical") + "<h3>Aún no hay mediciones</h3><p>" + (g ? "Registra el peso y la estatura de " + nombre + " y verás aquí su curva de crecimiento." : "Cuando el club registre el peso y la estatura de " + nombre + ", verás aquí su curva de crecimiento.") + "</p>" + medir + "</div>"; enlaza(); return; }
    const p = l.length > 1 ? l[l.length - 2] : null;
    const nums = '<dl class="nu-nums"><div><dt>Peso</dt><dd>' + n1(u.peso) + "<i> kg</i></dd>" + (p ? "<span>" + cambio(u.peso - p.peso, " kg") + "</span>" : "") + "</div><div><dt>Estatura</dt><dd>" + n1(u.estatura) + "<i> cm</i></dd>" + (p ? "<span>" + cambio(u.estatura - p.estatura, " cm") + "</span>" : "") + "</div><div><dt>IMC</dt><dd>" + n1(u.imc) + "</dd>" + (u.sano ? "<span>Adecuado: " + n1(u.sano[0] / Math.pow(u.estatura / 100, 2)) + " a " + n1(u.sano[1] / Math.pow(u.estatura / 100, 2)) + "</span>" : "") + "</div></dl>";
    const tabla = function () { const hayEstado = l.some(function (x) { return x.estado; }); return '<div class="nu-tw"><table class="nu-tb"><thead><tr><th>Fecha</th><th>Peso</th><th>Estatura</th><th>IMC</th>' + (hayEstado ? "<th>Estado</th>" : "") + "</tr></thead><tbody>" + l.slice().reverse().map(function (x) { const t = fecha(x.fecha, 1) + " " + x.fecha.slice(0, 4); return "<tr><td>" + (g ? '<button type="button" class="fi-lnk" data-ed="' + x.fecha + '" aria-label="Corregir la medición del ' + fecha(x.fecha) + '">' + t + "</button>" : t) + "</td><td>" + n1(x.peso) + " kg</td><td>" + n1(x.estatura) + " cm</td><td>" + n1(x.imc) + "</td>" + (hayEstado ? "<td>" + (x.estado ? chip(x.estado.nivel, club ? x.estado.nombre : x.estado.familia) : "") + "</td>" : "") + "</tr>"; }).join("") + "</tbody></table></div>" + (g ? '<p class="fi-gris">Toca una fecha para corregirla.</p>' : ""); };
    if (u.falta) {
      const f = u.falta;
      box.innerHTML = '<div class="nu-hero sin"><div class="nu-h1"><div><small>Última medición, ' + fecha(u.fecha) + "</small><h3>" + (f === "genero" ? "Falta un dato para ver su curva" : f === "nacimiento" ? "Falta su fecha de nacimiento" : "Aún no tiene 3 años") + "</h3></div></div><p>" +
        (f === "genero" ? "La OMS usa curvas distintas para hombres y mujeres. " + (g ? "Indica el sexo de " + nombre + ":" : "Pídele al club que complete el sexo en la ficha.") : f === "nacimiento" ? "Con ella se compara su crecimiento con el de otros de su edad." : "Las curvas de la app empiezan a los 3 años.") + "</p>" + (f === "genero" && g ? '<div class="nu-sexo"><button type="button" class="btn" data-sexo="Masculino">Hombre</button><button type="button" class="btn" data-sexo="Femenino">Mujer</button></div>' : "") + nums + "</div>" +
        (medir ? '<div class="fi-botones">' + medir + "</div>" : "") + '<div class="fi-t"><h3>Mediciones</h3>' + tabla() + "</div>"; enlaza(); return;
    }
    const rec = K.recomendar(u, al), grupo = u.meses < 144 ? (u.sexo === "f" ? "niñas de su edad" : "niños de su edad") : "jóvenes de su edad y sexo", niv = K.nivel(u, al);
    const frase = u.adulto ? "Es la clasificación de la OMS para mayores de 19 años." : "De cada 100 " + grupo + ", " + u.percentil + (u.percentil === 1 ? " tiene" : " tienen") + " un IMC menor que el suyo.";
    const recs = function (t, ic, x) { return '<div class="fi-t nu-rec"><h3>' + i(ic) + t + "</h3><ul>" + x.map(function (q) { return "<li><b>" + q[0] + "</b><span>" + q[1] + "</span></li>"; }).join("") + "</ul></div>"; };
    const meses = Array.from({ length: 12 }, function (_, k) { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 11 + k); return iso(d).slice(0, 7); });
    const tel = s.telefono || s.emergenciaTelefono;
    box.innerHTML = '<div class="nu-hero ' + u.estado.nivel + '"><div class="nu-h1"><div><small>Estado nutricional, ' + fecha(u.fecha) + "</small><h3>" + e(club ? u.estado.nombre : u.estado.familia) + '</h3></div><span class="nu-sello">' + i(NIV[u.estado.nivel][1]) + "</span></div><p>" + frase + (!club && u.id !== "ok" ? " La OMS lo llama “" + u.estado.nombre.toLowerCase() + "”." : "") + "</p>" + barra(u) + nums + "</div>" +
      al.map(function (x) { const inf = x.nivel === "info"; return '<div class="nu-av ' + (inf ? "info" : x.nivel) + '">' + i(inf ? "arrow-trend-up" : NIV[x.nivel][1]) + "<div><b>" + e(x.t) + "</b><span>" + e(x.d) + "</span></div></div>"; }).join("") +
      (rec.consulta ? '<div class="nu-con' + (niv === "alto" ? "" : " leve") + '">' + i("user-doctor") + "<div><b>Qué hacer ahora</b><span>" + rec.consulta + "</span></div></div>" : "") +
      (g ? '<div class="fi-botones">' + medir + (tel ? '<button type="button" class="btn fi-wa" data-n="wa"><i class="fa-brands fa-whatsapp"></i> Enviar a la familia</button>' : "") + "</div>" : "") +
      (u.adulto ? "" : '<div class="fi-t nu-cur"><div class="nu-ch"><h3>Curva de crecimiento de ' + nombre + '</h3><div class="fi-seg">' + Object.keys(IND).filter(function (k) { return k !== "peso" || u.meses <= 120; }).map(function (k) { return '<button type="button" data-i="' + k + '">' + IND[k].t + "</button>"; }).join("") + '</div></div><p class="fi-gris nu-d"></p><div class="nu-c"></div><div class="nu-ley"><span><i class="ln"></i>' + nombre + '</span><span><i class="md"></i>Promedio de su edad</span><button type="button" class="fi-lnk nu-todo"></button></div></div>') +
      '<div class="fi-rejilla">' + (club ? recs("En la cancha", "futbol", rec.cancha) : "") + recs("En casa", "house", rec.casa) + "</div>" +
      '<div class="fi-t"><div class="nu-ch"><h3>Seguimiento mensual</h3>' + (u.velocidad > 0 && !u.adulto ? '<span class="fi-gris">Crece ' + n1(u.velocidad) + " cm por año</span>" : "") + '</div><div class="nu-meses">' + meses.map(function (ym) { const x = l.filter(function (q) { return q.fecha.slice(0, 7) === ym && q.estado; }).pop(); return '<div class="' + (x ? x.estado.nivel : "no") + '" title="' + (x ? e(x.estado.nombre) : "Sin medición") + '"><i>' + (x ? i(NIV[x.estado.nivel][1]) : "") + "</i>" + MES[+ym.slice(5) - 1].slice(0, 3) + "</div>"; }).join("") + "</div>" + tabla() + '<p class="fi-gris">' + (r.medido ? "La medición de este mes ya está." : "Falta la medición de este mes.") + "</p></div>" + NOTA;
    enlaza(); if (u.adulto) return;
    if (cu.ind === "peso" && u.meses > 120) cu.ind = "imc";
    const c = $(".nu-c", box), dib = function () { $$("[data-i]", box).forEach(function (b) { const on = b.dataset.i === cu.ind; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); $(".nu-d", box).textContent = IND[cu.ind].d; c.innerHTML = curva(l, cu.ind, cu.todo, c.clientWidth); $(".nu-todo", box).textContent = cu.todo ? "Ver de cerca" : "Ver de los 3 a los " + (cu.ind === "peso" ? 10 : 19) + " años"; tocar(c, l, cu.ind); };
    dib(); $$("[data-i]", box).forEach(function (b) { b.onclick = function () { cu.ind = b.dataset.i; dib(); }; }); $(".nu-todo", box).onclick = function () { cu.todo = !cu.todo; dib(); };
    // Si la sección estaba oculta o el celular gira, la curva se ajusta al ancho nuevo.
    if (window.ResizeObserver) { let w = c.clientWidth; new ResizeObserver(function (_, ob) { if (!c.isConnected) return ob.disconnect(); if (c.clientWidth && Math.abs(c.clientWidth - w) > 8) { w = c.clientWidth; dib(); } }).observe(c); }
  }

  function telefono(t, club) { let d = String(t || "").replace(/\D/g, ""); if (d && d.length <= 10 && typeof indicativoDePais === "function") d = String(indicativoDePais(club && club.clubPais || "Colombia")).replace(/\D/g, "") + d; return d; }
  function whatsapp(s, club, texto) { const t = telefono(s.telefono || s.emergenciaTelefono, club); if (t) window.open("https://wa.me/" + t + "?text=" + encodeURIComponent(texto), "_blank"); else aviso("La ficha no tiene teléfono.", 1); }
  const saludo = function (s) { return "Hola" + (s.acudiente ? ", " + s.acudiente.split(" ")[0] : "") + ". "; }, delClub = function (c) { return c && c.clubNombre || "tu club"; };
  function avisar(s, club, u, al) {
    const rec = K.recomendar(u, al);
    whatsapp(s, club, saludo(s) + "Este es el crecimiento de *" + primero(s) + "* en " + delClub(club) + ", medido el " + fecha(u.fecha) + ":\n\n• Peso: " + n1(u.peso) + " kg\n• Estatura: " + n1(u.estatura) + " cm\n• Estado: *" + u.estado.familia + "*\n" + (rec.consulta ? "\n" + rec.consulta + "\n" : "") + "\nEn casa:\n" + rec.casa.slice(0, 3).map(function (x) { return "• " + x[0] + ". " + x[1]; }).join("\n") + "\n\nEs una orientación, no un diagnóstico médico.");
  }

  /* ── Tarjetas de datos ── cada fila: [nombre, valor, avisar si falta] */
  function tarjeta(t, ic, filas, extra) {
    const hay = filas.filter(function (f) { return f && f[1]; }), falta = filas.filter(function (f) { return f && !f[1] && f[2]; }).map(function (f) { return f[0].toLowerCase(); });
    if (!hay.length && !falta.length && !extra) return "";
    return '<div class="fi-t"><h3>' + i(ic) + t + '</h3><dl class="fi-datos">' + hay.map(function (f) { return "<div><dt>" + f[0] + "</dt><dd" + (f[3] ? ' class="' + f[3] + '"' : "") + ">" + e(f[1]) + "</dd></div>"; }).join("") + "</dl>" + (extra || "") + (falta.length ? '<p class="fi-falta">Falta: ' + falta.join(", ") + ".</p>" : "") + "</div>";
  }
  function asistencia(s) {
    const t = s.entrenamientosProgramados || 0; if (!t) return ""; const a = s.entrenamientosAsistidos || 0, p = Math.min(100, Math.round(a / t * 100));
    return '<div class="fi-asis"><div><span>Asistencia</span><b>' + a + " de " + t + " entrenamientos</b></div><i><u class=\"" + (p >= 80 ? "ok" : p >= 50 ? "ojo" : "alto") + '" style="width:' + p + '%"></u></i></div>';
  }
  function datos(s, rol) {
    const club = rol === "club", ed = edad(s), ale = String(s.alergias || "").trim(), nada = /^(no|ningun[ao]?|n\/?a|-)\.?$/i.test(ale);
    return '<div class="fi-rejilla">' +
      tarjeta("Deportivo", "futbol", [["Categoría", s.categoria, club], ["Posición", s.posicion, club], ["Pie hábil", s.pieHabil], ["Camiseta", s.camiseta], ["Talla", s.talla], ["Club anterior", s.experiencia]], asistencia(s)) +
      tarjeta("Personal", "id-card", [["Nacimiento", esFecha(s.fechaNacimiento) ? fecha(s.fechaNacimiento) + (ed != null ? " (" + ed + " años)" : "") : "", club], ["Sexo", s.genero, club], club && ["Documento", s.documento && [s.tipoDocumento, s.documento].filter(Boolean).join(" "), 1], club && ["Ciudad", s.ciudad], club && ["Dirección", s.direccion], ["Colegio", s.colegio], ["Jornada", s.jornada]]) +
      tarjeta("Salud y emergencia", "kit-medical", [["Alergias o condiciones", ale || "", club, nada ? "" : "fi-ojo"], ["Grupo sanguíneo", s.grupoSanguineo, club], ["EPS o seguro", s.eps, club], ["En emergencia", [s.emergenciaNombre, s.emergenciaTelefono].filter(Boolean).join(", "), club]]) +
      (rol === "portal" ? "" : tarjeta("Familia", "people-roof", [["Acudiente", s.acudiente, club], ["Teléfono", s.telefono, club], rol !== "profe" && ["Correo", s.correo], club && ["Fotos y videos", s.autorizacionImagen ? "Autorizados" : "Sin autorización"], club && ["Uso de datos", s.autorizacionDatos ? "Autorizado" : "Sin autorización"], club && ["Observaciones", s.observaciones]])) + "</div>";
  }
  function urgencia(s, club) {
    const f = [[s.emergenciaNombre || "Contacto de emergencia", s.emergenciaTelefono], [s.acudiente || "Acudiente", s.telefono]].filter(function (x) { return x[1]; });
    ventana("Urgencia de " + primero(s), '<div class="fi-urg">' + (f.map(function (x) { return '<a class="btn btn-primary btn-block" href="tel:+' + telefono(x[1], club) + '">' + i("phone") + "<span>Llamar a " + e(x[0]) + "<small>" + e(x[1]) + "</small></span></a>"; }).join("") || '<p class="fi-gris">La ficha no tiene teléfonos. Avísale al club.</p>') + "</div>" + '<dl class="fi-datos">' + [["Grupo sanguíneo", s.grupoSanguineo], ["Alergias o condiciones", s.alergias], ["EPS o seguro", s.eps], ["Edad", edad(s) != null && edad(s) + " años"]].map(function (x) { return "<div><dt>" + x[0] + "</dt><dd>" + e(x[1] || "Sin dato") + "</dd></div>"; }).join("") + "</dl>");
  }

  /* ── Alimentación y receta de la semana ── */
  function comida(box, s) {
    const ed = edad(s), b = bandaEdad(ed), g = GUIA_NUTRICIONAL[b], r = recetaDeLaSemana();
    box.innerHTML = '<div class="fi-t"><h3>' + i("apple-whole") + 'Qué comer a su edad</h3><p class="fi-gris">' + e(NOMBRE_BANDA[b]) + ". " + e(g.enfoque) + '</p><ul class="fi-tips">' + g.tips.map(function (t) { return "<li>" + i("check") + "<span>" + e(t) + "</span></li>"; }).join("") + '</ul></div><div class="fi-t"><h3>' + i("utensils") + 'Receta de la semana</h3><p class="fi-gris">' + e(r.titulo) + '. Cambia sola cada semana.</p><div class="fi-menu">' + [["Desayuno", "mug-hot", r.desayuno], ["Almuerzo", "bowl-food", r.almuerzo], ["Merienda", "carrot", r.snack], ["Cena", "moon", r.cena]].map(function (c) { return "<div>" + i(c[1]) + "<b>" + c[0] + "</b><span>" + e(c[2]) + "</span></div>"; }).join("") + '</div></div><p class="nu-pie">Guía general con alimentos fáciles de conseguir. No reemplaza un plan hecho por un nutricionista.</p>';
  }

  /* ── La ficha completa ──
     o: { rol, club, guardar, pago: {texto, clase}, acciones: [[clave, icono, texto, clase]], alTocar: fn(clave), pestanas: [[id, texto, fn(caja)]] } */
  const quePestana = {}, chipPago = function (p) { return chip({ ok: "ok", warn: "ojo", bad: "alto" }[p.clase], p.texto); };
  function pintar(caja, s, o) {
    const club = o.club || {}, cat = typeof chipCategoria === "function" ? chipCategoria(s.categoria, club.categoriasPersonalizadas, club.categoriasEstandar) : s.categoria ? '<span class="fi-chip sin">' + e(s.categoria) + "</span>" : "", ed = edad(s), est = s.estado || "Activo";
    const T = [["datos", "Datos", function (c) { c.innerHTML = datos(s, o.rol); if (o.alDatos) o.alDatos(c); }], ["crecimiento", "Crecimiento", function (c) { crecimiento(c, s, o); }]].concat(o.rol === "profe" ? [] : [["comida", "Alimentación", function (c) { comida(c, s); }]]);
    (o.pestanas || []).forEach(function (t) { T.splice(t[3] == null ? T.length : t[3], 0, t); });
    const clave = o.clave || o.rol; if (!T.some(function (t) { return t[0] === quePestana[clave]; })) quePestana[clave] = "datos";
    const acc = (o.acciones || []).slice(); if ((s.telefono || s.emergenciaTelefono) && (o.rol === "club" || o.rol === "profe")) acc.push(["wa", "", "WhatsApp", "fi-wa"]); if (o.rol === "club" || o.rol === "profe") acc.unshift(["urgencia", "phone", "Urgencia", "fi-urgente"]);
    if (o.alSalir && $(".fi-cuerpo", caja)) o.alSalir($(".fi-cuerpo", caja));
    caja.classList.add("fi");
    caja.innerHTML = '<div class="fi-cab"><div class="fi-top"><img class="fi-foto" alt="" src=""><div class="fi-quien"><h2>' + e(s.nombre || "Sin nombre") + "</h2><p>" + [ed != null && ed + " años", s.posicion && e(s.posicion)].filter(Boolean).join(", ") + '</p><div class="fi-chips">' + cat + (s.camiseta ? '<span class="fi-chip sin">Camiseta ' + e(s.camiseta) + "</span>" : "") + (o.rol === "club" && est !== "Activo" ? chip("ojo", est === "Pausa" ? "En pausa" : est) : "") + (o.pago ? '<span class="fi-pago">' + chipPago(o.pago) + "</span>" : "") + "</div></div></div>" + (acc.length ? '<div class="fi-acc">' + acc.map(function (a) { return '<button type="button" class="btn ' + (a[3] || "btn-ghost") + '" data-fi="' + a[0] + '">' + (a[0] === "wa" ? '<i class="fa-brands fa-whatsapp"></i>' : i(a[1])) + " " + a[2] + "</button>"; }).join("") + "</div>" : "") + '</div><div class="fi-seg fi-tabs" role="tablist">' + T.map(function (t) { return '<button type="button" role="tab" data-ft="' + t[0] + '">' + t[1] + "</button>"; }).join("") + '</div><div class="fi-cuerpo" role="tabpanel"></div>';
    aplicarAvatarOFoto($(".fi-foto", caja), s.fotoUrl, club, s.camiseta);
    const cuerpo = $(".fi-cuerpo", caja), ver = function (mover) { const t = T.find(function (x) { return x[0] === quePestana[clave]; }); $$("[data-ft]", caja).forEach(function (b) { const on = b.dataset.ft === t[0]; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); if (on && mover !== 0) { const q = b.parentNode; q.scrollLeft = b.offsetLeft - (q.clientWidth - b.offsetWidth) / 2; } }); if (o.alSalir) o.alSalir(cuerpo); cuerpo.innerHTML = ""; t[2](cuerpo); };
    $$("[data-ft]", caja).forEach(function (b) { b.onclick = function () { quePestana[clave] = b.dataset.ft; ver(); }; });
    $$("[data-fi]", caja).forEach(function (b) { b.onclick = function () { const k = b.dataset.fi; if (k === "urgencia") urgencia(s, club); else if (k === "wa") whatsapp(s, club, saludo(s) + "Te escribimos de " + delClub(club) + " por " + (s.nombre || "tu deportista") + ". "); else o.alTocar(k); }; });
    ver();
    return { ir: function (t) { quePestana[clave] = t; ver(); } };
  }

  /* Tarjeta corta para la pantalla de inicio */
  function mini(caja, s, alTocar) {
    const r = resumen(s), u = r.u; if (!u || !u.estado) { caja.hidden = true; return; }
    caja.hidden = false; caja.innerHTML = '<button type="button" class="nu-mini ' + u.estado.nivel + '"><span class="nu-sello">' + i(NIV[u.estado.nivel][1]) + '</span><span class="fi-crece"><small>Crecimiento</small><b>' + e(u.estado.familia) + "</b><small>" + n1(u.peso) + " kg, " + n1(u.estatura) + " cm. " + fecha(u.fecha, 1) + "</small></span><em>Ver curva</em></button>"; $("button", caja).onclick = alTocar;
  }

  /* ── Todo el grupo ── o: { club, guardar, abrir(s), titulo } */
  const foto = function (s, club) { return '<img class="fi-mini-foto" alt="" src="' + e(s.fotoUrl || avatarJerseyDataUrl(club, s.camiseta)) + '">'; };
  const porNombre = function (a, b) { return String(a.nombre || "").localeCompare(String(b.nombre || "")); };
  const gu = { tab: "todos", cat: "", q: "" };
  function grupo(caja, socios, o) {
    const act = socios.filter(function (s) { return s.estado !== "Inactivo"; }), cats = Array.from(new Set(act.map(function (s) { return s.categoria; }).filter(Boolean))).sort(function (a, b) { return a.localeCompare(b, "es", { numeric: true }); });
    if (gu.cat && cats.indexOf(gu.cat) < 0) gu.cat = "";
    const todo = act.filter(function (s) { return !gu.cat || s.categoria === gu.cat; }).map(resumen), n = function (f) { return todo.filter(f).length; }, nv = function (k) { return n(function (r) { return r.nivel === k; }); }, sin = n(function (r) { return !r.nivel; }), otra = function () { grupo(caja, socios, o); };
    const sinSexo = act.filter(function (s) { return !sexoDe(s); });
    if (!act.length) { caja.innerHTML = '<p class="fi-gris">Aún no hay deportistas.</p>'; return; }
    const ley = [["ok", "Todo bien", nv("ok")], ["ojo", "Acompañar", nv("ojo")], ["alto", "Pedir consulta", nv("alto")]].concat(sin ? [["sin", "Sin datos", sin]] : []);
    caja.classList.add("fi");
    caja.innerHTML = '<div class="nu-pan"><div class="nu-ph"><div><small>' + e(gu.cat || o.titulo || "Todo el club") + "</small><h3>" + nv("ok") + " de " + todo.length + ' con estado adecuado</h3></div><button type="button" class="btn md-am" data-g="medir">' + i("ruler-vertical") + ' Medir al grupo</button></div><div class="nu-dist">' + ley.filter(function (x) { return x[2]; }).map(function (x) { return '<i class="' + x[0] + '" style="flex:' + x[2] + '"></i>'; }).join("") + '</div><div class="nu-dl">' + ley.map(function (x) { return '<div><i class="' + x[0] + '"></i><b>' + x[2] + "</b>" + x[1] + "</div>"; }).join("") + "</div></div>" +
      (sinSexo.length ? '<button type="button" class="nu-av ojo fi-completar" data-g="sexo">' + i("circle-exclamation") + "<div><b>Falta el sexo de " + sinSexo.length + (sinSexo.length === 1 ? " deportista" : " deportistas") + "</b><span>La OMS usa curvas distintas para hombres y mujeres. Toca aquí y complétalo en un minuto.</span></div></button>" : "") +
      '<div class="fi-filtros"><div class="fi-seg">' + [["todos", "Todos", todo.length], ["atencion", "Atención", nv("alto") + nv("ojo")], ["medir", "Por medir", n(function (r) { return !r.medido; })]].map(function (t) { return '<button type="button" data-gt="' + t[0] + '" class="' + (gu.tab === t[0] ? "on" : "") + '" aria-pressed="' + (gu.tab === t[0]) + '">' + t[1] + " <small>" + t[2] + "</small></button>"; }).join("") + '</div>' + (cats.length > 1 ? '<select aria-label="Categoría"><option value="">Todas las categorías</option>' + cats.map(function (c) { return "<option" + (c === gu.cat ? " selected" : "") + ">" + e(c) + "</option>"; }).join("") + "</select>" : "") + '<input type="search" placeholder="Buscar deportista" aria-label="Buscar deportista" value="' + e(gu.q) + '"></div><div class="fi-t fi-lista"></div><p class="nu-pie">Información de salud confidencial. Úsala para cuidar al deportista y no la comentes delante del grupo. Es una orientación, no un diagnóstico.</p>';
    const lista = $(".fi-lista", caja), orden = { alto: 0, ojo: 1, ok: 3 };
    const ver = function () {
      const q = gu.q.toLowerCase().trim(), l = todo.filter(function (r) { return (gu.tab === "todos" || (gu.tab === "medir" ? !r.medido : r.nivel === "alto" || r.nivel === "ojo")) && String(r.s.nombre || "").toLowerCase().indexOf(q) >= 0; }).sort(function (a, b) { return (orden[a.nivel] == null ? 2 : orden[a.nivel]) - (orden[b.nivel] == null ? 2 : orden[b.nivel]) || porNombre(a.s, b.s); });
      lista.innerHTML = l.map(function (r) { const av = r.al[0]; return '<button type="button" class="fi-fila" data-s="' + e(r.s.id) + '">' + foto(r.s, o.club) + '<span class="fi-crece"><b>' + e(r.s.nombre || "Sin nombre") + "</b><small>" + e(r.s.categoria || "Sin categoría") + (r.u ? ". IMC " + n1(r.u.imc) + ", " + fecha(r.u.fecha, 1) : "") + (r.u && !r.medido ? '. <em>Falta este mes</em>' : "") + "</small>" + (av ? '<small class="' + av.nivel + '">' + e(av.t) + "</small>" : "") + "</span>" + chip(r.u && r.u.estado && r.u.estado.nivel, r.texto) + "</button>"; }).join("") || '<p class="fi-gris">' + (gu.tab === "medir" ? "Todos están medidos este mes." : "No hay deportistas aquí.") + "</p>";
      $$("[data-s]", lista).forEach(function (b) { b.onclick = function () { o.abrir(act.find(function (s) { return s.id === b.dataset.s; })); }; });
    };
    ver();
    $$("[data-gt]", caja).forEach(function (b) { b.onclick = function () { gu.tab = b.dataset.gt; otra(); }; });
    const sel = $("select", caja); if (sel) sel.onchange = function () { gu.cat = sel.value; otra(); if (o.alFiltrar) o.alFiltrar(); };
    $("input", caja).oninput = function () { gu.q = this.value; ver(); };
    $$("[data-g]", caja).forEach(function (b) { b.onclick = function () { if (b.dataset.g === "medir") jornada(act, cats, o, otra); else completarSexo(sinSexo, o, otra); }; });
  }

  // Medición del mes: todo el grupo en una sola pantalla
  function jornada(act, cats, o, listo) {
    const datosJ = {}; let cat = gu.cat || (cats.length === 1 ? cats[0] : ""), f = hoy();
    const escrito = function () { return Object.keys(datosJ).some(function (k) { return datosJ[k].p || datosJ[k].e; }); };
    pantalla("Volver", function (c, h) {
      c.classList.add("fi");
      c.innerHTML = '<div class="fi-t"><h2 class="fi-tit">Medición del mes</h2><p class="fi-gris">Escribe el peso y la estatura. A quien no vino déjalo en blanco.</p><div class="fi-dos fi-jf">' + (cats.length > 1 ? '<div class="field"><label for="fjC">Categoría</label><select id="fjC"><option value="">Todas</option>' + cats.map(function (x) { return "<option" + (x === cat ? " selected" : "") + ">" + e(x) + "</option>"; }).join("") + "</select></div>" : "") + '<div class="field"><label for="fjF">Fecha</label><input type="date" id="fjF" max="' + f + '" value="' + f + '"></div></div>' + COMO + '</div><div class="fi-t fi-lista"></div><div class="fi-pie"><button type="button" class="btn btn-primary btn-block" disabled>Guardar mediciones</button></div>';
      const L = $(".fi-lista", c), b = $(".fi-pie .btn", c), de = function (id) { return act.find(function (s) { return s.id === id; }); };
      const listos = function () { return Object.keys(datosJ).filter(function (k) { return num(datosJ[k].p) && cm(datosJ[k].e); }); };
      const boton = function () { const n = listos().length; b.disabled = !n; b.textContent = n ? "Guardar " + n + (n === 1 ? " medición" : " mediciones") : "Guardar mediciones"; };
      const revisa = function (s) { const d = datosJ[s.id] || {}, p = num(d.p), t = cm(d.e), x = $('[data-r="' + s.id + '"]', L); let mal = ""; if (p && t) { mal = fuera(p, t) || dudasDe(s, f, p, t).join("; "); } if (x) { x.textContent = p && t ? (mal ? (/^Revisa/.test(mal) ? mal : "Revisa: " + mal) : "Listo") : ""; x.className = mal ? "alto" : "bien"; } return mal; };
      const ver = function () {
        const l = act.filter(function (s) { return !cat || s.categoria === cat; }).sort(porNombre);
        L.innerHTML = l.map(function (s) { const r = resumen(s), d = datosJ[s.id] || {}, cj = function (k, t, un) { return '<label><input inputmode="decimal" autocomplete="off" data-j="' + k + '" data-s="' + e(s.id) + '" aria-label="' + t + " de " + e(s.nombre) + '" value="' + e(d[k] || "") + '"><i>' + un + "</i></label>"; }; return '<div class="fi-fila fi-j">' + foto(s, o.club) + '<span class="fi-crece"><b>' + e(s.nombre || "Sin nombre") + "</b><small>" + (r.u ? "Anterior: " + n1(r.u.peso) + " kg y " + n1(r.u.estatura) + " cm" + (r.medido ? ", ya medido este mes" : "") : "Primera medición") + '</small><small data-r="' + e(s.id) + '"></small></span><span class="nu-in">' + cj("p", "Peso", "kg") + cj("e", "Estatura", "cm") + "</span></div>"; }).join("") || '<p class="fi-gris">No hay deportistas en esta categoría.</p>';
        $$("[data-j]", L).forEach(function (x) { x.oninput = function () { (datosJ[x.dataset.s] = datosJ[x.dataset.s] || {})[x.dataset.j] = x.value; boton(); }; x.onblur = function () { revisa(de(x.dataset.s)); }; }); l.forEach(revisa); boton();
      };
      ver(); if ($("#fjC", c)) $("#fjC", c).onchange = function () { cat = this.value; ver(); }; $("#fjF", c).onchange = function () { if (!this.value || this.value > hoy()) this.value = hoy(); f = this.value; ver(); };
      b.onclick = async function () {
        const l = listos().map(de), malo = l.find(function (s) { return fuera(num(datosJ[s.id].p), cm(datosJ[s.id].e)); }); if (malo) { aviso("Revisa los datos de " + malo.nombre + ".", 1); return; }
        const du = l.filter(revisa); if (du.length && !confirm("Revisa los números de " + du.map(function (s) { return s.nombre; }).join(", ") + ". Parecen raros. ¿Los guardas así?")) return;
        b.disabled = true; b.textContent = "Guardando…"; let n = 0;
        try { for (const s of l) { await o.guardar.medir(s, { fecha: f, peso: num(datosJ[s.id].p), estatura: cm(datosJ[s.id].e) }); delete datosJ[s.id]; n++; } aviso(n === 1 ? "Medición guardada" : n + " mediciones guardadas"); if (escrito()) ver(); else h.cerrar(); }
        catch (err) { console.error(err); aviso("No se pudo guardar todo. Lo que falta sigue en pantalla.", 1); ver(); }
        listo();
      };
    }, function () { return !escrito() || confirm("Hay mediciones sin guardar. ¿Salir sin guardarlas?"); });
  }
  function completarSexo(l, o, listo) {
    pantalla("Volver", function (c) {
      c.classList.add("fi"); c.innerHTML = '<div class="fi-t"><h2 class="fi-tit">Completa el sexo</h2><p class="fi-gris">Se guarda apenas tocas. Sirve para comparar a cada uno con la curva que le corresponde.</p></div><div class="fi-t fi-lista">' + l.slice().sort(porNombre).map(function (s) { return '<div class="fi-fila">' + foto(s, o.club) + '<span class="fi-crece"><b>' + e(s.nombre || "Sin nombre") + "</b><small>" + e(s.categoria || "") + '</small></span><span class="fi-seg" data-s="' + e(s.id) + '"><button type="button" data-v="Masculino">Hombre</button><button type="button" data-v="Femenino">Mujer</button></span></div>'; }).join("") + "</div>";
      $$("[data-v]", c).forEach(function (b) { b.onclick = function () { const q = b.parentNode, s = l.find(function (x) { return x.id === q.dataset.s; }); $$("button", q).forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); o.guardar.sexo(s, b.dataset.v).then(listo, function () { b.classList.remove("on"); aviso("No se pudo guardar. Intenta de nuevo.", 1); }); }; });
    });
  }

  return { pintar: pintar, chipPago: chipPago, datos: datos, crecimiento: crecimiento, comida: comida, mini: mini, grupo: grupo, resumen: resumen, guardador: guardador, pantalla: pantalla, aviso: aviso, abrirEn: function (clave, t) { quePestana[clave] = t; }, categoriaGrupo: function () { return gu.cat; } };
})();
