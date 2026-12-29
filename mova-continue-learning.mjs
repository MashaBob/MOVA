export function selectLatestStartedCourse(items) {
  return [...(items || [])].sort((a, b) => (Number(b.stamp) || 0) - (Number(a.stamp) || 0))[0] || null;
}

export function createContinueLearningHandler({ getLatest, refresh, showCourses }) {
  return async function continueLearning() {
    let item = getLatest();
    if (!item) {
      await refresh();
      item = getLatest();
    }
    if (typeof item?.open === 'function') return item.open();
    showCourses();
    return false;
  };
}
