import { render } from 'preact';
import './ui/styles.css';
import { App } from './ui/App';
import { initPwa } from './pwa';
import { unlockAudio } from './ui/sound';

render(<App />, document.getElementById('app')!);
initPwa();
// Browsers allow audio only after a user gesture.
window.addEventListener('pointerdown', unlockAudio, { once: true });
