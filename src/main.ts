import './styles.css';
import { App, type ScreenFactory } from './app';
import { homeScreen } from './ui/screens/home';
import { calibrateScreen } from './ui/screens/calibrate';
import { postureScreen } from './ui/screens/posture';
import { summaryScreen } from './ui/screens/summary';
import { statsScreen } from './ui/screens/stats';
import { roadmapScreen } from './ui/screens/roadmap';
import { settingsScreen } from './ui/screens/settings';
import { guideScreen } from './ui/screens/guide';
import { badgesScreen } from './ui/screens/badges';
import { lessonsScreen } from './ui/screens/lessons';
import { playScreen } from './games/play';
import './games/modes';

const screens: Record<string, ScreenFactory> = {
  home: homeScreen,
  calibrate: calibrateScreen,
  posture: postureScreen,
  play: playScreen,
  summary: summaryScreen,
  stats: statsScreen,
  roadmap: roadmapScreen,
  settings: settingsScreen,
  guide: guideScreen,
  badges: badgesScreen,
  lessons: lessonsScreen,
};

const app = new App(document.getElementById('app')!, screens);
app.go(app.data.settings.calibrated ? 'home' : 'calibrate');
(window as unknown as { fklavye: App }).fklavye = app;
