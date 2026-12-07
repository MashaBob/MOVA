// Emergency isolation: disable localization without changing account lifecycle.
export function installLocale(context){return {session(){}};}
