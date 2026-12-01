import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignSaves} from '../src/campaign-saves.js';
import {createBrowserStorage} from '../src/storage.js';
import {autosaveSnapshot} from '../src/save-files.js';

test('named saves survive reopening and delete independently of the autosave and other slots', async () => {
  const records = new Map([['economy-model-v5', 'existing autosave']]);
  const disk = {
    get length() { return records.size; },
    key: index => [...records.keys()][index],
    getItem: key => records.get(key) ?? null,
    setItem: (key, value) => records.set(key, value),
    removeItem: key => records.delete(key),
  };
  const storage = createBrowserStorage({localStorage:disk, indexedDB:null});
  let sequence = 0;
  const saves = campaignSaves(storage, {now:() => ++sequence, makeId:() => String(sequence)});
  const state = {month:1, journal:[{month:1, applied:true}], policy:{incomeTax:20}};
  await saves.save(' Первая партия ', '02.2000', autosaveSnapshot(state, {incomeTax:21}, {version:1, openingGuide:'budget'}, '5.0.0'));
  state.month = 2;
  state.journal.push({month:2});
  await saves.save('', '03.2000', autosaveSnapshot(state, state.policy, {}, '5.0.0'));
  const reopened = campaignSaves(createBrowserStorage({localStorage:disk, indexedDB:null}));
  const [latest, first] = await reopened.list();
  assert.equal(latest.name, '03.2000');
  assert.equal(first.name, 'Первая партия');
  const old = await reopened.load(first.key);
  assert.equal(old.state.month, 1);
  assert.deepEqual(old.state.journal, [{month:1, applied:true}]);
  assert.equal(old.draftPolicy.incomeTax, 21);
  assert.equal(old.newspaper.openingGuide, 'budget');
  await reopened.remove(first.key);
  assert.deepEqual(await reopened.list(), [latest]);
  await assert.rejects(reopened.load(first.key), /Сохранение не найдено/);
  assert.equal(await storage.get('economy-model-v5'), 'existing autosave');
});

test('a long autosave fits a quota that rejects the old format and reloads without lost history', async () => {
  const records = new Map();
  let quota = Infinity;
  const disk = {
    get length() {return records.size;},
    key: index => [...records.keys()][index],
    getItem: key => records.get(key) ?? null,
    setItem(key,value) {
      if(Buffer.byteLength(value)>quota)throw new DOMException('Storage limit','QuotaExceededError');
      records.set(key,value);
    },
    removeItem: key => records.delete(key),
  };
  const open = () => campaignSaves(createBrowserStorage({localStorage:disk,indexedDB:null}),{now:()=>2});
  const state = {month:6, journal:[{month:6}], policy:{incomeTax:20}};
  const key = 'whips-campaign-auto:campaign';
  const snapshot = () => autosaveSnapshot(state,state.policy,{version:1},'5.0.0',undefined,'campaign');
  disk.setItem(key,JSON.stringify({time:1,name:'Campaign',date:'07.2000',snapshot:snapshot()}));
  assert.deepEqual((await open().load(key)).state,state);

  state.month=120;
  state.journal=Array.from({length:120},(_,month)=>({month,summary:'Journal entry '.repeat(120)}));
  quota=16_384;
  assert.throws(()=>disk.setItem(key,JSON.stringify({time:2,snapshot:snapshot()})),{name:'QuotaExceededError'});
  await open().saveAutomatic('campaign','Campaign','01.2010',snapshot());
  const reopened=open();
  assert.deepEqual(await reopened.list(),[{key,time:2,name:'Campaign',date:'01.2010',automatic:true}]);
  assert.deepEqual((await reopened.load(key)).state,state);

  const previous=records.get(key);
  quota=1;
  await assert.rejects(reopened.saveAutomatic('campaign','Campaign','07.2010',snapshot()),{name:'QuotaExceededError'});
  assert.equal(records.get(key),previous);
});

test('a newer fallback autosave takes priority over an older IndexedDB copy', async()=>{
  const snapshot=month=>autosaveSnapshot({month,journal:[]},{},{},'5.0.0');
  const primary={time:1,snapshot:snapshot(6)};
  const fallback=JSON.stringify({time:2,snapshot:snapshot(12)});
  const storage={get:async(key,choose)=>choose(primary,fallback)};
  assert.equal((await campaignSaves(storage).load('whips-campaign-auto:campaign')).state.month,12);
});
