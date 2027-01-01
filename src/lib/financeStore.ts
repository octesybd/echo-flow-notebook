import type { FinanceSheet } from './financeFormula';

export const FINANCE_STORAGE_KEY = 'echoflow_finance_v1';

export type TransactionType = 'income' | 'expense' | 'transfer';
export type TransactionSource = 'manual' | 'excel' | 'pdf';

export type CardThemeKey = 'pearl' | 'obsidian' | 'emerald' | 'ocean' | 'sunset' | 'violet';

export interface FinanceAccount {
  id: string;
  name: string;
  type: 'bank' | 'cash' | 'mobile' | 'credit' | 'savings';
  openingBalance: number;
  color: string;
  last4?: string;
  holderName?: string;
  expiry?: string;
  tier?: string;
  cardTheme?: CardThemeKey;
  institution?: string;
  currencyCode?: string; // Optional per-wallet currency for multi-currency net worth
}

export interface FinanceTransaction {
  id: string;
  date: string; // YYYY-MM-DD
  description: string;
  amount: number; // Always positive
  type: TransactionType;
  category: string;
  accountId: string;
  toAccountId?: string; // Used for transfers between wallets/banks
  status: 'cleared' | 'pending';
  note?: string;
  source: TransactionSource;
  createdAt: number;
  receiptDataUrl?: string; // Compressed local image data URL for Receipt Photo Vault
  receiptName?: string;
}

export type BillStatus = 'paid' | 'overdue' | 'pending';

export interface FinanceBill {
  id: string;
  name: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  status: BillStatus;
  category: string;
  accountId?: string;
  recurring?: boolean;
}

export interface QuickContact {
  id: string;
  name: string;
  color: string;
  linkedAccountId?: string;
}

export interface FinanceGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  deadline: string; // YYYY-MM-DD
  color: string;
}

export interface RecurringRule {
  id: string;
  name: string;
  type: TransactionType;
  amount: number;
  category: string;
  accountId: string;
  toAccountId?: string;
  dayOfMonth: number; // 1-28
  active: boolean;
  lastAppliedMonth?: string; // YYYY-MM
}

export interface DebtEntry {
  id: string;
  person: string;
  direction: 'owed_to_me' | 'i_owe';
  totalAmount: number;
  paidAmount: number;
  dueDate: string; // YYYY-MM-DD
  note?: string;
}

export interface SubscriptionItem {
  id: string;
  name: string;
  amount: number;
  cycle: 'monthly' | 'quarterly' | 'yearly';
  nextRenewal: string; // YYYY-MM-DD
  category: string;
  accountId?: string;
  active: boolean;
}

export interface SplitParticipant {
  id: string;
  name: string;
  share: number;
  settled: boolean;
}

export interface SplitBillEntry {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  totalAmount: number;
  paidByMe: boolean;
  participants: SplitParticipant[];
}

export interface ZakatCharityLog {
  id: string;
  date: string; // YYYY-MM-DD
  kind: 'zakat' | 'sadaqah' | 'fitrah';
  amount: number;
  recipient: string;
  note?: string;
  syncedToRamadan?: boolean;
}

export interface FinanceStore {
  currencySymbol: string;
  currencyCode: string;
  accounts: FinanceAccount[];
  incomeCategories: string[];
  expenseCategories: string[];
  transactions: FinanceTransaction[];
  bills: FinanceBill[];
  quickContacts: QuickContact[];
  budgets: Record<string, number>; // category -> monthly limit
  goals: FinanceGoal[];
  sheets: FinanceSheet[];
  activeSheetId: string;
  monthlySalary?: number;
  salaryPayDay?: number; // 1-28
  autoSavePct?: number; // % of monthly salary earmarked for savings
  recurringRules?: RecurringRule[];
  debts?: DebtEntry[];
  subscriptions?: SubscriptionItem[];
  splitBills?: SplitBillEntry[];
  zakatLogs?: ZakatCharityLog[];
  currencyRates?: Record<string, number>; // 1 unit of wallet currency -> units in base currencyCode
  zakatNisabBasis?: 'gold' | 'silver';
  zakatGoldPricePerGram?: number;
  zakatSilverPricePerGram?: number;
}

export const CARD_THEME_OPTIONS: Array<{
  key: CardThemeKey;
  label: string;
  className: string;
  darkText: boolean;
}> = [
  {
    key: 'pearl',
    label: 'Mint Pearl',
    className: 'bg-gradient-to-br from-[#F2FAF6] via-[#DCEEE4] to-[#EDF2F0] text-[#0C1712]',
    darkText: true,
  },
  {
    key: 'obsidian',
    label: 'Obsidian Matte',
    className: 'bg-gradient-to-br from-[#232725] via-[#151817] to-[#0B0D0C] text-white',
    darkText: false,
  },
  {
    key: 'emerald',
    label: 'Emerald Pulse',
    className: 'bg-gradient-to-br from-[#12D46E] via-[#099E52] to-[#065E33] text-white',
    darkText: false,
  },
  {
    key: 'ocean',
    label: 'Cobalt Glass',
    className: 'bg-gradient-to-br from-[#3B82F6] via-[#1D4ED8] to-[#0F172A] text-white',
    darkText: false,
  },
  {
    key: 'sunset',
    label: 'Amber Rose',
    className: 'bg-gradient-to-br from-[#F59E0B] via-[#EA580C] to-[#7C2D12] text-white',
    darkText: false,
  },
  {
    key: 'violet',
    label: 'Midnight Iris',
    className: 'bg-gradient-to-br from-[#8B5CF6] via-[#5B21B6] to-[#1E1B4B] text-white',
    darkText: false,
  },
];

export const CURRENCY_PRESETS = [
  { code: 'BDT', symbol: '৳', label: 'Bangladeshi Taka' },
  { code: 'USD', symbol: '$', label: 'US Dollar' },
  { code: 'EUR', symbol: '€', label: 'Euro' },
  { code: 'GBP', symbol: '£', label: 'British Pound' },
  { code: 'INR', symbol: '₹', label: 'Indian Rupee' },
  { code: 'SAR', symbol: 'SAR ', label: 'Saudi Riyal' },
  { code: 'AED', symbol: 'AED ', label: 'UAE Dirham' },
  { code: 'MYR', symbol: 'RM ', label: 'Malaysian Ringgit' },
];

export const DEFAULT_INCOME_CATEGORIES = [
  'Salary',
  'Freelance',
  'Business',
  'Dividends',
  'Gift',
  'Refund',
  'Other Income',
];

export const DEFAULT_EXPENSE_CATEGORIES = [
  'Housing',
  'Groceries',
  'Dining',
  'Transport',
  'Utilities',
  'Health',
  'Education',
  'Subscriptions',
  'Sadaqah & Charity',
  'Shopping',
  'Debt Payment',
  'Family',
  'Other Expense',
];

export const CATEGORY_COLORS: Record<string, string> = {
  Housing: '#4F86E8',
  Groceries: '#10B981',
  Dining: '#F59E0B',
  Transport: '#38BDF8',
  Utilities: '#8B5CF6',
  Health: '#F43F5E',
  Education: '#6366F1',
  Subscriptions: '#EC4899',
  'Sadaqah & Charity': '#059669',
  Shopping: '#FB923C',
  'Debt Payment': '#EF4444',
  Family: '#14B8A6',
  'Other Expense': '#64748B',
  Salary: '#10B981',
  Freelance: '#38BDF8',
  Business: '#E5A235',
  Dividends: '#8B5CF6',
  Gift: '#EC4899',
  Refund: '#14B8A6',
  'Other Income': '#64748B',
};

export const DEFAULT_ACCOUNTS: FinanceAccount[] = [
  {
    id: 'acc-bank',
    name: 'Main Bank',
    institution: 'Primary Checking',
    type: 'bank',
    openingBalance: 0,
    color: '#0FD46C',
    last4: '3507',
    holderName: 'Card Holder',
    expiry: '02/30',
    tier: 'Premium',
    cardTheme: 'pearl',
  },
  {
    id: 'acc-cash',
    name: 'Cash Wallet',
    institution: 'Hand Cash',
    type: 'cash',
    openingBalance: 0,
    color: '#38BDF8',
    last4: '0001',
    holderName: 'Personal Wallet',
    expiry: '—',
    tier: 'Wallet',
    cardTheme: 'obsidian',
  },
  {
    id: 'acc-mobile',
    name: 'bKash / Nagad',
    institution: 'Mobile Wallet',
    type: 'mobile',
    openingBalance: 0,
    color: '#EC4899',
    last4: '8842',
    holderName: 'Mobile Account',
    expiry: '—',
    tier: 'Mobile',
    cardTheme: 'emerald',
  },
  {
    id: 'acc-savings',
    name: 'Savings Vault',
    institution: 'Reserve Fund',
    type: 'savings',
    openingBalance: 0,
    color: '#E5A235',
    last4: '9041',
    holderName: 'Vault Reserve',
    expiry: '08/31',
    tier: 'Savings',
    cardTheme: 'ocean',
  },
];

export const DEFAULT_BILLS: FinanceBill[] = [];

export const DEFAULT_QUICK_CONTACTS: QuickContact[] = [
  { id: 'qc-cash', name: 'Wallet', color: '#0FD46C', linkedAccountId: 'acc-cash' },
  { id: 'qc-mobile', name: 'bKash', color: '#EC4899', linkedAccountId: 'acc-mobile' },
  { id: 'qc-savings', name: 'Savings', color: '#E5A235', linkedAccountId: 'acc-savings' },
  { id: 'qc-family', name: 'Family', color: '#38BDF8' },
];

export function createMonthlyBudgetTemplateSheet(id = 'sheet-budget'): FinanceSheet {
  return {
    id,
    name: 'Monthly Budget',
    rowCount: 22,
    colCount: 8,
    colWidths: { 0: 190, 1: 120, 2: 120, 3: 120, 4: 110, 5: 140 },
    frozenHeader: true,
    cells: {
      A1: { raw: 'Category', bold: true, bgColor: 'rgba(16,185,129,0.16)' },
      B1: { raw: 'Planned', bold: true, align: 'right', bgColor: 'rgba(16,185,129,0.16)' },
      C1: { raw: 'Actual', bold: true, align: 'right', bgColor: 'rgba(16,185,129,0.16)' },
      D1: { raw: 'Difference', bold: true, align: 'right', bgColor: 'rgba(16,185,129,0.16)' },
      E1: { raw: 'Used %', bold: true, align: 'right', bgColor: 'rgba(16,185,129,0.16)' },
      F1: { raw: 'Status', bold: true, align: 'center', bgColor: 'rgba(16,185,129,0.16)' },

      A2: { raw: 'Housing & Rent' },
      B2: { raw: '18000', format: 'currency', align: 'right' },
      C2: { raw: '18000', format: 'currency', align: 'right' },
      D2: { raw: '=B2-C2', format: 'currency', align: 'right' },
      E2: { raw: '=IFERROR(C2/B2,0)', format: 'percent', align: 'right' },
      F2: { raw: '=IF(C2>B2,"Over Budget","On Track")', align: 'center' },

      A3: { raw: 'Groceries' },
      B3: { raw: '9000', format: 'currency', align: 'right' },
      C3: { raw: '7650', format: 'currency', align: 'right' },
      D3: { raw: '=B3-C3', format: 'currency', align: 'right' },
      E3: { raw: '=IFERROR(C3/B3,0)', format: 'percent', align: 'right' },
      F3: { raw: '=IF(C3>B3,"Over Budget","On Track")', align: 'center' },

      A4: { raw: 'Utilities & Internet' },
      B4: { raw: '4500', format: 'currency', align: 'right' },
      C4: { raw: '4120', format: 'currency', align: 'right' },
      D4: { raw: '=B4-C4', format: 'currency', align: 'right' },
      E4: { raw: '=IFERROR(C4/B4,0)', format: 'percent', align: 'right' },
      F4: { raw: '=IF(C4>B4,"Over Budget","On Track")', align: 'center' },

      A5: { raw: 'Transport' },
      B5: { raw: '3500', format: 'currency', align: 'right' },
      C5: { raw: '3900', format: 'currency', align: 'right' },
      D5: { raw: '=B5-C5', format: 'currency', align: 'right' },
      E5: { raw: '=IFERROR(C5/B5,0)', format: 'percent', align: 'right' },
      F5: { raw: '=IF(C5>B5,"Over Budget","On Track")', align: 'center' },

      A6: { raw: 'Sadaqah & Charity' },
      B6: { raw: '3000', format: 'currency', align: 'right' },
      C6: { raw: '3000', format: 'currency', align: 'right' },
      D6: { raw: '=B6-C6', format: 'currency', align: 'right' },
      E6: { raw: '=IFERROR(C6/B6,0)', format: 'percent', align: 'right' },
      F6: { raw: '=IF(C6>B6,"Over Budget","On Track")', align: 'center' },

      A7: { raw: 'Savings Transfer' },
      B7: { raw: '12000', format: 'currency', align: 'right' },
      C7: { raw: '12000', format: 'currency', align: 'right' },
      D7: { raw: '=B7-C7', format: 'currency', align: 'right' },
      E7: { raw: '=IFERROR(C7/B7,0)', format: 'percent', align: 'right' },
      F7: { raw: '=IF(C7>B7,"Over Budget","On Track")', align: 'center' },

      A8: { raw: 'Total', bold: true, bgColor: 'rgba(229,162,53,0.14)' },
      B8: { raw: '=SUM(B2:B7)', bold: true, format: 'currency', align: 'right', bgColor: 'rgba(229,162,53,0.14)' },
      C8: { raw: '=SUM(C2:C7)', bold: true, format: 'currency', align: 'right', bgColor: 'rgba(229,162,53,0.14)' },
      D8: { raw: '=SUM(D2:D7)', bold: true, format: 'currency', align: 'right', bgColor: 'rgba(229,162,53,0.14)' },
      E8: { raw: '=IFERROR(C8/B8,0)', bold: true, format: 'percent', align: 'right', bgColor: 'rgba(229,162,53,0.14)' },
      F8: { raw: '=IF(D8>=0,"Surplus","Deficit")', bold: true, align: 'center', bgColor: 'rgba(229,162,53,0.14)' },

      A10: { raw: 'Average Category Spend', bold: true },
      B10: { raw: '=AVERAGE(C2:C7)', format: 'currency', align: 'right' },
      A11: { raw: 'Highest Spend Category', bold: true },
      B11: { raw: '=MAX(C2:C7)', format: 'currency', align: 'right' },
      A12: { raw: 'Over-Budget Count', bold: true },
      B12: { raw: '=COUNTIF(F2:F7,"Over Budget")', format: 'number', align: 'right' },
    },
  };
}

export function createLoanAmortizationTemplateSheet(): FinanceSheet {
  return {
    id: `sheet-loan-${Date.now()}`,
    name: 'Loan PMT Model',
    rowCount: 16,
    colCount: 6,
    colWidths: { 0: 190, 1: 140, 2: 140, 3: 140 },
    frozenHeader: true,
    cells: {
      A1: { raw: 'Input Parameter', bold: true, bgColor: 'rgba(79,134,232,0.16)' },
      B1: { raw: 'Value', bold: true, align: 'right', bgColor: 'rgba(79,134,232,0.16)' },
      A2: { raw: 'Loan Principal' },
      B2: { raw: '500000', format: 'currency', align: 'right' },
      A3: { raw: 'Annual Interest Rate' },
      B3: { raw: '0.09', format: 'percent', align: 'right' },
      A4: { raw: 'Term (Months)' },
      B4: { raw: '60', format: 'number', align: 'right' },
      A6: { raw: 'Monthly Payment (PMT)', bold: true, bgColor: 'rgba(229,162,53,0.16)' },
      B6: { raw: '=-PMT(B3/12,B4,B2)', bold: true, format: 'currency', align: 'right', bgColor: 'rgba(229,162,53,0.16)' },
      A7: { raw: 'Total Repayment', bold: true },
      B7: { raw: '=B6*B4', format: 'currency', align: 'right' },
      A8: { raw: 'Total Interest Cost', bold: true },
      B8: { raw: '=B7-B2', format: 'currency', align: 'right' },
    },
  };
}

export function createInvestmentGrowthTemplateSheet(): FinanceSheet {
  return {
    id: `sheet-fv-${Date.now()}`,
    name: 'SIP & FV Model',
    rowCount: 16,
    colCount: 6,
    colWidths: { 0: 190, 1: 140, 2: 140, 3: 140 },
    frozenHeader: true,
    cells: {
      A1: { raw: 'Investment Parameter', bold: true, bgColor: 'rgba(139,92,246,0.16)' },
      B1: { raw: 'Value', bold: true, align: 'right', bgColor: 'rgba(139,92,246,0.16)' },
      A2: { raw: 'Starting Capital' },
      B2: { raw: '50000', format: 'currency', align: 'right' },
      A3: { raw: 'Monthly Contribution' },
      B3: { raw: '10000', format: 'currency', align: 'right' },
      A4: { raw: 'Expected Annual Return' },
      B4: { raw: '0.10', format: 'percent', align: 'right' },
      A5: { raw: 'Years' },
      B5: { raw: '10', format: 'number', align: 'right' },
      A7: { raw: 'Future Value (FV)', bold: true, bgColor: 'rgba(16,185,129,0.16)' },
      B7: { raw: '=-FV(B4/12,B5*12,B3,B2)', bold: true, format: 'currency', align: 'right', bgColor: 'rgba(16,185,129,0.16)' },
      A8: { raw: 'Total Contributed', bold: true },
      B8: { raw: '=B2+B3*B5*12', format: 'currency', align: 'right' },
      A9: { raw: 'Projected Profit', bold: true },
      B9: { raw: '=B7-B8', format: 'currency', align: 'right' },
    },
  };
}

export function createSalarySplitTemplateSheet(): FinanceSheet {
  return {
    id: `sheet-salary-${Date.now()}`,
    name: 'Salary & Tax Split',
    rowCount: 18,
    colCount: 6,
    colWidths: { 0: 210, 1: 120, 2: 140, 3: 150 },
    frozenHeader: true,
    cells: {
      A1: { raw: 'Salary Allocation Item', bold: true, bgColor: 'rgba(16,185,129,0.18)' },
      B1: { raw: 'Share %', bold: true, align: 'right', bgColor: 'rgba(16,185,129,0.18)' },
      C1: { raw: 'Monthly Amount', bold: true, align: 'right', bgColor: 'rgba(16,185,129,0.18)' },
      D1: { raw: 'Annual Projection', bold: true, align: 'right', bgColor: 'rgba(16,185,129,0.18)' },
      A2: { raw: 'Gross Monthly Salary', bold: true },
      B2: { raw: '1', format: 'percent', align: 'right' },
      C2: { raw: '65000', format: 'currency', align: 'right' },
      D2: { raw: '=C2*12', format: 'currency', align: 'right' },
      A3: { raw: 'Housing & Essential Bills' },
      B3: { raw: '0.40', format: 'percent', align: 'right' },
      C3: { raw: '=C2*B3', format: 'currency', align: 'right' },
      D3: { raw: '=C3*12', format: 'currency', align: 'right' },
      A4: { raw: 'Groceries & Family Care' },
      B4: { raw: '0.20', format: 'percent', align: 'right' },
      C4: { raw: '=C2*B4', format: 'currency', align: 'right' },
      D4: { raw: '=C4*12', format: 'currency', align: 'right' },
      A5: { raw: 'Sadaqah & Charity' },
      B5: { raw: '0.05', format: 'percent', align: 'right' },
      C5: { raw: '=C2*B5', format: 'currency', align: 'right' },
      D5: { raw: '=C5*12', format: 'currency', align: 'right' },
      A6: { raw: 'Clay Bank Savings Vault' },
      B6: { raw: '0.20', format: 'percent', align: 'right' },
      C6: { raw: '=C2*B6', format: 'currency', align: 'right' },
      D6: { raw: '=C6*12', format: 'currency', align: 'right' },
      A7: { raw: 'Personal & Buffer' },
      B7: { raw: '0.15', format: 'percent', align: 'right' },
      C7: { raw: '=C2*B7', format: 'currency', align: 'right' },
      D7: { raw: '=C7*12', format: 'currency', align: 'right' },
      A8: { raw: 'Check Total', bold: true, bgColor: 'rgba(229,162,53,0.16)' },
      B8: { raw: '=SUM(B3:B7)', bold: true, format: 'percent', align: 'right', bgColor: 'rgba(229,162,53,0.16)' },
      C8: { raw: '=SUM(C3:C7)', bold: true, format: 'currency', align: 'right', bgColor: 'rgba(229,162,53,0.16)' },
      D8: { raw: '=SUM(D3:D7)', bold: true, format: 'currency', align: 'right', bgColor: 'rgba(229,162,53,0.16)' },
    },
  };
}

export function createZakatSheetTemplateSheet(): FinanceSheet {
  return {
    id: `sheet-zakat-${Date.now()}`,
    name: 'Zakat Calculator',
    rowCount: 16,
    colCount: 5,
    colWidths: { 0: 230, 1: 150, 2: 180 },
    frozenHeader: true,
    cells: {
      A1: { raw: 'Zakatable Asset / Liability', bold: true, bgColor: 'rgba(16,185,129,0.18)' },
      B1: { raw: 'Amount', bold: true, align: 'right', bgColor: 'rgba(16,185,129,0.18)' },
      C1: { raw: 'Notes', bold: true, bgColor: 'rgba(16,185,129,0.18)' },
      A2: { raw: 'Cash & Bank Balances' },
      B2: { raw: '150000', format: 'currency', align: 'right' },
      C2: { raw: 'Checking + Hand Cash + Mobile' },
      A3: { raw: 'Gold & Silver Value' },
      B3: { raw: '80000', format: 'currency', align: 'right' },
      C3: { raw: 'Current market value' },
      A4: { raw: 'Investments / Trade Goods' },
      B4: { raw: '0', format: 'currency', align: 'right' },
      C4: { raw: 'Zakatable portion' },
      A5: { raw: 'Receivables (Expected Back)' },
      B5: { raw: '0', format: 'currency', align: 'right' },
      C5: { raw: 'Money owed to you' },
      A6: { raw: 'Short-Term Liabilities (Deduct)' },
      B6: { raw: '0', format: 'currency', align: 'right' },
      C6: { raw: 'Immediate debts due' },
      A8: { raw: 'Net Zakatable Wealth', bold: true, bgColor: 'rgba(59,130,246,0.15)' },
      B8: { raw: '=SUM(B2:B5)-B6', bold: true, format: 'currency', align: 'right', bgColor: 'rgba(59,130,246,0.15)' },
      A9: { raw: 'Zakat Due (2.5%)', bold: true, bgColor: 'rgba(229,162,53,0.18)' },
      B9: { raw: '=IF(B8>0, B8*0.025, 0)', bold: true, format: 'currency', align: 'right', bgColor: 'rgba(229,162,53,0.18)' },
    },
  };
}

export function createSampleTransactions(): FinanceTransaction[] {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  const fmt = (offsetMonths: number, day: number) => {
    const d = new Date(y, m + offsetMonths, day);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const baseTs = Date.now();
  return [
    { id: 'tx-s1', date: fmt(0, 1), description: 'Monthly Salary', amount: 65000, type: 'income', category: 'Salary', accountId: 'acc-bank', status: 'cleared', source: 'manual', createdAt: baseTs - 8000 },
    { id: 'tx-s2', date: fmt(0, 3), description: 'Apartment Rent', amount: 18000, type: 'expense', category: 'Housing', accountId: 'acc-bank', status: 'cleared', source: 'manual', createdAt: baseTs - 7000 },
    { id: 'tx-s3', date: fmt(0, 5), description: 'Freelance UI Project', amount: 22000, type: 'income', category: 'Freelance', accountId: 'acc-bank', status: 'cleared', source: 'manual', createdAt: baseTs - 6000 },
    { id: 'tx-s4', date: fmt(0, 7), description: 'Weekly Groceries & Produce', amount: 4850, type: 'expense', category: 'Groceries', accountId: 'acc-cash', status: 'cleared', source: 'manual', createdAt: baseTs - 5000 },
    { id: 'tx-s5', date: fmt(0, 9), description: 'Electricity & Fiber Internet', amount: 3820, type: 'expense', category: 'Utilities', accountId: 'acc-mobile', status: 'cleared', source: 'manual', createdAt: baseTs - 4000 },
    { id: 'tx-s6', date: fmt(0, 12), description: 'Raudatul Quran Sadaqah', amount: 3000, type: 'expense', category: 'Sadaqah & Charity', accountId: 'acc-mobile', status: 'cleared', source: 'manual', createdAt: baseTs - 3000 },
    { id: 'tx-s7', date: fmt(0, 14), description: 'Commute & Fuel', amount: 2400, type: 'expense', category: 'Transport', accountId: 'acc-cash', status: 'cleared', source: 'manual', createdAt: baseTs - 2000 },
    { id: 'tx-s8', date: fmt(0, 16), description: 'Books & Online Course', amount: 2900, type: 'expense', category: 'Education', accountId: 'acc-bank', status: 'cleared', source: 'manual', createdAt: baseTs - 1500 },
    { id: 'tx-s9', date: fmt(-1, 2), description: 'Monthly Salary', amount: 65000, type: 'income', category: 'Salary', accountId: 'acc-bank', status: 'cleared', source: 'manual', createdAt: baseTs - 12000 },
    { id: 'tx-s10', date: fmt(-1, 4), description: 'Apartment Rent', amount: 18000, type: 'expense', category: 'Housing', accountId: 'acc-bank', status: 'cleared', source: 'manual', createdAt: baseTs - 11000 },
    { id: 'tx-s11', date: fmt(-1, 10), description: 'Groceries & Dining', amount: 11200, type: 'expense', category: 'Groceries', accountId: 'acc-cash', status: 'cleared', source: 'manual', createdAt: baseTs - 10000 },
    { id: 'tx-s12', date: fmt(-2, 2), description: 'Monthly Salary', amount: 62000, type: 'income', category: 'Salary', accountId: 'acc-bank', status: 'cleared', source: 'manual', createdAt: baseTs - 15000 },
    { id: 'tx-s13', date: fmt(-2, 6), description: 'Rent & Utilities', amount: 22100, type: 'expense', category: 'Housing', accountId: 'acc-bank', status: 'cleared', source: 'manual', createdAt: baseTs - 14000 },
  ];
}

export const DEFAULT_FINANCE_STORE: FinanceStore = {
  currencySymbol: '৳',
  currencyCode: 'BDT',
  accounts: DEFAULT_ACCOUNTS,
  incomeCategories: DEFAULT_INCOME_CATEGORIES,
  expenseCategories: DEFAULT_EXPENSE_CATEGORIES,
  transactions: [],
  bills: DEFAULT_BILLS,
  quickContacts: DEFAULT_QUICK_CONTACTS,
  budgets: {
    Housing: 18000,
    Groceries: 9000,
    Utilities: 4500,
    Transport: 3500,
    'Sadaqah & Charity': 3000,
    Dining: 3000,
    Education: 3500,
  },
  goals: [
    {
      id: 'goal-emergency',
      name: 'Emergency Fund (6 Months)',
      targetAmount: 200000,
      currentAmount: 0,
      deadline: '2027-12-31',
      color: '#10B981',
    },
    {
      id: 'goal-ramadan',
      name: 'Ramadan Charity & Eid Fund',
      targetAmount: 25000,
      currentAmount: 0,
      deadline: '2027-02-08',
      color: '#E5A235',
    },
  ],
  sheets: [createMonthlyBudgetTemplateSheet()],
  activeSheetId: 'sheet-budget',
  recurringRules: [],
  debts: [],
  subscriptions: [],
  splitBills: [],
  zakatLogs: [],
  currencyRates: {
    BDT: 1,
    USD: 119.5,
    EUR: 129.8,
    GBP: 151.4,
    INR: 1.42,
    SAR: 31.85,
    AED: 32.54,
    MYR: 26.8,
  },
  zakatNisabBasis: 'silver',
  zakatGoldPricePerGram: 11500,
  zakatSilverPricePerGram: 185,
};

export function loadFinanceStore(): FinanceStore {
  try {
    const raw = window.localStorage.getItem(FINANCE_STORAGE_KEY);
    if (!raw) return DEFAULT_FINANCE_STORE;
    const parsed = JSON.parse(raw) as Partial<FinanceStore>;
    const sheets = Array.isArray(parsed.sheets) && parsed.sheets.length > 0
      ? parsed.sheets
      : [createMonthlyBudgetTemplateSheet()];
    return {
      ...DEFAULT_FINANCE_STORE,
      ...parsed,
      accounts: Array.isArray(parsed.accounts) && parsed.accounts.length > 0 ? parsed.accounts : DEFAULT_ACCOUNTS,
      incomeCategories: Array.isArray(parsed.incomeCategories) ? parsed.incomeCategories : DEFAULT_INCOME_CATEGORIES,
      expenseCategories: Array.isArray(parsed.expenseCategories) ? parsed.expenseCategories : DEFAULT_EXPENSE_CATEGORIES,
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      bills: Array.isArray(parsed.bills) ? parsed.bills : DEFAULT_BILLS,
      quickContacts:
        Array.isArray(parsed.quickContacts) && parsed.quickContacts.length > 0
          ? parsed.quickContacts
          : DEFAULT_QUICK_CONTACTS,
      budgets: parsed.budgets && typeof parsed.budgets === 'object' ? parsed.budgets : {},
      goals: Array.isArray(parsed.goals) ? parsed.goals : [],
      recurringRules: Array.isArray(parsed.recurringRules) ? parsed.recurringRules : [],
      debts: Array.isArray(parsed.debts) ? parsed.debts : [],
      subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : [],
      splitBills: Array.isArray(parsed.splitBills) ? parsed.splitBills : [],
      zakatLogs: Array.isArray(parsed.zakatLogs) ? parsed.zakatLogs : [],
      currencyRates:
        parsed.currencyRates && typeof parsed.currencyRates === 'object'
          ? { ...DEFAULT_FINANCE_STORE.currencyRates, ...parsed.currencyRates }
          : DEFAULT_FINANCE_STORE.currencyRates,
      sheets,
      activeSheetId: sheets.some((s) => s.id === parsed.activeSheetId) ? (parsed.activeSheetId as string) : sheets[0].id,
    };
  } catch {
    return DEFAULT_FINANCE_STORE;
  }
}

export function saveFinanceStore(store: FinanceStore): void {
  try {
    window.localStorage.setItem(FINANCE_STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

export function formatMoney(amount: number, symbol: string, compact = false): string {
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  if (compact) {
    if (abs >= 1_000_000) return `${sign}${symbol}${(abs / 1_000_000).toFixed(1)}M`;
    if (abs >= 1_000) return `${sign}${symbol}${(abs / 1_000).toFixed(1)}K`;
  }
  return `${sign}${symbol}${abs.toLocaleString(undefined, {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7); // YYYY-MM
}

export function computeFinanceAnalytics(store: FinanceStore, selectedMonth: string) {
  const monthTx = store.transactions.filter((t) => getMonthKey(t.date) === selectedMonth);
  const totalIncome = monthTx
    .filter((t) => t.type === 'income')
    .reduce((acc, t) => acc + t.amount, 0);
  const totalExpense = monthTx
    .filter((t) => t.type === 'expense')
    .reduce((acc, t) => acc + t.amount, 0);
  const netCashflow = totalIncome - totalExpense;
  const savingsRate = totalIncome > 0 ? Math.round((netCashflow / totalIncome) * 100) : 0;

  // All-time net balance across accounts
  const accountBalances: Record<string, number> = {};
  for (const acc of store.accounts) {
    accountBalances[acc.id] = acc.openingBalance;
  }
  for (const t of store.transactions) {
    if (!(t.accountId in accountBalances)) accountBalances[t.accountId] = 0;
    if (t.type === 'income') accountBalances[t.accountId] += t.amount;
    else if (t.type === 'expense') accountBalances[t.accountId] -= t.amount;
    else if (t.type === 'transfer') {
      accountBalances[t.accountId] -= t.amount;
      if (t.toAccountId) {
        if (!(t.toAccountId in accountBalances)) accountBalances[t.toAccountId] = 0;
        accountBalances[t.toAccountId] += t.amount;
      }
    }
  }
  const netWorth = Object.values(accountBalances).reduce((a, b) => a + b, 0);

  // Category spending breakdown for selected month
  const categorySpend: Record<string, number> = {};
  for (const t of monthTx) {
    if (t.type === 'expense') {
      categorySpend[t.category] = (categorySpend[t.category] ?? 0) + t.amount;
    }
  }
  const sortedCategories = Object.entries(categorySpend)
    .map(([name, amount]) => ({
      name,
      amount,
      share: totalExpense > 0 ? (amount / totalExpense) * 100 : 0,
      color: CATEGORY_COLORS[name] ?? '#64748B',
      budget: store.budgets[name] ?? 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  // 6-month trend ending at selectedMonth
  const [yStr, mStr] = selectedMonth.split('-');
  const baseDate = new Date(Number(yStr) || new Date().getFullYear(), (Number(mStr) || 1) - 1, 1);
  const monthlySeries: Array<{ key: string; label: string; income: number; expense: number; net: number }> = [];
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(baseDate.getFullYear(), baseDate.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString(undefined, { month: 'short' });
    const txs = store.transactions.filter((t) => getMonthKey(t.date) === key);
    const inc = txs.filter((t) => t.type === 'income').reduce((a, b) => a + b.amount, 0);
    const exp = txs.filter((t) => t.type === 'expense').reduce((a, b) => a + b.amount, 0);
    monthlySeries.push({ key, label, income: inc, expense: exp, net: inc - exp });
  }

  const totalBudget = Object.values(store.budgets).reduce((a, b) => a + Math.max(0, b), 0);
  const budgetUsedPct = totalBudget > 0 ? Math.round((totalExpense / totalBudget) * 100) : 0;

  return {
    monthTx,
    totalIncome,
    totalExpense,
    netCashflow,
    savingsRate,
    netWorth,
    accountBalances,
    sortedCategories,
    monthlySeries,
    totalBudget,
    budgetUsedPct,
  };
}
