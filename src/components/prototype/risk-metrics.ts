export const RISK_EVALUATION = {
  label: "Validation test",
  disclosure: "Controlled test results, not production performance.",
  total: 20,
  before: 9,
  after: 17,
  remaining: 3,
  groups: [
    "5 nonexistent subscriptions or incorrect facts",
    "5 missing essential-use or context cases",
    "5 ambiguous transaction cases",
    "5 unexpected-input cases",
  ],
} as const;
