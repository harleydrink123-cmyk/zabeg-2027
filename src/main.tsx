import { createRoot } from 'react-dom/client';
import '@fontsource/unbounded/cyrillic-600.css';
import '@fontsource/unbounded/cyrillic-700.css';
import '@fontsource/manrope/cyrillic-400.css';
import '@fontsource/manrope/cyrillic-500.css';
import '@fontsource/manrope/cyrillic-600.css';
import '@fontsource/manrope/cyrillic-700.css';
import '@fontsource/caveat/cyrillic-600.css';
import './styles/base.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/track.css';
import './styles/pages.css';
import './styles/admin.css';
import App from './App';

const root = document.getElementById('root');
if (!root) throw new Error('Root element not found');

createRoot(root).render(<App />);
