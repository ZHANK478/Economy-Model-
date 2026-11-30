import {activeLanguage} from './localization.js';

const STEPS = {
  government: [
    ['.strategy-window-head [data-strategy-close]', 'Возвращение на карту', 'Закройте этот раздел, чтобы открыть переговоры.'],
    ['.strategy-situation [data-view="government"]', 'Сформируйте правительство', 'Откройте переговоры о коалиции.'],
  ],
  coalition: [
    ['.coalition-negotiations [data-parliament="form"]:not(:disabled):not([aria-disabled="true"])', 'У вас есть большинство', 'Сформируйте кабинет, чтобы управлять страной.'],
    ['.opening-partner [data-parliament="accept"]:not(:disabled):not([aria-disabled="true"])', 'Договоритесь с партнёром', 'Места обеих партий складываются. Для кабинета нужно большинство.'],
    ['.parliament-parties [data-parliament="accept"]:not(:disabled):not([aria-disabled="true"])', 'Договоритесь с партнёром', 'Места обеих партий складываются. Для кабинета нужно большинство.'],
  ],
  decisions: [
    ['[data-policy-number="incomeTax"]:not(:disabled):not([aria-disabled="true"])', 'Измените подоходный налог', 'Введите новую ставку и нажмите Enter или передвиньте ползунок. Вы увидите результат голосования.'],
    ['[data-policy-tab="Налоги"]', 'Откройте налоги и пошлины', 'Здесь можно менять налоговые ставки.'],
    ['.strategy-game [data-decision-collection="treasury"]:not([aria-pressed="true"])', 'Откройте казну', 'В ней находятся налоги и бюджет.'],
    ['.atlas-decisions-toggle', 'Откройте решения', 'Отсюда меняют налоги, расходы и другие меры.'],
  ],
  turn: [
    ['[data-action="step"]:not(:disabled):not([aria-disabled="true"])', 'Завершите месяц', 'Игра рассчитает новые показатели.'],
  ],
  budget: [
    ['[data-monthly-budget]', 'Вот баланс за месяц', 'Здесь виден итог доходов и расходов.'],
  ],
  charter: [
    ['.charter-editor [data-action="charter-vote"]:not([aria-disabled="true"])', 'На голосование', 'Кнопка отправляет поправку на голосование. Порог указан над статьёй. Иногда нужен референдум.', 'Submit to a vote', 'This submits the amendment for a vote. The threshold is above the article. Some amendments need a referendum.', 'defence'],
    ['.charter-editor [data-charter-key="electoralSystem"][aria-pressed="false"]:not(:disabled)', 'Измените правило', 'Выберите вариант, чтобы подготовить поправку. Для просмотра следующего раздела нажмите «Далее».', 'Change a rule', 'Choose an option to draft an amendment. Select Next to move on.', 'defence'],
    ['[data-charter-section="elections"]', 'Выберите статью', 'В этой статье можно изменить систему выборов и число мест.', 'Choose an article', 'This article controls the electoral system and the number of seats.'],
    ['[data-category="notes"]', 'Откройте законы страны', 'Здесь меняются правила государства.', 'Open country laws', 'Change the rules of government here.'],
  ],
  defence: [
    ['.fleet-budget [data-action="army-budget"]', 'Оборонный бюджет', 'Рядом видны свободные группы флота, личный состав и боеготовность. Бюджет влияет на готовность.', 'Defence budget', 'Check fleet availability, personnel and readiness here. Funding affects readiness.', 'press'],
    ['[data-category="army"]', 'Откройте оборону', 'Здесь состояние армии и флота.', 'Open defence', 'Check the state of the army and navy here.'],
  ],
  press: [
    ['#world-news-dialog [data-action="world-news-close"]', 'Газеты', 'Читайте новости и отвечайте на запросы, когда в статье есть варианты действий.', 'Newspapers', 'Read the news and respond when an article offers action choices.', 'codex'],
    ['.atlas-news-button', 'Откройте газеты', 'Здесь новости и решения по событиям.', 'Open newspapers', 'Find news and event decisions here.'],
  ],
  codex: [
    ['.codex-panel [data-codex-category][aria-pressed="true"]', 'Кодекс', 'Справочник по странам, партиям, организациям и людям. Выберите раздел, чтобы открыть карточки.', 'Codex', 'Look up countries, parties, organisations and people. Choose a section to open its entries.', 'done'],
    ['[data-category="codex"]', 'Откройте Кодекс', 'Здесь можно найти справку по игровому миру.', 'Open the Codex', 'Look up reference information about the game world here.'],
  ],
};

const voteStep = [
  '#result-dialog [data-action="result-close"]',
  'Итог решения',
  'Парламентские итоги показывают голоса «за» и «против». Если нужен повышенный порог, он указан здесь. Закройте итог, чтобы продолжить.',
  'Decision result',
  'Parliamentary results show votes for and against. A higher threshold is shown here when it applies. Close the result to continue.',
];

export function mountOpeningGuide(app, esc) {
  let target, bubble;
  function position() {
    if (!target?.isConnected || !bubble?.isConnected) return;
    const rect = target.getBoundingClientRect();
    const width = bubble.offsetWidth, height = bubble.offsetHeight;
    const centre = rect.left + rect.width / 2;
    const left = Math.min(Math.max(12, centre - width / 2), window.innerWidth - width - 12);
    const above = rect.bottom + height + 12 > window.innerHeight && rect.top >= height + 12;
    const top = above ? rect.top - height - 10 : rect.bottom + 10;
    bubble.style.left = left + 'px';
    bubble.style.top = Math.max(8, Math.min(top, window.innerHeight - height - 8)) + 'px';
    bubble.style.setProperty('--guide-arrow', Math.max(13, Math.min(width - 13, centre - left)) + 'px');
    bubble.classList.toggle('above', above);
  }

  globalThis.addEventListener?.('resize', position);
  app.addEventListener('scroll', position, true);
  return step => {
    target?.classList.remove('opening-guide-target');
    bubble?.remove();
    target = bubble = null;
    if (!step || document.body.classList.contains('on-main-menu')) return;
    const modal = [...app.querySelectorAll('dialog[open]')].at(-1);
    const steps = ['turn', 'defence'].includes(step) && modal?.id === 'result-dialog' ? [voteStep] : STEPS[step] ?? [];
    const english = activeLanguage() === 'en';

    for (const [selector, title, detail, enTitle, enDetail, next] of steps) {
      const element = [...app.querySelectorAll(selector)].find(item =>
        item.getClientRects().length && (!modal || modal.contains(item)));
      if (!element) continue;
      target = element;
      bubble = document.createElement('aside');
      bubble.className = 'opening-guide';
      bubble.setAttribute('aria-label', 'Первый ход');
      const nextStep = step === 'budget' ? 'charter' : next;
      const continueButton = nextStep && nextStep !== 'done'
        ? `<button type="button" data-guide-next="${nextStep}">${english ? 'Next' : 'Далее'}</button>`
        : '';
      const end = nextStep === 'done' ? 'Завершить обучение' : 'Пропустить обучение';
      bubble.innerHTML = `<strong>${esc(english && enTitle ? enTitle : title)}</strong><p>${esc(english && enDetail ? enDetail : detail)}</p><div class="guide-actions">${continueButton}<button type="button" data-action="guide-finish">${end}</button></div>`;
      target.classList.add('opening-guide-target');
      (modal ?? app).append(bubble);
      target.scrollIntoView({block:'nearest', inline:'nearest'});
      position();
      return;
    }
  };
}
