import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import '@fontsource/barlow-condensed/latin-700-italic.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import './styles.css';

import { loadSteps } from './data/exercises.js';
import { loadEngine } from './tags/TagsStage.jsx';

createRoot(document.getElementById('root')).render(<App />);

// Once the first screen is up, quietly fetch the parts that demos and details need.
const later = window.requestIdleCallback || ((f) => setTimeout(f, 300));
later(() => {
  loadSteps();
  loadEngine();
});
