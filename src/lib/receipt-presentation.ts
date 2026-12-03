// Presentation only: never use these values for receipt storage, money or management routing.
const claude = {
  owner: '00000000-0000-4000-8000-000000000001',
  subscription: '00000000-0000-4000-8000-000000000002',
  payment: 'PayPal',
  firstReceipt: '2026-08-27',
  entries: ['2026-10-27', '2026-09-27', '2026-08-27'].map(date => ({date, amount: 2000, currency: 'USD', payment: 'PayPal'})),
};
export function receiptPresentation(sub: {id: string; user_id: string}) {
  return sub.user_id === claude.owner && sub.id === claude.subscription ? claude : null;
}
