import {analyticsSections} from './analytics-diagnostics.js';
import {activeLanguage} from './localization.js';

const service = {
  url: 'https://xrttculzgunlvzrlpffi.supabase.co/functions/v1/mandatewright-analytics',
  key: 'sb_publishable_1KYjjoRDhO7d4TfwVzQCQA_JMhnn6HF'
};
export const PLAYTEST_BUILD = '0.4.4.2';
const optOutKey = 'mandatewright.stats.off';
const retentionConsentKey = 'mandatewright.stats.consent';
const funnelKey = 'mandatewright.stats.campaigns';
const stages = ['begin','party','launch','cabinet','vote','month1','month3','month12','election','nextCabinet'];
const cohortKey = 'mandatewright.stats.start-day';
const dayMs = 86_400_000;
const cohortDays = 90;
const idleMs = 5 * 60_000;

export function createPlaytestAnalytics({
  endpoint = /(^|\.)itch\.zone$/i.test(globalThis.location?.hostname ?? '') ? service : null,
  storage, now = Date.now, send = fetch, uuid = () => crypto.randomUUID(),
  testRun = new URLSearchParams(globalThis.location?.search).get('analytics') === 'test',
  visible = globalThis.document?.visibilityState !== 'hidden',
  privacySignal = globalThis.navigator?.globalPrivacyControl === true
} = {}){
  const canEnable = Boolean(endpoint) && !privacySignal && !testRun;
  let allowed = false, retainProgress = false;
  function readPreferences(){
    try {
      storage ??= globalThis.localStorage;
      if(!storage)return {allow:false,retain:false};
      const allow = storage.getItem(optOutKey) !== '1';
      return {allow,retain:allow && storage.getItem(retentionConsentKey) === '1'};
    } catch {
      return {allow:false,retain:false};
    }
  }
  if(canEnable){
    const settings = readPreferences();
    allowed = settings.allow;
    retainProgress = settings.retain;
  }

  let clock = now(), lastActivity = clock, playing = false, playMs = 0, bufferedMs = 0;
  let pending = Object.create(null), cohortCheckedDay, campaignId, section = 'startup', ready = false, lastDiagnostic = -Infinity;
  const outgoing = new Map();
  const campaignStash = Object.create(null);
  const seen = new Set();
  const enabled = () => canEnable && allowed;

  function count(name,value=1){
    if (!enabled() || !Number.isSafeInteger(value) || value < 1) return;
    pending[name] = (pending[name] ?? 0) + value;
  }

  function mark(name){
    if (!enabled() || !visible || seen.has(name)) return;
    seen.add(name);
    count(name);
  }

  function markCohort(){
    if (!enabled() || !retainProgress || !visible || !playing) return;
    const day = Math.floor(clock / dayMs);
    if (day === cohortCheckedDay) return;
    cohortCheckedDay = day;
    try {
      // Track only a date and two reported milestones on the device.
      // Each return is sent as a counter increment, with no linked record.
      const cohort = JSON.parse(storage?.getItem(cohortKey) ?? 'null');
      if (!cohort || !Number.isInteger(cohort.day) || cohort.day > day || day - cohort.day >= cohortDays) {
        storage.setItem(cohortKey,JSON.stringify({day,returns:0}));
        pending.newBrowser = 1;
        flush();
        return;
      }
      const elapsed = day - cohort.day;
      const bit = elapsed === 1 ? 1 : elapsed === 7 ? 2 : 0;
      if (bit && !(cohort.returns & bit)) {
        storage.setItem(cohortKey,JSON.stringify({day:cohort.day,returns:cohort.returns | bit}));
        pending[bit === 1 ? 'returnD1' : 'returnD7'] = 1;
        flush();
      }
    } catch {}
  }

  function update(){
    const t = now();
    if (enabled() && playing && visible) {
      const elapsed = Math.max(0, Math.min(t,lastActivity + idleMs) - clock);
      playMs += elapsed;
      bufferedMs += elapsed;
      if (playMs >= 5 * 60_000) mark('played5');
      if (playMs >= 15 * 60_000) mark('played15');
    }
    clock = t;
  }

  function sendBatch(entry){
    if (entry.sending || now() < entry.retryAt || !enabled()) return;
    entry.sending = true;
    const controller = new AbortController();
    entry.controller = controller;
    entry.attempts++;
    const failed = () => {
      entry.sending = false;
      entry.retryAt = now() + 10_000 * 2 ** (entry.attempts-1);
      if (entry.attempts >= 4) outgoing.delete(entry.id);
    };
    try {
      Promise.resolve(send(endpoint.url, {
        method:'POST', headers:{apikey:endpoint.key,'Content-Type':'application/json'},
        credentials:'omit', referrerPolicy:'no-referrer', keepalive:true, signal:controller.signal, body:entry.body
      })).then(response => {
        if (response.ok || (response.status >= 400 && response.status < 500 && response.status !== 429))
          outgoing.delete(entry.id);
        else failed();
      }).catch(failed);
    } catch {
      failed();
    }
  }

  function enqueue(counters,day,build=PLAYTEST_BUILD){
    for(const key of Object.keys(counters)){
      // Keep requests small even after unusually large offline simulation steps.
      counters[key]=Math.min(counters[key], key==='seconds'?3600:key==='load.ms'?600000:10000);
    }
    const entries=Object.entries(counters);
    for(let index=0;index<entries.length;index+=32){
      const id=uuid(), counters=Object.fromEntries(entries.slice(index,index+32));
      const body=JSON.stringify({build,batch:id,counters,...(day===undefined?{}:{day})});
      const entry={id,body,attempts:0,retryAt:0,sending:false};
      if(outgoing.size>=24){
        const oldest=outgoing.values().next().value;
        oldest.controller?.abort();
        outgoing.delete(oldest.id);
      }
      outgoing.set(id,entry);
      sendBatch(entry);
    }
  }

  function flush(){
    if (!enabled()) return;
    const seconds = Math.floor(bufferedMs / 1000);
    if (seconds) {
      count('seconds',seconds);
      bufferedMs -= seconds * 1000;
    }
    if (Object.keys(pending).length) {
      const counters=pending;
      pending=Object.create(null);
      enqueue(counters);
    }
    for(const entry of outgoing.values())sendBatch(entry);
  }

  function stage(name){
    if(!enabled()||!campaignId||!stages.includes(name))return;
    const currentDay=Math.floor(now()/dayMs);
    let campaigns=campaignStash;
    if(retainProgress){
      try{campaigns=Object.assign(Object.create(null),JSON.parse(storage.getItem(funnelKey)??'null'),campaignStash);}catch{}
    }
    let row=campaigns[campaignId];
    if(!row&&name!=='begin')return;
    row??={day:currentDay,build:PLAYTEST_BUILD,reached:0,sent:0};
    if(currentDay-row.day>=cohortDays||row.day>currentDay)return;
    row.reached|=1<<stages.indexOf(name);
    const increments={};
    while(row.sent<stages.length && (row.reached & (1<<row.sent))) {
      increments['funnel.'+stages[row.sent]]=1;
      row.sent++;
    }
    campaigns[campaignId]=row;
    campaignStash[campaignId]=row;
    if(retainProgress){
      const retained=Object.entries(campaigns).filter(([,item])=>currentDay-item.day<cohortDays);
      try{storage.setItem(funnelKey,JSON.stringify(Object.fromEntries(retained.slice(-120))));}catch{}
    }
    if(Object.keys(increments).length)enqueue(increments,row.day,row.build);
  }

  function setCollection(value){
    if(allowed===value)return;
    allowed = value;
    pending = Object.create(null);
    for(const entry of outgoing.values())entry.controller?.abort();
    outgoing.clear();
    for(const id of Object.keys(campaignStash))delete campaignStash[id];
    bufferedMs = 0;
    playMs = 0;
    cohortCheckedDay = undefined;
    clock = lastActivity = now();
  }

  function setRetention(value){
    if(retainProgress===value)return;
    retainProgress = value;
    cohortCheckedDay = undefined;
    if(value) markCohort();
  }

  function clearRetention(){
    storage.removeItem(retentionConsentKey);
    storage.removeItem(cohortKey);
    storage.removeItem(funnelKey);
  }

  return {
    available: canEnable,
    get enabled(){return enabled();},
    get retainsProgress(){return enabled() && retainProgress;},
    privacySignal,
    toggle(){
      if (!canEnable) return;
      setCollection(!allowed);
      if(!allowed)setRetention(false);
      try {
        if (allowed) storage.removeItem(optOutKey);
        else {
          storage.setItem(optOutKey,'1');
          clearRetention();
        }
      } catch {}
      if(allowed)mark('section.'+section);
    },
    toggleRetention(){
      if(!enabled() || !storage)return;
      try {
        if(retainProgress)clearRetention();
        else storage.setItem(retentionConsentKey,'1');
      } catch {
        setRetention(false);
        return;
      }
      setRetention(!retainProgress);
    },
    syncPreference(event){
      if(!canEnable || ![null,optOutKey,retentionConsentKey].includes(event.key))return;
      const settings = readPreferences();
      setCollection(settings.allow);
      setRetention(settings.retain);
    },
    interact(){
      update();
      lastActivity = clock;
      markCohort();
    },
    mark,count,stage,
    campaign(id){campaignId=id;},
    section(value){section=analyticsSections.includes(value)?value:'other';mark('section.'+section);},
    failure(action,reason){count('failure.'+action+'.'+reason);},
    diagnostic(kind,reason,inSection=section){
      if(!enabled())return;
      count('error.'+(analyticsSections.includes(inSection)?inSection:'other')+'.'+kind+'.'+reason);
      const t=now();
      if(t-lastDiagnostic>=10_000){lastDiagnostic=t;flush();}
    },
    ready(ms){
      if(ready)return;
      ready=true;
      if(!Number.isFinite(ms)||ms<0)return;
      count('load.samples');
      count('load.ms',Math.max(1,Math.min(600000,Math.round(ms))));
      count('load.'+(ms<1000?'under1':ms<3000?'under3':ms<10000?'under10':'over10'));
      flush();
    },
    play(value, resumed = false){
      update();
      playing = value;
      lastActivity = clock;
      if (playing) {
        mark('play');
        mark(resumed ? 'resume' : 'newGame');
        markCohort();
      }
      flush();
    },
    tick(){
      update();
      flush();
    },
    visibility(value){
      update();
      visible = value;
      if (!value) flush();
    }
  };
}

export const playtestAnalytics=createPlaytestAnalytics();

function analyticsToggleLabel(analytics){
  const en = activeLanguage() === 'en';
  if (analytics.enabled) return en ? 'Turn off play statistics' : 'Отключить статистику игры';
  return en ? 'Turn on play statistics' : 'Включить статистику игры';
}

function retentionToggleLabel(analytics){
  const en = activeLanguage() === 'en';
  if(analytics.retainsProgress) return en ? 'Stop measuring return visits' : 'Отключить подсчёт повторных заходов';
  return en ? 'Allow measuring return visits' : 'Разрешить подсчёт повторных заходов';
}

export function handleAnalyticsToggle(analytics, button){
  if(!button)return false;
  if(button.hasAttribute('data-analytics-toggle'))analytics.toggle();
  else if(button.hasAttribute('data-retention-toggle'))analytics.toggleRetention();
  else return false;
  const panel = button.closest('details');
  panel.querySelector('[data-analytics-toggle]').textContent=analyticsToggleLabel(analytics);
  const retention = panel.querySelector('[data-retention-toggle]');
  retention.textContent=retentionToggleLabel(analytics);
  retention.disabled=!analytics.enabled;
  if(retention.disabled)panel.querySelector('[data-analytics-toggle]').focus();
  return true;
}

export function analyticsField(analytics){
  const en = activeLanguage() === 'en';
  const heading = en ? 'Privacy' : 'Конфиденциальность';
  const details = en
    ? 'Mandatewright uses game statistics to improve the game. It sends totals for starts, play time, progress, sections visited and errors. Saves, names and persistent player or device IDs are never sent.'
    : 'Mandatewright использует статистику, чтобы улучшать игру. Игра отправляет счётчики запусков, времени игры, прогресса, посещений разделов и ошибок. Сохранения, имена и постоянные идентификаторы игрока или устройства не отправляются.';
  const retentionDetails = en
    ? 'If you allow return statistics, the game stores your first play date and campaign milestones in this browser to count returns and progress across visits.'
    : 'Если ты разрешишь подсчёт повторных заходов, игра будет хранить дату первой игры и отметки прохождения в этом браузере, чтобы подсчитывать возвраты и учитывать прогресс между заходами.';
  const unavailable = analytics.privacySignal
    ? (en ? 'Your browser’s Global Privacy Control has disabled play statistics.' : 'Статистика отключена сигналом конфиденциальности браузера.')
    : (en ? 'Play statistics are unavailable in this version.' : 'В этой версии статистика недоступна.');
  return `<details data-locale-fixed><summary>${heading}</summary><p class="small">${details}</p>${
    analytics.available
      ? `<button type="button" data-analytics-toggle>${analyticsToggleLabel(analytics)}</button><p class="small">${retentionDetails}</p><button type="button" data-retention-toggle ${analytics.enabled?'':'disabled'}>${retentionToggleLabel(analytics)}</button>`
      : `<p>${unavailable}</p>`
  }</details>`;
}
