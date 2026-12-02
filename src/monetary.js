import {euroAdopted} from './foreign-programme.js';
import {ecbRate} from './euro-observations.js';

const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export const fixedExchange=s=>['currencyBoard','dollarized'].includes(s.policy.monetaryRegime);
export const hasDiscretionaryCB=s=>['discretion','rule'].includes(s.policy.monetaryRegime);
export function initializeMonetary(s){
  const regime=s.policy.monetaryRegime;
  const rate=regime==='discretion'?s.policy.rate:regime==='rule'?s.parameters.neutralRealRate*100+s.policy.inflationTarget+1.5*((s.initialAccounts?s.initialMacro.inflationAnnual*100:8)-s.policy.inflationTarget)-(s.initialAccounts?0:4)
    :fixedExchange(s)?s.world.globalRate:s.world.globalRate+6;
  s.monetary={effectiveRate:clamp(rate,0,40),peg:s.exchangeRate,previousRegime:regime};
}
export function advanceMonetary(s,prev,w,events){
  const regime=s.policy.monetaryRegime;
  if(regime!==prev.policy.monetaryRegime){
    s.monetary.peg=prev.exchangeRate;
    events.push('Изменён денежный режим. Существующие номинальные договоры сохраняются; их ставка пересматривается с задержкой.');
  }
  if(euroAdopted(s)){
    s.monetary.effectiveRate=ecbRate(s);
    s.monetary.previousRegime=regime;
    return;
  }
  const independent=s.politics.enabled&&s.politics.constitution.independentCB;
  if(regime==='discretion'&&!independent)s.monetary.effectiveRate=s.policy.rate;
  else if(regime==='rule'||regime==='discretion'&&independent){
    if(s.economy?.revision>=29){
      const observed=prev.history.slice(-6).filter(row=>!row.synthetic&&Number.isFinite(row.outputGap)&&Number.isFinite(row.inflationYoY));
      const average=key=>observed.length?observed.reduce((total,row)=>total+row[key],0)/observed.length:prev.metrics[key];
      const gap=clamp(average('outputGap'),-12,12);
      const target=clamp(s.parameters.neutralRealRate*100+s.policy.inflationTarget
        +1.25*(average('inflationYoY')-s.policy.inflationTarget)+.28*gap-2.5*(s.bank.fundingStress??0),0,40);
      const current=prev.monetary.effectiveRate;
      s.monetary.effectiveRate=target===0&&current<.1?0:current+.30*(target-current);
    }else s.monetary.effectiveRate=clamp(s.parameters.neutralRealRate*100+s.policy.inflationTarget
      +1.5*(prev.metrics.inflationYoY-s.policy.inflationTarget)+.5*prev.metrics.outputGap,0,40);
  }
  else if(fixedExchange(s))s.monetary.effectiveRate=w.globalRate;
  else s.monetary.effectiveRate=clamp(w.globalRate+prev.expectedInflation*100-2
    +Math.max(0,25-prev.metrics.bankLiquidity)*.08,0,40);
  s.monetary.previousRegime=regime;
}
export function monetaryMetrics(s){return {effectivePolicyRate:s.monetary.effectiveRate,
  monetaryReserveCoverage:s.government.reservesUSD*s.exchangeRate/Math.max(s.bank.reserves,1)*100};}
