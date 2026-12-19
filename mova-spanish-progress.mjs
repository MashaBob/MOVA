export function createSpanishArtifactSaver({ valid, review, preview, artifacts, context, uid, ES_COURSE }) {
async function saveArtifact(day, kind, item, payload) {
  if (!valid() || review) return false;
  if (preview) {
    artifacts.set(day + ":" + kind + ":" + item, payload);
    return true;
  }
  payload={...payload,saved_at:payload.saved_at||new Date().toISOString()};
  await context.progressService.saveDraft(uid,ES_COURSE,day,item,payload,kind);
  artifacts.set(day + ":" + kind + ":" + item, payload);
  return true;
}

return saveArtifact;
}
