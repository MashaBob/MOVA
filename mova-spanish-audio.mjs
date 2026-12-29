export async function downloadSpanishAudio(t, btn, valid, locale = "es-MX") {
  btn.disabled = true;
  try {
    const blob = await window.movaFetchAudio(t, { voice: "nova", lang: locale });
    if (!valid()) return;
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download =
      "MOVA-ES-" +
      String(t)
        .slice(0, 40)
        .replace(/[^\p{L}\p{N}]+/gu, "-") +
      ".mp3";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch (err) {
    btn.textContent = "Ошибка · повторить";
  } finally {
    btn.disabled = false;
  }
}
