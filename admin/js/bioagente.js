// ── BIOAGENTE: botón flotante de ayuda rápida dentro de la app ──
// Por ahora es un FAQ interactivo con respuestas ya escritas a las dudas
// más comunes (sin IA real conectada todavía) — con salida a WhatsApp de
// soporte si la duda no quedó resuelta. Cada página define su propia
// lista de preguntas en `window.BIOAGENTE_FAQ` (array de {q, a}) ANTES de
// cargar este script.
(function () {
  const FAQ = window.BIOAGENTE_FAQ || [];
  const WSP_SOPORTE = "573505457420";

  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "bioagenteBtn";
  btn.className = "bioagente-fab";
  btn.setAttribute("aria-label", "Bioagente — ayuda rápida");
  btn.innerHTML = '<i class="fa-solid fa-comment-dots"></i><span class="bioagente-spark"><i class="fa-solid fa-sparkles"></i></span>';

  const panel = document.createElement("div");
  panel.id = "bioagentePanel";
  panel.className = "bioagente-panel";
  panel.innerHTML =
    '<div class="bioagente-head">' +
      '<div class="bioagente-head-ico"><i class="fa-solid fa-comment-dots"></i></div>' +
      '<div><div class="bioagente-title">Bioagente</div><div class="bioagente-sub">Ayuda rápida de BioFutbol</div></div>' +
      '<button type="button" class="bioagente-close" aria-label="Cerrar"><i class="fa-solid fa-xmark"></i></button>' +
    '</div>' +
    '<p class="bioagente-greet">¡Hola! Soy Bioagente 👋 Elige una pregunta frecuente o escríbenos directo si no encuentras lo que buscas.</p>' +
    '<div class="bioagente-faq" id="bioagenteFaqList"></div>' +
    '<a class="bioagente-wsp" href="https://wa.me/' + WSP_SOPORTE + '?text=' + encodeURIComponent("Hola, tengo una duda usando BioFutbol:") + '" target="_blank" rel="noopener"><i class="fa-brands fa-whatsapp"></i> ¿No resolviste tu duda? Escríbenos</a>';

  document.body.appendChild(btn);
  document.body.appendChild(panel);

  document.getElementById("bioagenteFaqList").innerHTML = FAQ.map(function (item) {
    return '<details class="bioagente-item"><summary>' + item.q + '</summary><p>' + item.a + '</p></details>';
  }).join("");

  btn.addEventListener("click", function () {
    panel.classList.toggle("on");
    btn.classList.toggle("on");
  });
  panel.querySelector(".bioagente-close").addEventListener("click", function () {
    panel.classList.remove("on");
    btn.classList.remove("on");
  });
})();
