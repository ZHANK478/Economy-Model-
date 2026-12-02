import test from 'node:test';
import assert from 'node:assert/strict';
import {createSimulation,advanceMonth,simulationEnvelope,importSimulationData,replayJournal} from '../src/engine.js';
import {scenarioOptions} from '../src/country-scenarios.js';
import {sectorCapacity,structuralLaborDemand} from '../src/open-economy.js';
import {advanceMonetary} from '../src/monetary.js';
import {executePolitical} from '../src/political-system.js';

const start=(revision=29)=>createSimulation({...scenarioOptions(),economicRevision:revision});

test('UK services hire enough staff to reproduce their expected sales at normal utilisation',()=>{
  const s=start();
  const f=s.firms.find(f=>f.id==='services');
  f.salesExpected*=.8;
  const achieved=sectorCapacity(s,f,structuralLaborDemand(s,f))*s.economy.parameters.normalUtilization;
  assert.ok(Math.abs(achieved/f.salesExpected-1)<1e-6);
});

test('gross rollover can replace near-term principal at a tight net-debt ceiling',()=>{
  let older=start(28);
  older.parameters.maximumPublicDebtRatio=older.metrics.debtRatio/100;
  for(const bond of older.government.domesticBonds)bond.maturity=1;
  const oldAdvance=advanceMonth(older,older.policy,{preserveEconomicRevision:true});
  const next=advanceMonth(older);
  const request=next.lastReport.fiscal.financingRequests[0];
  assert.ok(request.refinancing>0);
  assert.ok(next.lastReport.fiscal.domesticRedeemed>oldAdvance.lastReport.fiscal.domesticRedeemed);
  const fundingInLC=request.domesticIssued+request.nonbankIssued+request.foreignIssuedLC;
  assert.ok(fundingInLC<=request.netIssuanceRoom+request.refinancing+1e-6);
  assert.ok(next.lastReport.fiscal.domesticRedeemed+next.lastReport.fiscal.externalRedeemed*next.exchangeRate>=request.refinancing-1e-6 || next.government.defaultActive);
  assert.ok(Math.abs(next.lastReport.audit.governmentDebt)<1e-4);
  assert.ok(Math.abs(next.lastReport.audit.bankBalance)<1e-4);
});

test('a genuine lending freeze still permits payment default instead of creating cash',()=>{
  const s=start();
  for(const bond of s.government.domesticBonds)bond.maturity=1;
  s.government.excludedUntil=10;
  const result=advanceMonth(s);
  assert.ok(result.government.defaultActive);
  assert.equal(result.lastReport.fiscal.financingRequests[0].domesticIssued,0);
  assert.equal(result.lastReport.fiscal.financingRequests[0].nonbankIssued,0);
  assert.ok(Math.abs(result.lastReport.audit.governmentDebt)<1e-4);
  assert.ok(Math.abs(result.lastReport.audit.bankBalance)<1e-4);
});

test('the revised rate adjusts gradually and funding stress tightens credit independently',()=>{
  const previous=start();
  const calm=structuredClone(previous),stress=structuredClone(previous);
  for(const state of [calm,stress])state.monetary.effectiveRate=5;
  previous.monetary.effectiveRate=5;
  stress.bank.fundingStress=.3;
  advanceMonetary(calm,previous,previous.world,[]);
  advanceMonetary(stress,previous,previous.world,[]);
  assert.ok(stress.monetary.effectiveRate<calm.monetary.effectiveRate);
  assert.ok(stress.monetary.effectiveRate>0);
  const signal=start();
  executePolitical(signal,{kind:'enableHistoricalWorld'});
  signal.month=101;
  const next=advanceMonth(signal);
  const gate=next.lastReport.calculationTrace.creditGate;
  assert.ok(gate.fundingStress>0);
  assert.ok(gate.creditSupply<1);
});

test('mixed revision campaigns load and replay without rewriting earlier results',()=>{
  let s=start(28);
  s=advanceMonth(s,s.policy,{preserveEconomicRevision:true});
  const old=s.journal[0].outcome;
  s=advanceMonth(s);
  assert.deepEqual(s.journal.map(row=>row.economicRevision),[28,29]);
  assert.deepEqual(s.journal[0].outcome,old);
  const loaded=importSimulationData(simulationEnvelope(s));
  const replayed=replayJournal(loaded);
  assert.equal(replayed.economy.revision,29);
  assert.equal(replayed.metrics.realGDPMonthly,s.metrics.realGDPMonthly);
  assert.equal(replayed.metrics.unemployment,s.metrics.unemployment);
});
