// Ojo para ver la clave: se pone solo en todos los campos de clave de la página.
(function () {
  const OJO = '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>', RAYA = '<path d="M4 4l16 16"/>';
  const css = document.createElement("style");
  css.textContent = ".vc{position:relative;display:block}.vc>input{padding-right:54px!important;margin:0}.vc>input::-ms-reveal{display:none}.vc>button{position:absolute;right:3px;top:50%;transform:translateY(-50%);width:46px;height:44px;display:grid;place-items:center;border:0;background:none;color:#4c6156;border-radius:10px;cursor:pointer;padding:0;-webkit-tap-highlight-color:transparent}.vc>button:hover,.vc>button[aria-pressed=true]{color:#0b6b37}.vc>button:focus-visible{outline:2.5px solid #0b6b37;outline-offset:-4px}.vc svg{width:23px;height:23px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}";
  document.head.append(css);
  document.querySelectorAll("input[type=password]").forEach(function (i) {
    const c = document.createElement("span"), b = document.createElement("button"); c.className = "vc"; b.type = "button";
    i.replaceWith(c); c.append(i, b);
    function poner(ver) {
      i.type = ver ? "text" : "password"; b.setAttribute("aria-pressed", ver); b.setAttribute("aria-label", ver ? "Ocultar la clave" : "Ver la clave");
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + OJO + (ver ? RAYA : "") + "</svg>";
    }
    i.setAttribute("autocapitalize", "none"); i.setAttribute("autocorrect", "off"); i.spellcheck = false;
    b.addEventListener("mousedown", function (e) { e.preventDefault(); }); // no cierra el teclado
    b.addEventListener("click", function () { poner(i.type === "password"); });
    if (i.form) i.form.addEventListener("submit", function () { poner(false); }, true); // el navegador la guarda como clave
    poner(false);
  });
})();
