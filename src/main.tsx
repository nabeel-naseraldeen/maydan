import { render } from 'preact';
import './ui/styles.css';
import { App } from './ui/App';
import { initPwa } from './pwa';
import { unlockAudio } from './ui/sound';
import { initVoicePack } from './session/voicePackStore';
import { blockClipboard } from './noCopy';
import { followKeyboard, lockAppGestures } from './appFeel';

blockClipboard();
lockAppGestures();
followKeyboard();
render(<App />, document.getElementById('app')!);
initPwa();
void initVoicePack();
// Browsers allow audio only after a user gesture.
window.addEventListener('pointerdown', unlockAudio, { once: true });
