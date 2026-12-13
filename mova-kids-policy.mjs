// Pure policy helpers. Call on the server with verified roles and guardian links;
// client-side checks alone are not authorization.
export const AGE_GROUPS = Object.freeze([
 Object.freeze({id:'little',min:4,max:7,minutes:15}),
 Object.freeze({id:'junior',min:8,max:11,minutes:25}),
 Object.freeze({id:'teens',min:12,max:17,minutes:35})
]);
export function ageGroup(age) {
 return Number.isInteger(age) ? AGE_GROUPS.find(g=>age>=g.min&&age<=g.max)?.id ?? null : null;
}
export function canAccessCourse(actor,course) {
 if (!actor || !course) return false;
 if (actor.role==='owner'||actor.role==='teacher') return true;
 if (actor.role==='parent') return false;
 if (actor.role==='kid') return AGE_GROUPS.some(g=>g.id===actor.ageGroup) && course.audience==='kids' && course.ageGroup===actor.ageGroup;
 return actor.role==='student' && course.audience==='adult';
}
export function canReadProgress(actor,learnerId,verifiedGuardianLinks=[]) {
 if (!actor?.id || !learnerId) return false;
 if (actor.role==='owner') return true;
 if (actor.role==='parent') return verifiedGuardianLinks.some(link=>link.parentId===actor.id&&link.learnerId===learnerId&&link.active===true);
 return ['student','kid'].includes(actor.role)&&actor.id===learnerId;
}
export const LESSON_FORMATS=Object.freeze({
 little:Object.freeze(['greeting','cartoon','picture_audio','repeat','song','picture_game','guided_speech']),
 junior:Object.freeze(['story','picture_audio','listening','reading','game','guided_speech','quest']),
 teens:Object.freeze(['scenario','vocabulary','listening','grammar','dialogue','speaking','mission'])
});
