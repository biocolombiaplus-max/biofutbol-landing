// ── CONFIGURACIÓN DE CLOUDINARY (almacenamiento de imágenes y archivos, gratis) ──
// Reemplaza estos 2 valores con los de TU cuenta gratuita de Cloudinary.
// 1. Crea una cuenta gratis (sin tarjeta) en https://cloudinary.com
// 2. El "Cloud name" aparece arriba en tu Dashboard.
// 3. Ve a Settings (engranaje) > Upload > Upload presets > Add upload preset,
//    ponle "Signing Mode: Unsigned" y guarda — copia el nombre del preset.
const CLOUDINARY_CLOUD_NAME = "lx52fybs";
const CLOUDINARY_UPLOAD_PRESET = "zugtzfz1";

// ── Compresión de fotos antes de subir ──
// Las fotos que la gente sube desde el celular (de socios, profesores,
// equipos, fondos, patrocinadores, logos...) suelen pesar varios MB sin
// comprimir — eso es lo que agota rapidísimo el límite gratuito mensual de
// Cloudinary (almacenamiento + transferencia). Antes de subir cualquier
// imagen se redimensiona a un máximo razonable para mostrarla en la app o
// en las imágenes para redes, y se recomprime. Los PDF (recibos,
// contratos) NO pasan por aquí: ya son livianos de por sí y no son
// imágenes "rasterizables".
const COMPRESION_IMG_LADO_MAX = 1600;
const COMPRESION_IMG_CALIDAD = 0.82;
function comprimirImagenSiAplica(file) {
  if (!file || !file.type || file.type.indexOf("image/") !== 0) return Promise.resolve(file);
  if (file.type === "image/svg+xml" || file.type === "image/gif") return Promise.resolve(file);
  return new Promise(function (resolve) {
    const urlObjeto = URL.createObjectURL(file);
    const img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(urlObjeto);
      const w = img.naturalWidth, h = img.naturalHeight;
      if (!w || !h) { resolve(file); return; }
      // Ya es liviana (chica y menos de 600KB) — no vale la pena reprocesarla.
      if (w <= COMPRESION_IMG_LADO_MAX && h <= COMPRESION_IMG_LADO_MAX && file.size < 600 * 1024) { resolve(file); return; }
      const escala = Math.min(1, COMPRESION_IMG_LADO_MAX / Math.max(w, h));
      const nuevoW = Math.round(w * escala), nuevoH = Math.round(h * escala);
      const canvas = document.createElement("canvas");
      canvas.width = nuevoW; canvas.height = nuevoH;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(img, 0, 0, nuevoW, nuevoH);
      // El PNG se mantiene en PNG (hay escudos/logos con transparencia que
      // se dañarían pasados a JPEG) — redimensionarlo ya ahorra bastante,
      // aunque no sea con pérdida. Todo lo demás sale como JPEG liviano.
      const tipoSalida = file.type === "image/png" ? "image/png" : "image/jpeg";
      canvas.toBlob(function (blob) {
        if (!blob || blob.size >= file.size) { resolve(file); return; }
        resolve(new File([blob], file.name, { type: tipoSalida }));
      }, tipoSalida, COMPRESION_IMG_CALIDAD);
    };
    img.onerror = function () { URL.revokeObjectURL(urlObjeto); resolve(file); };
    img.src = urlObjeto;
  });
}

// forzarTipo (opcional): fuerza el resource_type de Cloudinary ("raw",
// "image", "video", "auto") en vez de decidirlo automáticamente — lo usa
// subirReciboPDF() para reintentar con otro tipo si el primero falla,
// porque cada cuenta de Cloudinary puede tener restringido uno u otro.
function subirACloudinary(file, folder, filename, forzarTipo) {
  if (CLOUDINARY_CLOUD_NAME === "TU_CLOUD_NAME") {
    return Promise.reject(new Error("Falta configurar Cloudinary (js/cloudinary-config.js)."));
  }
  return comprimirImagenSiAplica(file).then(function (archivoFinal) {
    // Los PDF (contratos, recibos) se suben como "raw" en vez de "auto/image":
    // desde 2024 muchas cuentas de Cloudinary nuevas traen desactivada por
    // seguridad la entrega de PDF cuando se suben como imagen (da error "No
    // se pudo cargar el documento PDF" al abrirlos). Como "raw" no pasa por
    // ese filtro, los PDF siempre se pueden ver/descargar sin tocar nada en
    // la cuenta de Cloudinary.
    const esPdf = (filename || archivoFinal.name || "").toLowerCase().endsWith(".pdf") || archivoFinal.type === "application/pdf";
    const tipoRecurso = forzarTipo || (esPdf ? "raw" : "auto");
    const url = "https://api.cloudinary.com/v1_1/" + CLOUDINARY_CLOUD_NAME + "/" + tipoRecurso + "/upload";
    const formData = new FormData();
    formData.append("file", archivoFinal, filename || archivoFinal.name || "archivo");
    formData.append("upload_preset", CLOUDINARY_UPLOAD_PRESET);
    if (folder) formData.append("folder", folder);
    return fetch(url, { method: "POST", body: formData }).then(function (res) {
      // Siempre se intenta leer el cuerpo de la respuesta — así, si Cloudinary
      // rechaza la subida, el mensaje de error real (ej. "preset no permite
      // archivos raw") queda visible en vez de un genérico "revisa el preset".
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) {
          const motivo = (data && data.error && data.error.message) || ("HTTP " + res.status);
          throw new Error("No se pudo subir el archivo a Cloudinary: " + motivo);
        }
        if (!data.secure_url) throw new Error("Cloudinary no devolvió una URL válida.");
        return data.secure_url;
      });
    });
  });
}
