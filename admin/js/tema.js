// Colores de cada club en sus paneles. El club escoge los que quiera; aquí se
// ajustan para que botones y textos siempre se lean, aunque escoja blanco o amarillo.
function temaRgb(hex) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(hex || "").trim());
  return m ? [1, 2, 3].map(function (i) { return parseInt(m[i], 16); }) : null;
}
function temaMezcla(c, con, parte) { return c.map(function (v, i) { return Math.round(v * (1 - parte) + con[i] * parte); }); }
function temaCss(c) { return "rgb(" + c.join(",") + ")"; }
function temaLuz(c) {
  const v = c.map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); });
  return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2];
}

function aplicarTemaDelClub(club) {
  const root = document.documentElement.style, negro = [0, 0, 0], blanco = [255, 255, 255];
  ["--campo", "--campo2", "--noche", "--menta", "--green", "--green-l", "--green-d", "--gold", "--am"].forEach(function (v) { root.removeProperty(v); });
  if (!club) return;
  if (temaRgb(club.colorTerciario)) root.setProperty("--gold", club.colorTerciario);
  const opciones = [club.colorPrimario, club.colorSecundario].map(temaRgb).filter(Boolean);
  // Un color muy claro no sirve de fondo para letras blancas: se usa el otro.
  // Si todos son claros (amarillo y blanco), el fondo va casi negro y el color resalta.
  const vivo = opciones.find(function (c) { return temaLuz(c) >= 0.5 && Math.max.apply(null, c) - Math.min.apply(null, c) > 90; });
  let base = opciones.find(function (c) { return temaLuz(c) < 0.5; }) || (vivo && [27, 31, 29]);
  if (vivo) root.setProperty("--am", temaCss(vivo));
  if (!base || temaCss(base) === "rgb(24,168,58)") return; // verde BioFutbol: el de panel.css
  while (1.05 / (temaLuz(base) + 0.05) < 6) base = temaMezcla(base, negro, 0.06);
  const pon = function (v, c) { root.setProperty(v, temaCss(c)); };
  pon("--campo", base); pon("--green", base); pon("--green-d", base);
  pon("--campo2", temaMezcla(base, blanco, 0.07));
  pon("--green-l", temaMezcla(base, blanco, 0.1));
  pon("--noche", temaMezcla(base, negro, 0.6));
  pon("--menta", temaMezcla(base, blanco, 0.91));
}

// Cabecera de los paneles del profesor y del deportista: escudo y nombre del club.
function pintarCabeceraClub(club) {
  if (!club) return;
  if (club.clubNombre) document.getElementById("clubNombreTxt").textContent = club.clubNombre;
  if (club.logoUrl) {
    const img = document.getElementById("clubLogoImg");
    img.onload = function () { img.style.display = "block"; document.getElementById("clubLogoDefault").style.display = "none"; };
    img.src = club.logoUrl;
  }
}

// Color para líneas de gráficas: si el del club es casi blanco no se vería.
function temaLinea(hex, otro) { const c = temaRgb(hex); return c && temaLuz(c) < 0.7 ? hex : otro; }
