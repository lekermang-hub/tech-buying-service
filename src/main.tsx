import { createRoot } from 'react-dom/client'
import { atom } from './atom/runtime'
import { connectSite } from './atom/site'
import App from './App'
import './index.css'
import { installErrorReporter } from './lib/errorReporter'

installErrorReporter();

// No microphone or media provider is installed by the older GitHub shell.
// Use the existing same-origin /api/atom/ask only for explicit text submissions.
if (!atom.snapshot().voice && !atom.snapshot().work && ["skypka24.com", "www.skypka24.com"].includes(location.hostname)) {
  connectSite({});
}

// После обновления сайта старые чанки пропадают — один раз перезагружаем страницу
window.addEventListener('vite:preloadError', (e) => {
  e.preventDefault();
  try {
    if (sessionStorage.getItem('chunk_reload') !== '1') {
      sessionStorage.setItem('chunk_reload', '1');
      window.location.reload();
    }
  } catch { /* ignore */ }
});

createRoot(document.getElementById("root")!).render(<App />);

// Регистрация Service Worker — откладываем на idle,
// чтобы не конкурировать с первым рендером главной страницы
if ('serviceWorker' in navigator) {
  const registerSW = () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  };
  const w = window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void };
  if (typeof w.requestIdleCallback === 'function') {
    w.requestIdleCallback(registerSW, { timeout: 5000 });
  } else {
    window.addEventListener('load', () => setTimeout(registerSW, 3000));
  }
}
