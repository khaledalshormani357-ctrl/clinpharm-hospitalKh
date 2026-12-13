import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import './index.css';

// H9: last-resort logging for errors outside React's tree. Message only —
// never patient data, never sent anywhere.
window.addEventListener('error', (event) => {
  console.error('[window.onerror]', event.message);
});
window.addEventListener('unhandledrejection', (event) => {
  console.error('[unhandledrejection]', String(event.reason?.message ?? event.reason));
});

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary label="app-root">
    <App />
  </ErrorBoundary>
);
