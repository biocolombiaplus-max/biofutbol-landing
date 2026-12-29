// Pantalla completa: la app instalada ocupa todo el celular, sin las barras del
// navegador. Aquí se acomoda la página y se invita a instalarla a quien entra
// por el navegador (el navegador no deja quitar sus barras de otra forma).
(function () {
  const h = document.head, pon = function (n, v) { let m = h.querySelector('meta[name="' + n + '"]'); if (!m) { m = document.createElement("meta"); m.name = n; h.append(m); } m.content = v; };
  const anuncio = document.getElementById("adBanner"), barra = document.querySelector(".container>.topbar");
  if (anuncio && barra) barra.after(anuncio); // debajo de la cabecera, no encima
  // La barra del navegador toma el color del club cuando ya se conoce.
  const color = function () { const c = getComputedStyle(document.documentElement).getPropertyValue("--campo").trim(); if (c) pon("theme-color", c); };
  color(); new MutationObserver(color).observe(document.documentElement, { attributes: true, attributeFilter: ["style"] });

  // Arriba del todo, la cabecera ya pinta detrás de la hora: la franja solo sale al bajar.
  const franja = function () { document.body.classList.toggle("arriba", window.scrollY < 6); };
  franja(); addEventListener("scroll", franja, { passive: true });

  const puesta = matchMedia("(display-mode: standalone),(display-mode: fullscreen)").matches || navigator.standalone === true;
  if (puesta || window.top !== window || !/(club|mi|profesor)-panel\.html$/.test(location.pathname)) return;
  const K = "bf_pantalla"; let pedir = null, visto = 0;
  try { visto = Number(localStorage.getItem(K)) || 0; } catch (e) {}
  if (Date.now() - visto < 14 * 86400000) return;
  const iphone = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  function mostrar() {
    if (document.querySelector(".pc-aviso") || document.querySelector(".bn-sheet.on,.md-modal,dialog[open]")) return;
    const a = document.createElement("div"); a.className = "pc-aviso"; a.setAttribute("role", "region"); a.setAttribute("aria-label", "Pantalla completa");
    a.innerHTML = '<img src="icon-192.png" alt=""><div><b>Úsala en pantalla completa</b><span>Queda como una app en tu celular.</span></div><button type="button" class="pc-no" aria-label="Ahora no">✕</button><button type="button" class="pc-si">' + (pedir ? "Instalar" : "Ver cómo") + "</button>";
    const listo = function () { try { localStorage.setItem(K, Date.now()); } catch (e) {} a.remove(); };
    a.querySelector(".pc-no").onclick = listo;
    a.querySelector(".pc-si").onclick = function () {
      if (pedir) { const p = pedir; pedir = null; p.prompt(); listo(); return; }
      this.outerHTML = "<ol><li>En Safari toca <b style=\"display:inline\">Compartir</b> (el cuadro con la flecha hacia arriba).</li><li>Elige <b style=\"display:inline\">Agregar a inicio</b>.</li><li>Abre BioFutbol desde el ícono nuevo.</li></ol>";
    };
    document.body.append(a);
  }
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); pedir = e; if (matchMedia("(max-width:760px)").matches) setTimeout(mostrar, 4000); });
  if (iphone) setTimeout(mostrar, 5000);
})();
