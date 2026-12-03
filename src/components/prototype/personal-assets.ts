export type AssetCurrency = "USD" | "HKD";
export type AssetRegion = "United States" | "Hong Kong";

export type PersonalAssetAccount = {
  id: string;
  region: AssetRegion;
  institution: string;
  name: string;
  type: string;
  currency: AssetCurrency;
  balanceCents: number;
  note?: string;
};

export type PersonalLiability = {
  id: string;
  region: AssetRegion;
  name: string;
  currency: "USD";
  balanceCents: number;
};

export const GUEST_ASSET_SNAPSHOT = {
  asOf: "Nov 18, 2026",
  source: "Sample workspace",
  referenceUsdToHkd: 7.86531,
  accounts: [
    {
      id: "guest-checking",
      region: "United States",
      institution: "Northstar Bank",
      name: "Checking",
      type: "Cash account",
      currency: "USD",
      balanceCents: 428_650,
    },
    {
      id: "guest-savings",
      region: "United States",
      institution: "Northstar Bank",
      name: "Savings",
      type: "Savings account",
      currency: "USD",
      balanceCents: 1_240_000,
    },
    {
      id: "guest-brokerage",
      region: "United States",
      institution: "Robinhood",
      name: "Investment Account",
      type: "Brokerage",
      currency: "USD",
      balanceCents: 785_400,
    },
    {
      id: "guest-hk-wallet",
      region: "Hong Kong",
      institution: "Harbour Bank",
      name: "Global Wallet",
      type: "Foreign-currency deposit",
      currency: "USD",
      balanceCents: 360_000,
    },
    {
      id: "guest-hk-cash",
      region: "Hong Kong",
      institution: "Harbour Bank",
      name: "HKD Savings",
      type: "Savings account",
      currency: "HKD",
      balanceCents: 1_865_000,
    },
  ] satisfies PersonalAssetAccount[],
  liabilities: [
    {
      id: "guest-card",
      region: "United States",
      name: "Credit card balance",
      currency: "USD",
      balanceCents: 48_250,
    },
  ] satisfies PersonalLiability[],
  termDepositDetail: {
    accountId: "guest-savings",
    annualRate: 3.1,
    maturityDate: "Dec 18, 2026",
    estimatedInterestCents: 1_275,
    estimatedMaturityCents: 1_241_275,
  },
} as const;

export const assetMoney = (cents: number, currency: AssetCurrency = "USD") =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);

export const assetTotal = (accounts: readonly PersonalAssetAccount[], currency: AssetCurrency) =>
  accounts
    .filter((account) => account.currency === currency)
    .reduce((total, account) => total + account.balanceCents, 0);

export const assetTotals = (snapshot: {
  accounts: readonly PersonalAssetAccount[];
  liabilities: readonly PersonalLiability[];
  referenceUsdToHkd: number;
}) => {
  const usdGrossCents = assetTotal(snapshot.accounts, "USD");
  const hkdCashCents = assetTotal(snapshot.accounts, "HKD");
  const usdLiabilityCents = snapshot.liabilities.reduce(
    (total, liability) => total + liability.balanceCents,
    0,
  );
  const usdNetCents = usdGrossCents - usdLiabilityCents;
  const grossHkdEquivalentCents = Math.round(
    usdGrossCents * snapshot.referenceUsdToHkd + hkdCashCents,
  );
  return {
    usdGrossCents,
    hkdCashCents,
    usdLiabilityCents,
    usdNetCents,
    grossHkdEquivalentCents,
  };
};

// The course submission uses an illustrative snapshot for both account modes.
export const PERSONAL_ASSET_SNAPSHOT = GUEST_ASSET_SNAPSHOT;
export const ASSET_TOTALS = assetTotals(PERSONAL_ASSET_SNAPSHOT);
export const GUEST_ASSET_TOTALS = assetTotals(GUEST_ASSET_SNAPSHOT);
