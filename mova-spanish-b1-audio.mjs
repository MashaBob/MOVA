const SPAIN_LOCALE = "es-ES";

export function playSpanishB1Audio(text, options = {}) {
  if (typeof window.movaTTS !== "function") {
    throw new Error("El servicio de audio de MOVA no está disponible.");
  }
  return window.movaTTS(text, {
    ...options,
    lang: SPAIN_LOCALE,
    voice: options.voice || "nova"
  });
}

export function prepareSpanishB1Audio(values, options = {}) {
  if (typeof window.movaPrepareAudio !== "function") {
    throw new Error("La preparación de audio de MOVA no está disponible.");
  }
  return window.movaPrepareAudio({
    ...options,
    values,
    lang: SPAIN_LOCALE
  });
}

export function downloadSpanishB1Audio(text, button, isCurrent) {
  if (typeof window.movaFetchAudio !== "function") {
    throw new Error("El servicio de audio de MOVA no está disponible.");
  }
  return window.movaFetchAudio(text, {
    voice: "nova",
    lang: SPAIN_LOCALE
  }).then(blob => {
    if (!isCurrent()) return null;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "MOVA-ES-ES-B1-" + String(text).slice(0, 40)
      .replace(/[^\p{L}\p{N}]+/gu, "-") + ".mp3";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    return blob;
  }).finally(() => {
    if (button) button.disabled = false;
  });
}
