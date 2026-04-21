import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { keys, readString } from '@/lib/storage';
import './index.css';

if (readString(keys.theme, 'light') === 'dark') {
  document.documentElement.classList.add('dark');
}

const el = document.getElementById('root');
if (!el) {
  throw new Error('Root element #root not found');
}

createRoot(el).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
