import '@fontsource/bebas-neue/latin-400.css';
import '@fontsource/fraunces/latin-400-italic.css';
import '@fontsource/fraunces/latin-600.css';
import '@fontsource/fraunces/latin-700.css';
import '@fontsource/dm-sans/latin-400.css';
import '@fontsource/dm-sans/latin-500.css';
import '@fontsource/dm-sans/latin-600.css';
import '@fontsource/dm-sans/latin-700.css';
import './style.css';
import { inject } from '@vercel/analytics';
import { Game } from './game/Game.js';

function showFatal(message) {
  const loading = document.getElementById('loading');
  const text = document.getElementById('loading-text');
  if (text) text.textContent = message;
  if (loading) loading.classList.add('is-error');
  const noscript = document.querySelector('.noscript');
  if (noscript) {
    noscript.textContent = message;
    noscript.style.display = 'block';
  }
}

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl')),
    );
  } catch {
    return false;
  }
}

function boot() {
  // Initialize Vercel Analytics
  inject();
  
  if (!hasWebGL()) {
    showFatal('This game needs WebGL. Try a recent Chrome, Edge, Firefox or Safari with hardware acceleration on.');
    return;
  }
  try {
    const game = new Game();
    game.init();
  } catch (error) {
    console.error('[game] failed to start', error);
    showFatal('Something burned in the kitchen. Reload the page — and if it persists, try another browser.');
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
