import {activeLanguage} from './localization.js';

const phases = {
  modules: ['Загрузка модулей игры', 'Loading game modules'],
  world: ['Подготовка мира', 'Preparing the world'],
  saves: ['Проверка сохранений', 'Checking saves'],
  menu: ['Подготовка главного меню', 'Preparing the main menu'],
  campaign: ['Подготовка кампании', 'Preparing the campaign'],
  restore: ['Загрузка сохранения', 'Loading the saved game'],
  map: ['Подготовка карты', 'Preparing the map'],
  ready: ['Готово', 'Ready'],
};

const dialog = () => document.getElementById('game-loading');

export function loadingProgress(percent, phase) {
  if (!dialog()?.open) return;
  document.getElementById('game-loading-progress').value = percent;
  document.getElementById('game-loading-percent').textContent = percent + '%';
  document.getElementById('game-loading-phase').textContent = phases[phase][Number(activeLanguage() === 'en')];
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

export async function showLoading(percent, phase) {
  const screen = dialog();
  if (screen) {
    screen.oncancel = event => event.preventDefault();
    if (!screen.open) screen.showModal();
    loadingProgress(percent, phase);
    await paintLoading();
  }
}

export async function finishLoading() {
  loadingProgress(100, 'ready');
  if (dialog()?.open) await paintLoading();
  closeLoading();
}
