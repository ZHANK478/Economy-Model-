import {activeLanguage} from './localization.js';

const lessons = [
  [
    ['Коалиция', 'Откройте «Политика» → «Парламент». Сравните места и условия партий. Примите условия союзника и нажмите «Сформировать правительство», когда вместе наберёте большинство.'],
    ['Coalition', 'Open Politics → Parliament. Compare parties’ seats and terms. Accept a partner’s terms and select Form government once you have a majority together.'],
  ],
  [
    ['Решения правительства', 'В «Решениях» выберите раздел и измените меру, например ставку налога. Подтвердите число клавишей Enter или передвиньте ползунок. Смотрите счётчик решений на карте: часть мер требует голосования.'],
    ['Government decisions', 'Open Decisions, choose a category and change a policy such as a tax rate. Press Enter to confirm a number or move the slider. Check the decisions counter on the map. Some measures require a vote.'],
  ],
  [
    ['Голосование', 'В итогах смотрите голоса «за» и «против». Для повышенного порога игра показывает, сколько голосов и какой процент нужны. Для обычного закона нужно больше половины всех мест при кворуме. Для поправки порог задаёт конституция. Принятые изменения политики применяются при расчёте следующего месяца.'],
    ['Voting', 'Check the votes for and against in the result. When a higher threshold applies, the result shows the votes and percentage required. An ordinary bill needs more than half of all seats and a quorum. The constitution sets the threshold for amendments. Adopted policy changes apply when the next month is calculated.'],
  ],
  [
    ['Конституция', 'Откройте «Законы страны», выберите статью и измените её правило. Отправьте поправку на голосование. Если правила требуют референдума, вернитесь к «Законам страны» и проведите его после одобрения парламентом.'],
    ['Constitution', 'Open Country laws, choose an article and change its rule. Submit the amendment for a vote. If a referendum is required, return to Country laws and hold it after parliamentary approval.'],
  ],
  [
    ['Месяц и бюджет', '«Следующий месяц» применяет решения и пересчитывает экономику. Баланс бюджета показывает разницу между доходами и расходами за месяц. Деньги в казне показывают, сколько средств осталось.'],
    ['Month and budget', 'Next month applies decisions and recalculates the economy. The budget balance is the difference between monthly revenue and spending. The treasury shows your remaining funds.'],
  ],
  [
    ['Оборона', 'В «Обороне» видны личный состав, резерв, готовность и свободные группы флота. Бюджет влияет на готовность. Предложения об участии в миссиях приходят в «Газетах», где можно выбрать ответ.'],
    ['Defence', 'Defence shows active personnel, reserves, readiness and available fleet groups. Funding affects readiness. Mission requests arrive in Newspapers, where you can choose a response.'],
  ],
  [
    ['Газеты и регионы', 'Открывайте «Газеты» для новостей и решений по событиям. Нажмите на город или регион на карте, чтобы увидеть местные показатели и запросы властей.'],
    ['Newspapers and regions', 'Open Newspapers for news and decisions about events. Select a city or region on the map to see local indicators and requests from local authorities.'],
  ],
  [
    ['Кодекс', 'Кодекс объясняет страны, партии, организации и политические институты. Открывайте его, когда нужно понять термин или найти правило, которое применяется в игре.'],
    ['Codex', 'The Codex explains countries, parties, organisations and political institutions. Open it when you need to look up a term or understand a rule used in the game.'],
  ],
];

export function mountTutorial() {
  const dialog = document.createElement('dialog');
  dialog.className = 'opening-guide tutorial-lessons';
  dialog.setAttribute('aria-labelledby', 'tutorial-heading');
  dialog.setAttribute('data-locale-fixed', '');
  dialog.innerHTML = `
    <header><span data-tutorial-label></span><span data-tutorial-page></span></header>
    <h2 id="tutorial-heading" tabindex="-1"></h2>
    <p data-tutorial-text></p>
    <footer>
      <button type="button" data-tutorial-step="-1"></button>
      <button type="button" data-tutorial-close></button>
      <button type="button" data-tutorial-step="1"></button>
    </footer>
    <button type="button" data-tutorial-practice hidden></button>`;
  document.body.append(dialog);
  const heading = dialog.querySelector('h2');
  const back = dialog.querySelector('[data-tutorial-step="-1"]');
  const next = dialog.querySelector('[data-tutorial-step="1"]');
  const close = dialog.querySelector('[data-tutorial-close]');
  const practiceButton = dialog.querySelector('[data-tutorial-practice]');
  let page = 0, practice;
  function render() {
    const english = activeLanguage() === 'en';
    const [title, detail] = lessons[page][Number(english)];
    heading.textContent = title;
    dialog.querySelector('[data-tutorial-text]').textContent = detail;
    dialog.querySelector('[data-tutorial-label]').textContent = english ? 'Tutorial' : 'Обучение';
    dialog.querySelector('[data-tutorial-page]').textContent = `${page + 1} / ${lessons.length}`;
    back.textContent = english ? 'Back' : 'Назад';
    back.disabled = page === 0;
    close.textContent = english ? 'Close' : 'Закрыть';
    practiceButton.hidden = !practice;
    practiceButton.textContent = english ? 'Practise in a new campaign' : 'Практика в новой кампании';
    next.textContent = page === lessons.length - 1
      ? (english ? 'Finish' : 'Завершить')
      : (english ? 'Next' : 'Далее');
  }
  function turn(delta) {
    if (page + delta === lessons.length) {
      dialog.close();
      return;
    }
    page += delta;
    render();
    heading.focus();
  }
  back.onclick = () => turn(-1);
  next.onclick = () => turn(1);
  close.onclick = () => dialog.close();
  practiceButton.onclick = () => {
    dialog.close();
    practice?.();
  };
  return (startPractice, firstPage = 0) => {
    if (dialog.open) return;
    practice = startPractice;
    page = firstPage;
    render();
    dialog.showModal();
    heading.focus();
  };
}
