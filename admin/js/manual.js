// Manuales: buscador, índice, enlaces a un tema, compartir e imprimir.
(function () {
  const todo = function (s) { return Array.from(document.querySelectorAll(s)); };
  const plano = function (s) { return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); };
  const temas = todo(".lista details"), grupos = todo(".grupo"), campo = document.getElementById("buscar"), vacio = document.getElementById("vacio");
  const texto = temas.map(function (d) { return plano(d.textContent + " " + (d.dataset.k || "")); });
  const titulo = temas.map(function (d) { return plano(d.querySelector("summary").textContent + " " + (d.dataset.k || "")); });
  const ruido = ["como", "que", "de", "del", "la", "el", "los", "las", "un", "una", "para", "por", "mi", "a", "al", "en", "y", "quiero", "puedo", "hacer", "se"];

  campo.addEventListener("input", function () {
    const palabras = plano(campo.value).split(/[^a-z0-9]+/).filter(function (p) { return p && ruido.indexOf(p) < 0; });
    const cumple = function (l) { return l.map(function (t) { return palabras.every(function (p) { return t.indexOf(p) >= 0; }); }); };
    let ver = cumple(titulo);
    if (ver.indexOf(true) < 0) ver = cumple(texto);
    temas.forEach(function (d, i) { d.hidden = !ver[i]; });
    grupos.forEach(function (g) { g.hidden = !g.querySelector(".lista details:not([hidden])"); });
    document.querySelector(".empieza").hidden = palabras.length > 0;
    vacio.hidden = ver.indexOf(true) >= 0;
  });
  campo.form.addEventListener("submit", function (e) {
    e.preventDefault();
    const d = temas.find(function (x) { return !x.hidden; });
    if (d && campo.value.trim()) { d.open = true; campo.blur(); d.scrollIntoView(); }
  });

  function abrir() {
    const d = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!d) return;
    if (campo.value) { campo.value = ""; campo.dispatchEvent(new Event("input")); }
    if (d.tagName === "DETAILS") d.open = true;
    d.scrollIntoView();
  }
  addEventListener("hashchange", abrir);
  todo('a[href^="#"]').forEach(function (a) { a.addEventListener("click", function () { if (a.hash === location.hash) abrir(); }); });
  abrir();

  const enlaces = todo(".indice a");
  if ("IntersectionObserver" in window) {
    const ojo = new IntersectionObserver(function (l) {
      l.forEach(function (x) {
        if (!x.isIntersecting) return;
        enlaces.forEach(function (a) {
          if (a.hash !== "#" + x.target.id) return a.removeAttribute("aria-current");
          a.setAttribute("aria-current", "true");
          const n = a.parentElement;
          if (n.scrollWidth > n.clientWidth) n.scrollTo({ left: a.offsetLeft - 20 });
        });
      });
    }, { rootMargin: "-25% 0px -65% 0px" });
    grupos.forEach(function (g) { ojo.observe(g); });
  }

  document.getElementById("btnWhatsapp").addEventListener("click", function () {
    window.open("https://wa.me/?text=" + encodeURIComponent(document.body.dataset.mensaje + "\n" + location.href.split("#")[0]), "_blank", "noopener");
  });

  // El PDF lleva todos los temas abiertos y espera a que carguen las imágenes.
  let abiertos = null;
  function preparar() {
    if (abiertos) return;
    abiertos = temas.filter(function (d) { return d.open; });
    if (campo.value) { campo.value = ""; campo.dispatchEvent(new Event("input")); }
    temas.forEach(function (d) { d.open = true; });
  }
  addEventListener("beforeprint", preparar);
  addEventListener("afterprint", function () { temas.forEach(function (d) { d.open = abiertos.indexOf(d) >= 0; }); abiertos = null; });
  document.getElementById("btnPdf").addEventListener("click", function () {
    preparar();
    const fotos = todo(".cel img");
    fotos.forEach(function (i) { i.loading = "eager"; });
    Promise.race([Promise.all(fotos.map(function (i) { return i.decode().catch(function () {}); })), new Promise(function (r) { setTimeout(r, 8000); })]).then(function () { window.print(); });
  });
})();
