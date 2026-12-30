// Si el link se abrió dentro del navegador integrado de otra app en Android
// (WhatsApp, Instagram, Facebook, Line, etc.) lo reabrimos solos en el
// navegador normal del celular — esos navegadores embebidos a veces
// bloquean el scroll o fallan con formularios largos. No hace nada si ya
// se abrió en un navegador normal (Chrome, Samsung Internet, Firefox,
// Safari...), así que es seguro cargarlo siempre.
(function () {
  function linkDeEscape() {
    return "intent://" + location.href.replace(/^https?:\/\//, "") + "#Intent;scheme=https;end;";
  }

  try {
    var ua = navigator.userAgent || "";
    // El Chrome real nunca trae "; wv)" en su user agent — eso solo aparece
    // en una WebView embebida dentro de otra app. Instagram/Facebook/Line
    // además suelen identificarse directamente en el user agent.
    var esEmbebidoAndroid = /Android/.test(ua) && (/; ?wv\)/i.test(ua) || /FBAN|FBAV|Instagram|Line\//i.test(ua));
    if (esEmbebidoAndroid && !sessionStorage.getItem("bfAbrioNav")) {
      sessionStorage.setItem("bfAbrioNav", "1");
      location.href = linkDeEscape();
    }
  } catch (e) { /* ignorar: si falla, el usuario siempre tiene el link manual de abajo */ }

  // Link manual de respaldo (visible en la página) para los casos que la
  // detección automática no cubre, sobre todo iOS, donde no existe una
  // forma confiable de forzar la salida a Safari desde JavaScript.
  window.bfAbrirEnNavegador = function (e) {
    if (e) e.preventDefault();
    try {
      if (/Android/.test(navigator.userAgent || "")) location.href = linkDeEscape();
      else window.open(location.href, "_blank");
    } catch (e2) { /* nada más que hacer */ }
  };
})();
