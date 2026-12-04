import type { Currency } from "./currency";
import type { PlanTier } from "./plans";

/*
 * Data model. Kept date-free on purpose, as in the original RAYFOLIO
 * specification: transactions carry a status, goals carry a contribution
 * frequency, and ordering comes from insertion order (`seq`).
 */

export type SubWallet = { id: string; name: string; planned: number; balance: number };

export type Wallet = {
  id: string;
  name: string;
  icon: string;
  color: string;
  planned: number;
  balance: number;
  subwallets: SubWallet[];
};

export type TxType = "inflow" | "expense" | "fund" | "move" | "goal" | "exchange";
export type TxStatus = "Completed" | "Pending" | "Exception" | "Overspend";

export type Transaction = {
  id: string;
  seq: number;
  type: TxType;
  amount: number;
  label: string;
  walletId?: string;
  toWalletId?: string;
  category?: string;
  status: TxStatus;
};

export type Frequency = "Weekly" | "Bi-Weekly" | "Monthly" | "Milestone Pace";

export type Goal = { id: string; name: string; icon: string; target: number; saved: number; frequency: Frequency };

export type Account = {
  id: string;
  name: string;
  kind: "Personal" | "Business";
  currency: Currency;
  occupation: string;
  budget: number;
  main: number;
  wallets: Wallet[];
  goals: Goal[];
  transactions: Transaction[];
  seq: number;
  /** behaviour counters feeding the discipline score */
  stats: { reallocations: number; exceptions: number; overspends: number; planAdjusts: number };
};

export type User = { firstName: string; lastName: string; email: string };

export type Notice = { id: string; text: string; tone: "info" | "success" | "warn" };

export type State = {
  user: User | null;
  plan: PlanTier;
  accounts: Account[];
  activeId: string | null;
  notices: Notice[];
  hydrated: boolean;
};
