import {decisionFailureReason} from './analytics-diagnostics.js';

const reformKey = patch => Object.keys(patch ?? {}).sort().join(',');
const recordsFailure = new Set(['calendar','coalition','retry','otherReform']);

export function createOnboardingObservation(analytics){
  let active=false, seen=new Set(), firstRejection, firstEnactment;

  function once(metric){
    if(!active || !analytics.enabled || seen.has(metric))return;
    seen.add(metric);
    analytics.count(metric);
    return true;
  }

  function afterRejection(action){
    if(firstRejection===undefined || !recordsFailure.has(action))return;
    once('onboarding.afterRejection.'+action);
    firstRejection=undefined;
  }

  function proposal(patch){
    if(!active || !analytics.enabled)return;
    const key=reformKey(patch);
    if(!key)return;
    once('onboarding.reform.proposed');
    if(firstEnactment!==undefined)once('onboarding.afterReform.nextProposal');
    if(firstRejection!==undefined)afterRejection(firstRejection===key?'retry':'otherReform');
  }

  return {
    reset(state){
      active=Boolean(state);
      seen=new Set();
      firstRejection=firstEnactment=undefined;
    },
    coalitionOpened(){once('onboarding.coalition.opened');},
    coalitionVisited(){if(analytics.enabled)afterRejection('coalition');},
    mapOpened(){return once('mapAction.open.attempt');},
    coalitionAction(mode,outcome,error){
      if(!active || !analytics.enabled || !['accept','compromise','form'].includes(mode))return;
      const phase=mode==='form'?'cabinet':'offer';
      if(outcome==='attempt'){
        if(phase==='offer'){
          once('onboarding.coalition.partner');
          afterRejection('coalition');
        }
        once('onboarding.coalition.'+phase+'Attempt');
      }else if(outcome==='accepted'){
        once('onboarding.coalition.'+(phase==='offer'?'agreed':'formed'));
      }else{
        once('onboarding.coalition.'+phase+'Blocked.'+decisionFailureReason(error));
      }
    },
    proposal,
    rejected(patch){
      const key=reformKey(patch);
      if(!analytics.enabled || !key || seen.has('onboarding.reform.rejected'))return;
      once('onboarding.reform.rejected');
      if(active)firstRejection=key;
    },
    enacted(patch,month){
      if(!active || !analytics.enabled || !reformKey(patch) || firstEnactment!==undefined)return;
      once('onboarding.reform.enacted');
      firstEnactment=month;
    },
    openedReport(kind){
      if(firstEnactment!==undefined && ['newspaper','report'].includes(kind))
        once('onboarding.afterReform.'+kind);
    },
    advance(oldMonth,newMonth){
      if(!analytics.enabled || newMonth<=oldMonth)return;
      afterRejection('calendar');
      if(firstEnactment!==undefined && newMonth>firstEnactment)
        once('onboarding.afterReform.nextMonth');
      if(oldMonth<2 && newMonth>=2)once('onboarding.month2');
    },
  };
}
