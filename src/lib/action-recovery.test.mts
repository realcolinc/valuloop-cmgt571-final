import {test,expect} from 'bun:test';
import {readRecovery,writeRecovery,clearRecovery,type RecoveryMarker} from './action-recovery';
const store=new Map<string,string>();
Object.defineProperty(globalThis,'localStorage',{value:{getItem:(k:string)=>store.get(k) ?? null,setItem:(k:string,v:string)=>store.set(k,v),removeItem:(k:string)=>store.delete(k)},configurable:true});
const marker:RecoveryMarker={owner:'owner-a',subscription:'canonical',kind:'pause',attempt:'attempt-a',at:'2026-11-18T00:00:00Z'};
test('durable marker restores action and canonical identity after remount',()=>{writeRecovery(marker);expect(readRecovery('owner-a')).toEqual(marker);});
test('account switch cannot recover another owner action',()=>expect(readRecovery('owner-b')).toBe(null));
test('handled marker clears without affecting another owner',()=>{writeRecovery({...marker,owner:'owner-b'});clearRecovery('owner-a');expect(readRecovery('owner-a')).toBe(null);expect(readRecovery('owner-b')?.kind).toBe('pause');});
test('malformed recovery state does not restore a guessed action',()=>{store.set('valuloop-action-return:broken','{"owner":"broken","kind":"cancel"}');expect(readRecovery('broken')).toBe(null);});