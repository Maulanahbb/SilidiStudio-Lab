import {auditBeats,beatAt} from './editorial-beats';import {state,DEFAULT,total} from './model';
const n=auditBeats();for(let f=0;f<total(DEFAULT);f++){const s=state(f,DEFAULT),a=beatAt(s);if(a.local<a.beat.from||a.local>=a.beat.to||!Number.isFinite(a.progress)||a.badgeOpacity<0||a.badgeOpacity>1)throw Error('Frame '+f);}
console.log('PASS '+n+' editorial beats across 3327 measured frames; word alignment pending listening review');
