import type { ChangeKind } from './action-rules';
export type RecoveryMarker = {owner:string;subscription:string;kind:ChangeKind;attempt:string;at:string};
const key = (owner:string) => `valuloop-action-return:${owner}`;
export function readRecovery(owner:string): RecoveryMarker | null {
  try {
    const marker = JSON.parse(localStorage.getItem(key(owner)) ?? 'null');
    return marker?.owner === owner && typeof marker.subscription==='string' && ['cancel','pause','downgrade'].includes(marker.kind) && typeof marker.attempt==='string' ? marker : null;
  } catch { return null; }
}
export function writeRecovery(marker:RecoveryMarker) { localStorage.setItem(key(marker.owner),JSON.stringify(marker)); }
export function clearRecovery(owner:string) { localStorage.removeItem(key(owner)); }
export function recoveryAttempt(marker: RecoveryMarker, actions: {id:string;subscription_id:string;kind:string;state:string}[]) {
  return actions.find(a=>a.id===marker.attempt && a.subscription_id===marker.subscription && a.kind===marker.kind);
}
export function settlesRecovery(operation: string) {
  return ['report','keep','correct','resume','update'].includes(operation);
}