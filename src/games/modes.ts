/** Aşama 3 oyun modlarının kaydı */
import { registerMode } from './registry';
import { zenRound } from './zen';
import { rainRound } from './rain';
import { raceRound } from './race';
import { huntRound } from './hunt';
import { rhythmRound } from './rhythm';
import { bossRound } from './boss';
import { storyRound } from './story';

registerMode('zen', zenRound);
registerMode('rain', rainRound);
registerMode('race', raceRound);
registerMode('hunt', huntRound);
registerMode('rhythm', rhythmRound);
registerMode('boss', bossRound);
registerMode('story', storyRound);
