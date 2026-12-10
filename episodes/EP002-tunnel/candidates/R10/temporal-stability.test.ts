import assert from 'node:assert/strict';
import {stableVisibility,auditVisibility,ALPHA_STEP} from './temporal-stability';
const tests:[string,()=>void][]=[
 ['step cap preserves safety and fades',()=>{const c=[...Array(5).fill(0),...Array(32).fill(1),...Array(5).fill(0)],a=stableVisibility(c);assert(a.every((v,i)=>v<=c[i]));assert(auditVisibility(a).passed);assert(a[5]<=ALPHA_STEP);assert(Math.max(...a)===1);}],
 ['interruption cannot cause repeated re-entry',()=>{const c=[0,...Array(24).fill(1),0,...Array(35).fill(1),0],a=stableVisibility(c);assert(a.slice(0,26).every(x=>x===0));assert(auditVisibility(a).passed);assert(auditVisibility(a).intervals===1);}],
 ['unsafe cue stays hidden',()=>assert.deepEqual(stableVisibility([0,0,0]),[0,0,0])],
 ['cap remains an upper bound',()=>{const c=Array.from({length:120},(_,i)=>Math.max(0,Math.sin(i*.04)));const a=stableVisibility(c);assert(a.every((v,i)=>v<=c[i]+1e-12));assert(auditVisibility(a).passed);}],
 ['invalid cap/rate rejected',()=>{assert.throws(()=>stableVisibility([NaN]));assert.throws(()=>stableVisibility([1.1]));assert.throws(()=>stableVisibility([.5],0));}],
 ['audit detects cuts and repeats',()=>assert.equal(auditVisibility([0,1,0,1]).passed,false)],
 ['deterministic plan',()=>{const c=Array.from({length:50},(_,i)=>i>4&&i<44?1:0);assert.deepEqual(stableVisibility(c),stableVisibility(c));}]
];for(const [name,test] of tests){test();console.log('PASS '+name);}console.log(tests.length+' temporal helper tests passed');
