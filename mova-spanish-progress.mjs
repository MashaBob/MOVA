export function createSpanishArtifactSaver({ valid, review, preview, artifacts, context, uid, ES_COURSE }) {
async function saveArtifact(day, kind, item, payload) {
  if (!valid() || review) return false;
  if (preview) {
    artifacts.set(day + ":" + kind + ":" + item, payload);
    return true;
  }
  const q = await window.MovaLearningStore.create(context.client).save(
    "artifacts",
    {
      user_id: uid,
      course_id: ES_COURSE,
      day,
      kind,
      item,
      payload,
      updated_at: new Date().toISOString(),
    },
  );
  if (q.error) throw q.error;
  artifacts.set(day + ":" + kind + ":" + item, payload);
  return true;
}

return saveArtifact;
}
