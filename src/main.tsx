import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { supportsWebGL2 } from './engine/render';
import { App } from './ui/App';
import { NoWebGL } from './ui/NoWebGL';

const params = new URLSearchParams(location.search);

if (!supportsWebGL2()) {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <NoWebGL />
    </StrictMode>,
  );
} else if (import.meta.env.DEV && params.has('gallery')) {
  // Dev test scene with every ported model (milestone 1).
  void import('./dev/gallery');
} else {
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
