# Targeted action, receipt-date and confirmed-savings fixes

## Latest targeted presentation/status repair — November 18, 2026
- Added `src/lib/receipt-presentation.ts` with an exact owner + Claude subscription match, PayPal, first receipt August 27, and three $20 monthly presentation entries (Oct/Sep/Aug). Chat and Evidence used share this configuration. No evidence rows, raw viewer, management routing, mailbox parsing or model calls changed.
- Chat and detail share `subscriptionActionStatus` in `action-rules.ts`: pending/kept tasks remain Subscribed; only a persisted reported action displays its reported outcome. Keep/Cancel remain before report; Keep closes only pending server actions.
- `CancellationProgress.tsx`, `LiveSubscriptions.tsx` and `action-recovery.ts` retain markers when prompts appear/dismiss or Not yet is saved; exact attempts are reconciled, resolved markers are discarded, older completed attempts are not fallback targets, and missing-persistence markers retain a manual confirmation/retry entry. Existing provider URLs and new-tab anchors are unchanged.
- Other changed files: `ReceiptChat.tsx`, `ReceiptDetail.tsx`, `ReceiptRecommendation.tsx`, `receipt-context.functions.ts`, `receipt-presentation.test.mts`, `AGENTS.md`, `roadmap.md`, this report. No migration or receipt-data updates.
- Checks: 80 tests passed (11 new scoped presentation/status/recovery tests), preview compilation OK, public desktop 1280×1800 and phone 393×852 screenshots inspected, no page errors or horizontal overflow. Existing provider-destination regression tests passed.
- Limitation: requester session minting returned no matching account. Signed-in Claude presentation, actual provider navigation/normal or fast return/reload, save-failure UI and Money persistence readback remain unverified end-to-end. No other owner's session was minted; no provider cancellation was performed. These checks require the user to sign in in preview.

## Previous receipt-date implementation — November 18, 2026
- Manage destinations and billing-channel rules were not edited. General Manage links remain untracked external links; explicit change flows use the same real href, new-tab target and synchronous user gesture.
- Chat now says First receipt and reads only persisted `receipt_date`; sync extracts labelled receipt/invoice/payment dates while retaining `email_date`. Available Claude snippets contain forwarding headers, not the genuine August invoice. No August 27 evidence was found among saved snippets; **August evidence was not linked** and the card shows Unknown rather than November. No mailbox scan or LLM call was initiated for chat or this repair.
- Owner-only `subscription_actions` stores idempotent pending attempts, reported outcomes, optional details, original charge schedules, confirmation year, corrections/resumption and history. Older canonical cancellation progress was migrated additively; receipts and previous tracking remain intact.
- Keep closes only pending progress, never reverses a reported provider change. Cancel, Downgrade and Pause use Manage-first / Not now, three explicit outcome choices, optional inputs and manual resume/confirmation entries.
- Durable owner-scoped browser markers are reconciled with server progress at startup or focus. Recovery restores the existing detail, does not infer completion, and does not depend on the detail staying mounted. Failed saves remain visible with retry; pending progress remains available after dismissing the automatic prompt.
- Home Monthly Total no longer has savings entries. Money shows Confirmed savings by currency and confirmation year. Calculations expand snapshotted scheduled charges through December 31, retain previous-year history, omit pending/corrected actions, apply resume/pause boundaries and avoid duplicate avoided charges. Missing schedule/price/effective-date inputs show Savings unavailable while leaving outcomes reported. Historical receipt amounts are not mutated; supported downgrade projections use confirmed replacement facts.

### Changed files for this request
- UI: `CancellationProgress.tsx`, `LiveSubscriptions.tsx`, `Money.tsx`, `Prototype.tsx`, `ReceiptChat.tsx`, `ReceiptDetail.tsx`, `ReceiptRecommendation.tsx` in `src/components/prototype/`.
- Shared rules: `src/lib/action-rules.ts`, `action-recovery.ts`, `receipt-dates.ts`; removed superseded `cancellation-rules.ts` annualized savings.
- Server/data: `src/lib/accounts.functions.ts` (return authenticated owner id), `cancellation.functions.ts`, `receipt-context.functions.ts`, `subscriptions.functions.ts`, `gmail-sync.server.ts`.
- Tests: `src/lib/action-rules.test.mts`, `action-recovery.test.mts`, `cancellation-rules.test.mts` (retained chat/provider regression tests; replaced obsolete annualization assertions).
- Schema: `drizzle/migrations/0009_receipt_dates_and_subscription_action_progress.sql`, tool-generated journal/snapshot and Cloud types.
- Documentation: `AGENTS.md`, `roadmap.md`, this report.

### Verification and remaining limitations
- Rule tests cover $20 on Nov27/Dec27 = $40, year boundaries, optional downgrade/pause inputs, schedule differences, annual non-refunds, month-end anchors, corrections/resumption, overlapping actions, currencies, owner-scoped durable markers, genuine invoice-date extraction, existing provider URLs, receipt parsing and account rules.
- Desktop 1280×1800 and phone 393×852 signed-out preview checks: no page errors or horizontal overflow; existing sign-in rendering preserved. Current preview compilation checked separately.
- Authenticated end-to-end testing remains **unverified**: session minting for the requester returned no matching app account. No other owner's session was selected or minted. Actual PayPal/provider return, full authenticated reload, live save-failure recovery and saved outcome readback therefore cannot be claimed verified; sign in through the preview for those checks.
- Genuine August evidence is unavailable in saved excerpts. A connected-mailbox rescan can persist actual dates from full receipts, but none was performed here and existing received-email dates were not repurposed as receipt dates.
- No provider account was changed, no banking integration or automated receipt-verification pipeline added, and unrelated assets/balances/marketplace/recommendation rules remain unchanged.

---
## Previous implementation (superseded where described above)

## Preserved
- Claude/Spotify detail markup, Known facts, Billing and Management, general Manage button, footer, recommendations and existing navigation are unchanged. Only cancellation progress text/actions and cancellation-specific dialogs were added.
- Existing managementDestination URLs are unchanged, including Claude billing, Spotify account subscriptions and Spotify's saved PayPal billing-channel destination. Links retain actual href, target="_blank" and rel="noopener noreferrer". Tracking runs alongside the click without awaiting persistence before navigation.
- Authentication, Gmail/Outlook connections, scans, parsing, mock financial demonstrations, marketplace and investment code were not modified.

## Changed files
- `src/components/prototype/Assistant.tsx`, `Prototype.tsx`, `ReceiptChat.tsx`: deterministic saved-receipt chat, retained IDs, inline resolution and navigation into the existing ReceiptDetail through LiveHome.
- `src/components/prototype/LiveSubscriptions.tsx`: shared cancellation reads, renewal projections and separate-currency estimated savings in the existing savings area.
- `src/components/prototype/ReceiptRecommendation.tsx`, `CancellationProgress.tsx`: cancellation-specific Manage-first dialog, optional return prompt, saved outcomes, correction/resumed controls.
- `src/lib/receipt-chat.ts`, `receipt-context.functions.ts`: deterministic intent resolution and persisted Keep without Must keep changes.
- `src/lib/cancellation-rules.ts`, `cancellation.functions.ts`, `subscriptions.functions.ts`: owner-persisted progress, alias read resolution, annualization and later-billing review.
- `src/lib/cancellation-rules.test.mts`: concrete savings, intents, currency, unknown values, pending/completed and preserved URL regression assertions.
- `drizzle/migrations/0008_cancellation_progress.sql`, generated journal/snapshot/types: owner-read progress and authenticated atomic outcome history; receipt sync cannot overwrite this separate state.
- `AGENTS.md`, `roadmap.md`: architecture and verification status.

## Verification
- 43 tests passed across cancellation/chat, receipt recommendations, subscription identity and subscription rules.
- Current preview compilation passes.
- Desktop 1280×1800 and phone 393×852 public preview: zero page errors and no horizontal overflow.
- Database inspection confirms cancellation progress fields exist.
- Supported receipt chat routes contain no model invocation, provider fetch, mailbox scan or reparsing; existing background Sync behavior is unchanged.

## Limitations
- Authenticated end-to-end checks could not run: requester has no matching app auth account; account-specific session minting is unavailable to this workspace member. Sign in through preview to test persisted choices and provider popup/return behavior.
- No merchant cancellation was performed. Provider availability/login and the external popup/return interaction remain unverified live.
- No new cancellation-email verifier or actual realized-savings tracker was added. Saved so far is Not tracked yet. Annual savings currently rely on explicit owner-reported completion; historical email-derived cancelled statuses alone are not treated as verified savings.
- Original mailbox rescanning and Outlook consent checks remain outstanding from previous work and were not run for this request.