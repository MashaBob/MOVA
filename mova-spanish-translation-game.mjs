import {startVocabularyGame} from './mova-vocabulary-game.mjs?v=2';
export function startSpanishTranslationGame(config){
 return startVocabularyGame('translation',config,config.matchGame);
}
