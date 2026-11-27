import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, HashRouter } from 'react-router-dom';
import App from './App';
import './index.css';

const isGitHubPages =
  typeof window !== 'undefined' && window.location.hostname.endsWith('github.io');

// Auto-convert direct GitHub Pages subpath links (e.g. /SELLGST-PRO/admin) into HashRouter routes seamlessly
if (isGitHubPages && typeof window !== 'undefined') {
  const path = window.location.pathname || '';
  const match = path.match(/^\/([^/]+)(\/.+)$/);
  if (match && match[2] && match[2] !== '/' && !window.location.hash) {
    const repoBase = `/${match[1]}`;
    const subRoute = match[2];
    const search = window.location.search || '';
    window.location.replace(`${repoBase}/#${subRoute}${search}`);
  }
}

const RouterComponent = isGitHubPages ? HashRouter : BrowserRouter;

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RouterComponent>
      <App />
    </RouterComponent>
  </React.StrictMode>
);
