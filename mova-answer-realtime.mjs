/** Shared saved-answer subscription. Never redraw active inputs. */
export function attachAnswerRealtime(channel,{userId,courseId,valid,answers,identity,refresh}){
 if(!userId)return channel;
 return channel.on('postgres_changes',{event:'*',schema:'public',table:'mova_language_answers',filter:'user_id=eq.'+userId},event=>{
  const row=event.new;
  if(!valid()||!row||row.user_id!==userId||row.course_id!==courseId||!Number.isInteger(row.day)||!Number.isInteger(row.task))return;
  const key=identity(row.day,row.task),old=answers.get(key);
  if(old?.updated_at&&row.updated_at&&old.updated_at>row.updated_at)return;
  answers.set(key,row);refresh();
 });
}
