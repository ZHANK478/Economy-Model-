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
    ['.codex-panel [data-codex-category][aria-pressed="true"]', 'Кодекс', 'Справочник по странам, партиям, организациям и людям. Выберите раздел, чтобы открыть карточки.', 'Codex', 'Look up countries, parties, organisations and people. Choose a section to open its entries.', 'connections'],
    ['[data-category="codex"]', 'Откройте Кодекс', 'Здесь можно найти справку по игровому миру.', 'Open the Codex', 'Look up reference information about the game world here.'],
  ],
  connections: [
    ['[data-connections-tab="legislative"][aria-pressed="true"]', 'Палата общин', 'Здесь видно, сколько мест у каждой партии и кто заседает в парламенте.', 'House of Commons', 'See each party’s seat count and who sits in Parliament.', 'overview'],
    ['[data-connections-tab="legislative"]', 'Законодательная власть', 'Откройте состав парламента. Соседние вкладки показывают кабинет, фракции и судей.', 'Legislative branch', 'Open the Parliament roster. The other tabs show the cabinet, factions and judges.'],
    ['.main-navigation [data-category="statistics"]', 'Откройте «Связи»', 'Здесь можно узнать, кто занимает ключевые должности.', 'Open Contacts', 'Find the people in key offices.'],
  ],
  overview: [
    ['.overview-panel [data-overview-mode="situations"][aria-pressed="true"]', 'Ситуации', 'Здесь собраны оценки текущего состояния страны. Выберите пункт, чтобы увидеть, почему у него такая оценка.', 'Situations', 'See assessments of current conditions. Select an item to find out what drives its assessment.', 'region'],
    ['.overview-panel:has([data-overview-category="economy"][aria-pressed="true"]) [data-overview-mode="situations"]', 'Политика и ситуации', '«Политика» показывает действующие правила. Переключитесь на «Ситуации», чтобы посмотреть состояние экономики.', 'Policy and situations', 'Policy shows the rules in force. Switch to Situations to see how the economy is doing.'],
    ['.overview-panel [data-overview-category="economy"]', 'Разделы обзора', 'Здесь оборона, законы, экономика и другие области. Откройте экономику.', 'Overview categories', 'Browse defence, laws, the economy and other areas. Open the economy.'],
    ['.main-navigation [data-category="overview"]', 'Откройте «Обзор»', 'Здесь собраны действующие правила и состояние страны.', 'Open Overview', 'See the rules in force and the country’s current conditions.'],
  ],
  region: [
    ['.city-dossier:has([data-codex-location="regions"]) [data-region-section="decisions"]', 'Сведения о регионе', 'Здесь население, ВВП и региональные запросы. В «Решениях» можно посмотреть доступные меры.', 'Region dossier', 'See population, GDP and regional requests. Open Decisions to see the available measures.', 'city'],
    ['.atlas-geography [data-atlas-region="TLG"]', 'Выберите регион', 'Нажмите на Западный Мидленд, чтобы открыть его карточку.', 'Select a region', 'Select the West Midlands to open its dossier.'],
  ],
  city: [
    ['.city-dossier:has([data-codex-city]) [data-city-status]', 'Сведения о городе', 'Значки показывают особенности города. Ниже можно посмотреть население и ВВП.', 'City dossier', 'The icons explain the city’s features. Population and GDP appear below.', 'country'],
    ['[data-atlas-city="TLI"]', 'Выберите город', 'Нажмите на отметку Лондона. У города своя карточка.', 'Select a city', 'Select the London marker to open the city’s dossier.'],
  ],
  country: [
    ['.atlas-dossier .dossier-crest + [data-atlas-dismiss]', 'Сведения о стране', 'Здесь столица, форма правления, членство в организациях и демография.', 'Country dossier', 'See the capital, form of government, memberships and demographics.', 'world'],
    ['.atlas-country-seal[data-atlas-dossier="general"]', 'Флаг страны', 'Нажмите на флаг вверху, чтобы открыть сведения о Великобритании.', 'Your flag', 'Select the flag above to open the United Kingdom’s dossier.'],
  ],
  world: [
    ['[data-atlas-world]', 'Откройте карту мира', 'Глобус переключает Британию и карту мира.', 'Open the world map', 'The globe switches between Britain and the world map.'],
  ],
  worldHome: [
    ['[data-atlas-home]', 'Вернитесь в Британию', 'Флаги на карте открывают сведения о других странах. Британский флаг возвращает на местную карту.', 'Return to Britain', 'Flags open the dossiers of other countries. Select the British flag to return to the local map.'],
    ['[data-atlas-world]', 'Вернитесь в Британию', 'Если британского флага не видно, вернитесь через глобус.', 'Return to Britain', 'If the British flag is out of view, use the globe to return.'],
  ],
  stats: [
    ['[data-atlas-summary][aria-expanded="true"]', 'Показатели страны', 'Под бюджетом видны реальный ВВП, безработица, инфляция, долг и резервы. По ВВП сверху можно открыть график.', 'National indicators', 'Below the budget you can see real GDP, unemployment, inflation, debt and reserves. Select GDP above to open its chart.', 'done'],
    ['[data-atlas-summary]', 'Разверните показатели', 'Нажмите стрелку рядом с бюджетом и решениями.', 'Expand the indicators', 'Select the arrow beside the budget and decisions.'],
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
