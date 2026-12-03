<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

# ValuLoop engineering rules
- Receipt chat defaults to persisted receipt dates; explicitly scoped presentation presets stay separate from raw evidence and routing. Owner/canonical actions stay separate from receipts; pending tasks never change subscription status, and durable recovery is settled only by saved explicit outcomes, not dialog display. Confirmed savings expand snapshotted schedules only within the original confirmation year in Money. Why: preserve provider navigation, recovery and reproducible real-money calculations.

- Stack is TanStack Start + Lovable hosting; never switch frameworks. Why: platform constraint.
- Keep the phone-sized experience at `/`; only OAuth returns and authenticated scheduled callbacks add endpoints. Why: preserve the phone experience.
- Mock data and money helpers live in `src/components/prototype/data.ts`, integer cents only. Why: deterministic code owns numbers, never the LLM.
- Account identity, receipt subscriptions and evidence use owner-scoped Cloud storage; other financial demonstrations remain local state. Why: real Home data must never mix with mock financial values.
- Dashboard summaries use isolated read-only receipt selectors and an explicit Dashboard presentation window; only the Dashboard card passes the shared list's dashboard filter, and category bars use active monthly prices. Why: preserve Home's full list, action projections, currency grouping, and receipt evidence without writing presentation changes to storage.
- Mail sync shares receipt parsing across Gmail MIME and Outlook Graph batches, with provider-scoped progress/deduplication and encrypted per-user handles; AI receives only receipt excerpts and never owns money. Why: privacy and resumable, deterministic processing.
- Receipt-backed details share deterministic period, payment-method and management-destination helpers; payment plans are stored separately by kind and excluded from monthly subscription totals. Why: real facts and money must remain consistent across Home and detail.
- Consolidate open receipt identities owner-by-owner after sync and review, resolving merged aliases before updates and copying evidence to the canonical record; leave closed records unchanged, persist Home pins on canonical subscriptions and select pinned slots before date sorting. Why: repeat scans count once without losing provenance, settled records or preferences.
- Connect personal Gmail or Outlook after verified app authentication; bind consent attempts to the signed-in owner and expected mailbox, exchange codes server-side and encrypt per-provider handles. Why: consent is not sign-in and credentials must stay private. Standalone mail consent redirects; the embedded preview uses popup completion because providers block iframes.
- Usernames are display names, never anonymous email lookups; validate session identity, age and uniqueness server-side. Why: prevent enumeration and cross-user access.
- Unknown values are `null` and rendered as "Unknown", never guessed. Why: product principle.
- Every recommendation shows evidence and reasons; consequential actions require an approval sheet. Why: explainability + user approval.
- Receipt detail recommendations use deterministic integer-cent comparisons against stored regional plan-price references, with owner-saved context and approval-gated decisions; usage remains unmeasured and decisions never call merchant change APIs. Why: evidence-based advice must not imply actions or usage that did not occur.
- Colors come from semantic tokens in `src/styles.css` (dark theme: #0A0A0A black dominant, #18E36E green accents and glow, #FFFFFF white only, Manrope); urgency shown with icons, bold text and thick borders, never extra hues. Why: friendly, calm design system.
