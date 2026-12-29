/* ==========================================================================
   Estado nutricional y crecimiento: cálculo puro, sin pantalla.
   Puntaje Z con el método LMS de la OMS, clasificación, alertas de seguimiento
   y recomendaciones. Es orientación para el club y la familia, no diagnóstico.
   ========================================================================== */
(function (g, f) { if (typeof module === 'object' && module.exports) module.exports = f(require('./oms.js')); else g.CRECE = f(g.OMS); })(this, function (OMS) {
  'use strict';
  const DIA = 864e5, MES = 30.4375, INI = 36, ADULTO = 228;
  const dia = f => { const [a, m, d] = String(f).split('-').map(Number); return Date.UTC(a, m - 1, d); };
  const dias = (a, b) => Math.round((dia(b) - dia(a)) / DIA), meses = (nac, f) => dias(nac, f) / MES;
  const tx = n => String(Math.round(n * 10) / 10).replace('.', ','), imc = (peso, cm) => peso / (cm / 100) ** 2;

  /* ── Método LMS. Más allá de 3 desviaciones, IMC y peso usan el ajuste de la OMS ── */
  function lms(ind, sexo, m) {
    const t = OMS[sexo] && OMS[sexo][ind]; if (!t) return null; const x = m - INI, n = t[0].length - 1; if (!(x >= 0) || x > n) return null;
    const i = Math.min(Math.floor(x), n - 1), p = x - i; return t.map(c => c[i] + (c[i + 1] - c[i]) * p);
  }
  const punto = ([L, M, S], z) => M * Math.pow(1 + L * S * z, 1 / L);
  function valor(ind, sexo, m, z) {
    const k = lms(ind, sexo, m); if (!k) return null; if (ind === 'talla' || Math.abs(z) <= 3) return punto(k, z);
    const s = Math.sign(z), a = punto(k, 3 * s), b = punto(k, 2 * s); return a + (z - 3 * s) * Math.abs(a - b);
  }
  function puntaje(ind, sexo, m, v) {
    const k = lms(ind, sexo, m); if (!k || !(v > 0)) return null; const [L, M, S] = k, z = (Math.pow(v / M, L) - 1) / (L * S); if (ind === 'talla' || Math.abs(z) <= 3) return z;
    const s = Math.sign(z), a = punto(k, 3 * s), b = punto(k, 2 * s); return 3 * s + (v - a) / Math.abs(a - b);
  }
  function percentil(z) { // aproximación de Abramowitz y Stegun
    const t = 1 / (1 + 0.2316419 * Math.abs(z)), d = 0.3989423 * Math.exp(-z * z / 2), p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return 100 * (z > 0 ? 1 - p : p);
  }

  /* ── Clasificación ── nivel: ok, ojo (acompañar) o alto (consultar pronto) */
  const E = {
    delgadez2: { nombre: 'Delgadez severa', familia: 'Muy por debajo de lo esperado', nivel: 'alto', lado: -1 }, delgadez: { nombre: 'Delgadez', familia: 'Por debajo de lo esperado', nivel: 'alto', lado: -1 },
    ok: { nombre: 'Peso adecuado', familia: 'Peso adecuado', nivel: 'ok', lado: 0 }, riesgo: { nombre: 'Riesgo de sobrepeso', familia: 'Un poco por encima de lo esperado', nivel: 'ojo', lado: 1 },
    sobrepeso: { nombre: 'Sobrepeso', familia: 'Por encima de lo esperado', nivel: 'ojo', lado: 1 }, obesidad: { nombre: 'Obesidad', familia: 'Muy por encima de lo esperado', nivel: 'alto', lado: 1 }
  };
  /* Cortes de las franjas, en Z (menores de 19 años) o en IMC (adultos) */
  const cortes = m => m >= ADULTO ? [['delgadez2', 17], ['delgadez', 18.5], ['ok', 25], ['sobrepeso', 30], ['obesidad', Infinity]] : m <= 60 ? [['delgadez2', -3], ['delgadez', -2], ['ok', 1], ['riesgo', 2], ['sobrepeso', 3], ['obesidad', Infinity]] : [['delgadez2', -3], ['delgadez', -2], ['ok', 1], ['sobrepeso', 2], ['obesidad', Infinity]];
  /* Lo adecuado incluye exactamente +1 desviación; en adultos, 25 ya es sobrepeso */
  const clase = (v, m) => cortes(m).find(([k, c]) => m >= ADULTO || c < 0 ? v < c : v <= c)[0];
  const tallaDe = z => z == null ? null : z < -3 ? { id: 'baja2', nombre: 'Talla baja severa', nivel: 'alto' } : z < -2 ? { id: 'baja', nombre: 'Talla baja', nivel: 'alto' } : { id: 'ok', nombre: 'Estatura adecuada', nivel: 'ok' };
  const sexoDe = v => /^m/i.test(v || '') ? 'm' : /^f/i.test(v || '') ? 'f' : '';

  function evaluar({ sexo, nacimiento, fecha, peso, estatura }) {
    peso = +peso; estatura = +estatura; if (!(peso > 0 && estatura > 0) || !nacimiento || !fecha) return null;
    const m = meses(nacimiento, fecha), s = sexoDe(sexo), i = imc(peso, estatura), adulto = m >= ADULTO, o = { fecha, meses: m, sexo: s, adulto, peso, estatura, imc: i };
    if (!adulto && (!s || m < INI)) return Object.assign(o, { falta: s ? 'edad' : 'genero' });
    if (!adulto) { o.zImc = puntaje('imc', s, m, i); o.zTalla = puntaje('talla', s, m, estatura); o.zPeso = puntaje('peso', s, m, peso); o.percentil = Math.min(99, Math.max(1, Math.round(percentil(o.zImc)))); o.talla = tallaDe(o.zTalla); }
    o.id = clase(adulto ? i : o.zImc, m); o.estado = E[o.id];
    const h2 = (estatura / 100) ** 2; o.sano = adulto ? [18.5 * h2, 24.9 * h2] : [valor('imc', s, m, -2) * h2, valor('imc', s, m, 1) * h2];
    return o;
  }

  /* ── Seguimiento: compara mediciones (de la más vieja a la más nueva) ── */
  function alertas(l) {
    const u = l[l.length - 1], out = []; if (!u || !u.estado) return out;
    const antes = (min, max) => l.filter(x => { const d = dias(x.fecha, u.fecha); return d >= min && d <= max; });
    const cerca = antes(1, 100), mx = cerca.reduce((a, b) => !a || b.peso > a.peso ? b : a, null);
    if (mx && (mx.peso - u.peso) / mx.peso >= 0.05) out.push({ id: 'bajo', nivel: 'alto', t: 'Bajó ' + tx(mx.peso - u.peso) + ' kg en poco tiempo', d: 'Es más del 5% de su peso en menos de 100 días. Conviene saber por qué con su médico.' });
    const v = antes(55, 200)[0];
    if (v && v.zImc != null && u.zImc != null && Math.abs(u.zImc - v.zImc) >= 0.67) out.push({ id: u.zImc > v.zImc ? 'sube' : 'baja', nivel: 'ojo', t: 'Cambió de franja en su curva', d: 'Su IMC ' + (u.zImc > v.zImc ? 'subió' : 'bajó') + ' más rápido de lo habitual para su edad desde la medición anterior de referencia.' });
    const h = antes(80, 400)[0];
    if (h && !u.adulto) { const n = dias(h.fecha, u.fecha), vel = (u.estatura - h.estatura) / n * 365.25; u.velocidad = vel;
      if (vel >= 8 && u.meses >= 108) out.push({ id: 'estiron', nivel: 'info', t: 'Está en pleno estirón', d: 'Crece a un ritmo de ' + tx(vel) + ' cm por año. Es normal que se sienta torpe o con molestias en rodillas y talones.' });
      if (vel < 4 && n >= 170 && u.meses < 120) out.push({ id: 'lento', nivel: 'ojo', t: 'Está creciendo despacio', d: 'Va a un ritmo de ' + tx(vel) + ' cm por año y a su edad se esperan al menos 4. Coméntalo con su pediatra.' }); }
    if (u.talla && u.talla.nivel !== 'ok') out.push({ id: 'talla', nivel: 'alto', t: u.talla.nombre + ' para su edad', d: 'Puede ser herencia familiar, pero debe valorarlo un pediatra.' });
    return out;
  }

  /* ── Avisos antes de guardar: casi siempre son errores de dedo ── */
  function dudas(e, ant) {
    const d = []; if (!e) return ['Faltan datos']; if (e.zImc != null && Math.abs(e.zImc) > 5) d.push('el IMC da ' + tx(e.imc) + ', muy fuera de lo común'); if (e.zTalla != null && Math.abs(e.zTalla) > 5) d.push('la estatura no corresponde a su edad'); if (e.adulto && (e.imc < 13 || e.imc > 45)) d.push('el IMC da ' + tx(e.imc) + ', muy fuera de lo común');
    if (ant) { const n = Math.abs(dias(ant.fecha, e.fecha)); if (e.estatura < ant.estatura - 1) d.push('mide ' + tx(ant.estatura - e.estatura) + ' cm menos que la vez anterior'); if (e.estatura - ant.estatura > 2 + n / 25) d.push('creció ' + tx(e.estatura - ant.estatura) + ' cm en ' + n + ' días'); if (n < 100 && Math.abs(e.peso - ant.peso) / ant.peso > 0.1) d.push('el peso cambió ' + tx(Math.abs(e.peso - ant.peso)) + ' kg en ' + n + ' días'); }
    return d;
  }

  /* ── Recomendaciones: para la casa, para la cancha y cuándo consultar ── */
  function recomendar(e, al = []) {
    const sueno = 'De ' + (e.meses < 72 ? '10 a 13' : e.meses < 156 ? '9 a 12' : e.meses < 216 ? '8 a 10' : '7 a 9') + ' horas';
    const has = id => al.some(a => a.id === id), l = e.estado.lado, casa = [], cancha = []; let consulta = '';
    if (l < 0) {
      casa.push(['Más comidas, no solo más cantidad', 'Tres comidas y dos meriendas al día, sin saltarse el desayuno.'], ['Energía de buena calidad', 'Arroz, pasta, papa, plátano o pan en cada comida, con huevo, pollo, pescado, carne o fríjoles, y aguacate o aceite.'], ['Comer antes y después de entrenar', 'Una merienda una hora antes y comida completa después.']);
      cancha.push(['Baja la intensidad, no lo excluyas', 'Evita trabajo físico extra hasta que lo valore un profesional.'], ['Observa las señales', 'Cansancio, mareos, frío, lesiones repetidas' + (e.sexo === 'f' && e.meses >= 120 ? ' o ausencia de la menstruación' : '') + '. Avisa a la familia y al club.'], ['Pausas para tomar agua y merendar', 'Asegúrate de que haya comido antes de entrenar.']);
      consulta = e.id === 'delgadez2' ? 'Llévalo a consulta con pediatra o nutricionista esta semana.' : 'Pide una consulta con pediatra o nutricionista en las próximas semanas.';
    } else if (l > 0) {
      casa.push(['Nada de dietas para bajar de peso', 'Está creciendo: la meta es mejorar hábitos y que la estatura haga su parte.'], ['Agua en lugar de gaseosas y jugos', 'Es el cambio que más ayuda. Deja las bebidas azucaradas para ocasiones especiales.'], ['Mitad del plato, vegetales y frutas', 'La otra mitad, proteína y arroz, pasta, papa o plátano. Come toda la familia igual.'], ['Dormir y moverse', sueno + ' de sueño, menos pantalla y una hora de actividad cada día.']);
      cancha.push(['Mismo entrenamiento que el grupo', 'Que participe en todo y celebra su esfuerzo. Nunca comentes su peso delante de otros.'], ['Cuida rodillas y tobillos', 'Progresa poco a poco en saltos y carreras largas, y corrige la técnica de caída.'], ['Más pausas de agua si hace calor', 'Le cuesta más bajar la temperatura. Atento al cansancio excesivo.']);
      consulta = e.estado.nivel === 'alto' ? 'Pide una consulta con pediatra o nutricionista en las próximas semanas.' : 'Coméntalo en su próximo control con el pediatra.';
      if (e.meses >= 168) cancha.push(['El IMC no distingue músculo de grasa', 'En atletas muy musculados puede salir alto sin que haya un problema. Lo aclara un nutricionista.']);
    } else {
      casa.push(['Sigan así', 'Tres comidas y una o dos meriendas, con frutas y vegetales todos los días.'], ['Agua antes, durante y después', 'Que lleve su termo. En entrenamientos normales no necesita bebidas deportivas ni energéticas.'], ['Merienda para rendir', 'Banano, avena o pan con queso una hora antes de jugar.'], ['Dormir bien', sueno + ' cada noche. Durmiendo se recupera y crece.']);
      cancha.push(['Carga normal de su categoría', 'No necesita ajustes por su estado nutricional.'], ['Pausas de agua cada 15 o 20 minutos', 'Más seguidas si hace mucho calor.']);
    }
    if (has('estiron')) cancha.unshift(['Está en un estirón: cuida la carga', 'Menos saltos y cambios bruscos por unas semanas, más movilidad y coordinación. Si le duelen rodillas o talones, que descanse y consulte.']);
    if (has('bajo') || has('talla')) consulta = consulta && e.estado.nivel === 'alto' ? consulta : 'Pide una consulta con el pediatra en las próximas semanas.'; else if (!consulta && al.some(a => a.nivel === 'ojo')) consulta = 'Coméntalo en su próximo control con el pediatra.';
    return { casa, cancha, consulta };
  }
  /* Nivel general: el peor entre el estado y las alertas */
  const nivel = (e, al = []) => { const o = ['info', 'ok', 'ojo', 'alto']; return [e.estado.nivel].concat(al.map(a => a.nivel)).reduce((a, b) => o.indexOf(b) > o.indexOf(a) ? b : a, 'ok'); };
  return { INI, ADULTO, dias, meses, imc, valor, puntaje, percentil, evaluar, alertas, dudas, recomendar, nivel, cortes, sexoDe, ESTADOS: E };
});
