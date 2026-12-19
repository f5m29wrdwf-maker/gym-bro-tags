import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import '@fontsource/barlow-condensed/latin-700-italic.css';
import '@fontsource/barlow-condensed/latin-800-italic.css';
import './styles.css';

createRoot(document.getElementById('root')).render(<App />);
