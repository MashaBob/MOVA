import {startVocabularyGame} from './mova-vocabulary-game.mjs';
export function startSpanishTranslationGame(config){
 return startVocabularyGame('translation',config,config.matchGame);
}
