import {startVocabularyGame} from './mova-vocabulary-game.mjs?v=2';
export function startSpanishListenGame(config){
 return startVocabularyGame('listen',config,config.listenGame);
}
