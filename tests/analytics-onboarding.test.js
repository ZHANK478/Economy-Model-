import test from 'node:test';
import assert from 'node:assert/strict';
import {createGameplayObservation} from '../src/analytics-gameplay.js';
import {createPlaytestAnalytics} from '../src/playtest-analytics.js';

test('coalition, first reform and map counters share existing analytics batches',async()=>{
  const sent=[];
  const analytics=createPlaytestAnalytics({
    endpoint:{url:'https://example.invalid',key:'test'},
    storage:{getItem:()=>null},
    send:async(_url,request)=>{sent.push(JSON.parse(request.body));return {ok:true};},
  });
  const observation=createGameplayObservation(analytics);
  const {onboarding}=observation;
  const state={month:0,government:{defaults:0},politics:{executive:{playerParty:'player'},bills:[]}};
  observation.reset(state);
  onboarding.coalitionOpened();
  onboarding.coalitionOpened();
  onboarding.coalitionAction('form','attempt');
  onboarding.coalitionAction('form','blocked','Нужно большинство');
  onboarding.coalitionAction('accept','attempt');
  onboarding.coalitionAction('accept','accepted');
  onboarding.coalitionAction('form','accepted');
  const bill={id:314,sponsor:'player',status:'rejected',patch:{vat:25},finalVote:{yes:20,no:30,quorum:30}};
  state.politics.bills.push(bill);
  observation.update(state);
  onboarding.coalitionOpened(); // Rerendering does not count as choosing negotiations.
  onboarding.proposal({vat:23});
  bill.status='passed';
  observation.update(state);
  onboarding.openedReport('newspaper');
  onboarding.openedReport('newspaper');
  onboarding.openedReport('report');
  onboarding.proposal({education:5});
  state.month=2;
  observation.update(state);
  assert.equal(onboarding.mapOpened(),true);
  assert.equal(onboarding.mapOpened(),undefined);
  analytics.count('mapAction.city.attempt');
  analytics.count('mapAction.city.error');
  assert.equal(sent.length,0);
  analytics.tick();
  assert.equal(sent.length,1);
  const {build,counters}=sent[0];
  assert.equal(build,'0.4.4.4');
  assert.equal(counters['onboarding.coalition.opened'],1);
  assert.equal(counters['onboarding.coalition.offerAttempt'],1);
  assert.equal(counters['onboarding.coalition.agreed'],1);
  assert.equal(counters['onboarding.coalition.cabinetBlocked.majority'],1);
  assert.equal(counters['onboarding.coalition.formed'],1);
  assert.equal(counters['onboarding.reform.rejected'],1);
  assert.equal(counters['onboarding.reform.enacted'],1);
  assert.equal(counters['onboarding.afterRejection.retry'],1);
  assert.equal(counters['onboarding.afterRejection.coalition'],undefined);
  assert.equal(counters['onboarding.afterReform.newspaper'],1);
  assert.equal(counters['onboarding.afterReform.report'],1);
  assert.equal(counters['onboarding.afterReform.nextProposal'],1);
  assert.equal(counters['onboarding.afterReform.nextMonth'],1);
  assert.equal(counters['onboarding.month2'],1);
  assert.equal(counters['mapAction.open.attempt'],1);
  assert.equal(counters['mapAction.city.error'],1);
  assert.deepEqual(Object.keys(sent[0]).sort(),['batch','build','counters']);
  analytics.toggle();
  onboarding.coalitionAction('accept','blocked','Нужно большинство');
  analytics.count('mapAction.city.attempt');
  analytics.tick();
  assert.equal(sent.length,1);
});
