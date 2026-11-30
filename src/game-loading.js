import {activeLanguage} from './localization.js';

const dialog = () => document.getElementById('game-loading');

function loadingProgress(percent) {
  if (!dialog()?.open) return;
  document.getElementById('game-loading-progress').value = percent;
  document.getElementById('game-loading-phase').textContent = activeLanguage() === 'en' ? 'Loading…' : 'Загрузка…';
}

export function closeLoading() {
  dialog()?.close();
}

function paintLoading() {
  // Let the browser paint the new phase before synchronous simulation work.
  if (document.visibilityState === 'hidden' || typeof requestAnimationFrame !== 'function') return Promise.resolve();
  return new Promise(resolve => {
    const fallback = setTimeout(resolve, 150);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      clearTimeout(fallback);
      resolve();
    }));
  });
}

export async function showLoading(percent) {
  const screen = dialog();
  if (screen) {
    screen.oncancel = event => event.preventDefault();
    if (!screen.open) screen.showModal();
    loadingProgress(percent);
    await paintLoading();
  }
}

export async function finishLoading() {
  loadingProgress(100);
  if (dialog()?.open) await paintLoading();
  closeLoading();
}
