export function createSpanishArtifactSaver({ valid, review, preview, artifacts, context, uid, ES_COURSE }) {
async function saveArtifact(day, kind, item, payload) {
  if (!valid() || review) return false;
  if (preview) {
    artifacts.set(day + ":" + kind + ":" + item, payload);
    return true;
  }
  await context.progressService.saveArtifact(uid,ES_COURSE,day,kind,item,payload);
  artifacts.set(day + ":" + kind + ":" + item, payload);
  return true;
}

return saveArtifact;
}
