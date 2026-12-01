import { render } from 'preact';
import './ui/styles.css';
import { App } from './ui/App';
import { initPwa } from './pwa';

render(<App />, document.getElementById('app')!);
initPwa();
