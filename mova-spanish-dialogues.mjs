export function createSpanishDialogues({ block, e, button, audio, lesson, editFields, getKeepDialog, setKeepDialog, isTranslationHidden, onExercises }) {
  const dia = block("03 · Диалоги");
  let dialogIndex = getKeepDialog();
  const dialogs = lesson.dialogs || [lesson.dialog];
  const dialogBody = e("div", "", dia);
  function drawDialog() {
    setKeepDialog(dialogIndex);
    dialogBody.replaceChildren();
    e(
      "h4",
      "Диалог " + (dialogIndex + 1) + " / " + dialogs.length,
      dialogBody,
    );
    const lines = dialogs[dialogIndex];
    for (const t of lines) {
      const p = e("p", Array.isArray(t) ? t[0] : t, dialogBody);
      p.style.cssText =
        "padding:12px;border-radius:12px;background:rgba(0,150,170,.09)";
      if (Array.isArray(t) && !isTranslationHidden()) e("small", t[1], p);
      button(p, "🔊", () => audio(Array.isArray(t) ? t[0] : t));
    }
    button(dialogBody, "Прослушать весь диалог", () =>
      audio(lines.map((t) => (Array.isArray(t) ? t[0] : t)).join(". ")),
    );
    const idx = dialogIndex;
    editFields(
      dialogBody,
      "Editar diálogo",
      lines.map((t, i) => [
        "Frase " + (i + 1),
        Array.isArray(t) ? t.join(" | ") : t,
      ]),
      (n, v) => {
        n.dialogs = n.dialogs || [n.dialog];
        n.dialogs[idx] = v.map((t) =>
          t.includes(" | ") ? t.split(" | ") : t,
        );
      },
      () => {
        dialogs[idx] = lesson.dialogs[idx];
        drawDialog();
      },
    );
  }
  drawDialog();
  window.MovaLessonUI.dialoguePager(dia, {
    count: dialogs.length,
    getIndex: () => dialogIndex,
    setIndex: (i) => {
      dialogIndex = i;
    },
    redraw: drawDialog,
    onExercises,
    language: "es",
  });
  return { dia, dialogs };
}
