import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDownLeft,
  ArrowUpDown,
  ArrowUpRight,
  Banknote,
  Calculator,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coins,
  CreditCard,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  Landmark,
  LayoutGrid,
  Moon,
  MoreVertical,
  Pencil,
  PieChart,
  Plus,
  Receipt,
  Search,
  Send,
  Smartphone,
  Sparkles,
  Table2,
  Target,
  Trash2,
  TrendingUp,
  Upload,
  Wallet,
  Wifi,
  X,
} from 'lucide-react';
import { calcFV, calcPMT, type FinanceSheet } from '../lib/financeFormula';
import {
  CARD_THEME_OPTIONS,
  CATEGORY_COLORS,
  CURRENCY_PRESETS,
  computeFinanceAnalytics,
  createSampleTransactions,
  formatMoney,
  type BillStatus,
  type CardThemeKey,
  type FinanceAccount,
  type FinanceBill,
  type FinanceStore,
  type FinanceTransaction,
  type TransactionType,
} from '../lib/financeStore';
import {
  exportFinanceReportPdf,
  exportFinanceWorkbookXlsx,
} from '../lib/financeImportExport';
import { FinanceImportModal } from './FinanceImportModal';
import { FinanceSpreadsheet } from './FinanceSpreadsheet';
import { FinanceCalendarView } from './FinanceCalendarView';
import { ContinuousClayBankAnimation, FinanceSavingsView } from './FinanceClayBank';
import { FinanceWealthTools, type WealthToolId } from './FinanceWealthTools';
import {
  AnimatedCounter,
  AnimatedRingGauge,
  DraggableAmountSlider,
  ExpensesCapsuleChart,
  InteractiveSplineChart,
  InteractiveTiltCard,
  SavingsCandlestickChart,
} from './FinanceMotionPrimitives';

interface FinancePlannerViewProps {
  store: FinanceStore;
  onUpdateStore: (next: FinanceStore) => void;
  onNotify: (msg: string) => void;
}

type FinanceTab =
  | 'overview'
  | 'savings'
  | 'wealth'
  | 'calendar'
  | 'wallets'
  | 'transactions'
  | 'spreadsheet'
  | 'budgets'
  | 'analysis';

function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}

function getCardTheme(acc?: Pick<FinanceAccount, 'cardTheme' | 'type'>) {
  if (acc?.cardTheme) {
    const found = CARD_THEME_OPTIONS.find((t) => t.key === acc.cardTheme);
    if (found) return found;
  }
  const byType: Record<FinanceAccount['type'], CardThemeKey> = {
    bank: 'ocean',
    cash: 'obsidian',
    mobile: 'emerald',
    credit: 'violet',
    savings: 'sunset',
  };
  const fallbackKey = acc ? byType[acc.type] : 'ocean';
  return CARD_THEME_OPTIONS.find((t) => t.key === fallbackKey) ?? CARD_THEME_OPTIONS[1];
}

function getAccountTypeIcon(type: FinanceAccount['type']) {
  if (type === 'bank') return Landmark;
  if (type === 'mobile') return Smartphone;
  if (type === 'credit') return CreditCard;
  if (type === 'savings') return Target;
  return Wallet;
}

const BILL_STATUS_STYLE: Record<BillStatus, { label: string; dot: string; cls: string }> = {
  paid: {
    label: 'Paid',
    dot: 'bg-[#0AD167]',
    cls: 'bg-[#D7FBE6] text-[#056934] dark:bg-[#134E2E]/90 dark:text-[#6FF7A9]',
  },
  overdue: {
    label: 'Overdue',
    dot: 'bg-[#FF6B5B]',
    cls: 'bg-[#FFE4DF] text-[#9E2417] dark:bg-[#4F1D19]/90 dark:text-[#FFACA2]',
  },
  pending: {
    label: 'Pending',
    dot: 'bg-[#F59E0B]',
    cls: 'bg-[#FEF3C7] text-[#92400E] dark:bg-[#4B3812]/90 dark:text-[#FCD34D]',
  },
};

export function FinancePlannerView({
  store,
  onUpdateStore,
  onNotify,
}: FinancePlannerViewProps) {
  const [activeTab, setActiveTab] = useState<FinanceTab>('overview');
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [globalSearch, setGlobalSearch] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [wealthInitialTool, setWealthInitialTool] = useState<WealthToolId>('zakat');
  const [chartRange, setChartRange] = useState<'6m' | '3m'>('6m');
  const [activeCardIdx, setActiveCardIdx] = useState(0);

  // Quick Transfer inline widget state
  const [quickAmount, setQuickAmount] = useState('2760');
  const [selectedContactId, setSelectedContactId] = useState(store.quickContacts[0]?.id ?? '');
  const [showAddContact, setShowAddContact] = useState(false);
  const [contactName, setContactName] = useState('');
  const [contactAccId, setContactAccId] = useState('');

  // Bills filter & sort
  const [billStatusFilter, setBillStatusFilter] = useState<'all' | BillStatus>('all');
  const [billSortDesc, setBillSortDesc] = useState(false);
  const [billMenuId, setBillMenuId] = useState<string | null>(null);

  // Modals: Account/Card Editor, Money Action (Deposit/Transfer/Withdraw), Bill Editor
  const [accountModal, setAccountModal] = useState<{
    open: boolean;
    editingId: string | null;
  }>({ open: false, editingId: null });
  const [accForm, setAccForm] = useState<{
    name: string;
    institution: string;
    type: FinanceAccount['type'];
    openingBalance: string;
    last4: string;
    holderName: string;
    expiry: string;
    tier: string;
    cardTheme: CardThemeKey;
    color: string;
    currencyCode: string;
  }>({
    name: '',
    institution: '',
    type: 'bank',
    openingBalance: '0',
    last4: '4821',
    holderName: 'Card Holder',
    expiry: '02/30',
    tier: 'Premium',
    cardTheme: 'pearl',
    color: '#0AD167',
    currencyCode: store.currencyCode,
  });

  const [moneyModal, setMoneyModal] = useState<{
    open: boolean;
    mode: 'deposit' | 'withdraw' | 'transfer';
  }>({ open: false, mode: 'deposit' });
  const [moneyAmount, setMoneyAmount] = useState('');
  const [moneyDesc, setMoneyDesc] = useState('');
  const [moneyFromAcc, setMoneyFromAcc] = useState(store.accounts[0]?.id ?? 'acc-bank');
  const [moneyToAcc, setMoneyToAcc] = useState(store.accounts[1]?.id ?? store.accounts[0]?.id ?? 'acc-cash');
  const [moneyCategory, setMoneyCategory] = useState('Salary');

  const [billModal, setBillModal] = useState<{ open: boolean; editingId: string | null }>({
    open: false,
    editingId: null,
  });
  const [billForm, setBillForm] = useState<{
    name: string;
    amount: string;
    dueDate: string;
    status: BillStatus;
    category: string;
  }>({
    name: '',
    amount: '',
    dueDate: new Date().toISOString().slice(0, 10),
    status: 'pending',
    category: 'Subscriptions',
  });

  // Transaction composer state
  const [txDate, setTxDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [txDesc, setTxDesc] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txType, setTxType] = useState<TransactionType>('expense');
  const [txCategory, setTxCategory] = useState(store.expenseCategories[0] ?? 'Groceries');
  const [txAccount, setTxAccount] = useState(store.accounts[0]?.id ?? 'acc-bank');
  const [txToAccount, setTxToAccount] = useState(store.accounts[1]?.id ?? store.accounts[0]?.id ?? 'acc-cash');
  const [txFilterType, setTxFilterType] = useState<'all' | TransactionType>('all');
  const [txFilterSource, setTxFilterSource] = useState<'all' | 'manual' | 'excel' | 'pdf'>('all');

  // New goal, budget scale & custom category inputs
  const [newGoalName, setNewGoalName] = useState('');
  const [newGoalTarget, setNewGoalTarget] = useState(50000);
  const [newGoalDeadline, setNewGoalDeadline] = useState('2027-12-31');
  const [newCatName, setNewCatName] = useState('');
  const [budgetScaleMax, setBudgetScaleMax] = useState(50000);
  const [expandedGoalTargetId, setExpandedGoalTargetId] = useState<string | null>(null);
  const [salaryDrawerOpen, setSalaryDrawerOpen] = useState(false);

  // Financial calculators
  const [loanPrincipal, setLoanPrincipal] = useState(500000);
  const [loanRatePct, setLoanRatePct] = useState(9);
  const [loanMonths, setLoanMonths] = useState(60);
  const [sipInitial, setSipInitial] = useState(50000);
  const [sipMonthly, setSipMonthly] = useState(10000);
  const [sipReturnPct, setSipReturnPct] = useState(10);
  const [sipYears, setSipYears] = useState(10);
  const [efMonthlyExpense, setEfMonthlyExpense] = useState(35000);
  const [efMonthsTarget, setEfMonthsTarget] = useState(6);

  const analytics = useMemo(
    () => computeFinanceAnalytics(store, selectedMonth),
    [store, selectedMonth]
  );

  const sym = store.currencySymbol;
  const visibleSeries = useMemo(
    () => (chartRange === '3m' ? analytics.monthlySeries.slice(-3) : analytics.monthlySeries),
    [analytics.monthlySeries, chartRange]
  );

  const prevMonthIncome = analytics.monthlySeries[analytics.monthlySeries.length - 2]?.income ?? 0;
  const incomeDeltaPct =
    prevMonthIncome > 0
      ? ((analytics.totalIncome - prevMonthIncome) / prevMonthIncome) * 100
      : analytics.totalIncome > 0
        ? 100
        : 0;

  const incomeRingPct =
    analytics.totalIncome > 0
      ? Math.min(100, Math.round((analytics.totalIncome / Math.max(analytics.totalIncome, analytics.totalExpense + analytics.totalIncome * 0.25)) * 100))
      : 0;
  const expenseRingPct =
    analytics.totalIncome > 0
      ? Math.min(100, Math.round((analytics.totalExpense / analytics.totalIncome) * 100))
      : analytics.budgetUsedPct;

  const filteredTx = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return [...store.transactions]
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
      .filter((t) => {
        if (txFilterType !== 'all' && t.type !== txFilterType) return false;
        if (txFilterSource !== 'all' && t.source !== txFilterSource) return false;
        if (q && !`${t.description} ${t.category} ${t.note ?? ''}`.toLowerCase().includes(q)) return false;
        return true;
      });
  }, [store.transactions, globalSearch, txFilterType, txFilterSource]);

  const visibleBills = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    const list = (store.bills ?? []).filter((b) => {
      if (billStatusFilter !== 'all' && b.status !== billStatusFilter) return false;
      if (q && !`${b.name} ${b.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return [...list].sort((a, b) => (billSortDesc ? b.amount - a.amount : a.dueDate.localeCompare(b.dueDate)));
  }, [store.bills, billStatusFilter, billSortDesc, globalSearch]);

  const openAddAccountModal = () => {
    setAccountModal({ open: true, editingId: null });
    setAccForm({
      name: '',
      institution: '',
      type: 'bank',
      openingBalance: '0',
      last4: String(Math.floor(1000 + Math.random() * 8999)),
      holderName: 'Card Holder',
      expiry: '06/30',
      tier: 'Premium',
      cardTheme: CARD_THEME_OPTIONS[store.accounts.length % CARD_THEME_OPTIONS.length].key,
      color: '#0AD167',
      currencyCode: store.currencyCode,
    });
  };

  const openEditAccountModal = (acc: FinanceAccount) => {
    setAccountModal({ open: true, editingId: acc.id });
    setAccForm({
      name: acc.name,
      institution: acc.institution ?? '',
      type: acc.type,
      openingBalance: String(acc.openingBalance),
      last4: acc.last4 ?? '0000',
      holderName: acc.holderName ?? '',
      expiry: acc.expiry ?? '—',
      tier: acc.tier ?? 'Wallet',
      cardTheme: acc.cardTheme ?? 'pearl',
      color: acc.color,
      currencyCode: acc.currencyCode ?? store.currencyCode,
    });
  };

  const handleSaveAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accForm.name.trim()) {
      onNotify('Enter an account or wallet name.');
      return;
    }
    const bal = Number(accForm.openingBalance);
    const openingBalance = Number.isFinite(bal) ? bal : 0;
    if (accountModal.editingId) {
      onUpdateStore({
        ...store,
        accounts: store.accounts.map((a) =>
          a.id === accountModal.editingId
            ? {
                ...a,
                name: accForm.name.trim(),
                institution: accForm.institution.trim() || undefined,
                type: accForm.type,
                openingBalance,
                last4: accForm.last4.trim().slice(-4),
                holderName: accForm.holderName.trim(),
                expiry: accForm.expiry.trim(),
                tier: accForm.tier.trim(),
                cardTheme: accForm.cardTheme,
                color: accForm.color,
                currencyCode: accForm.currencyCode,
              }
            : a
        ),
      });
      onNotify(`Updated "${accForm.name.trim()}".`);
    } else {
      const created: FinanceAccount = {
        id: `acc-${Date.now()}`,
        name: accForm.name.trim(),
        institution: accForm.institution.trim() || undefined,
        type: accForm.type,
        openingBalance,
        last4: accForm.last4.trim().slice(-4) || '0000',
        holderName: accForm.holderName.trim() || 'Account Holder',
        expiry: accForm.expiry.trim() || '—',
        tier: accForm.tier.trim() || accForm.type.toUpperCase(),
        cardTheme: accForm.cardTheme,
        color: accForm.color,
        currencyCode: accForm.currencyCode,
      };
      onUpdateStore({ ...store, accounts: [...store.accounts, created] });
      onNotify(`Added "${created.name}" (${formatMoney(openingBalance, sym)}).`);
    }
    setAccountModal({ open: false, editingId: null });
  };

  const handleSubmitMoneyModal = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(moneyAmount);
    if (!Number.isFinite(num) || num <= 0) {
      onNotify('Enter a positive amount.');
      return;
    }
    const mode = moneyModal.mode;
    const today = new Date().toISOString().slice(0, 10);
    if (mode === 'transfer' && moneyFromAcc === moneyToAcc) {
      onNotify('Select two different wallets/accounts to transfer between.');
      return;
    }
    const tx: FinanceTransaction = {
      id: `tx-${Date.now()}`,
      date: today,
      description:
        moneyDesc.trim() ||
        (mode === 'deposit'
          ? 'Wallet Deposit'
          : mode === 'withdraw'
            ? 'Withdrawal / Expense'
            : `Transfer to ${store.accounts.find((a) => a.id === moneyToAcc)?.name ?? 'Wallet'}`),
      amount: Math.round(num * 100) / 100,
      type: mode === 'deposit' ? 'income' : mode === 'withdraw' ? 'expense' : 'transfer',
      category: mode === 'transfer' ? 'Transfer' : moneyCategory,
      accountId: moneyFromAcc,
      toAccountId: mode === 'transfer' ? moneyToAcc : undefined,
      status: 'cleared',
      source: 'manual',
      createdAt: Date.now(),
    };
    onUpdateStore({ ...store, transactions: [tx, ...store.transactions] });
    setMoneyModal({ open: false, mode: 'deposit' });
    setMoneyAmount('');
    setMoneyDesc('');
    onNotify(
      mode === 'deposit'
        ? `Deposited ${formatMoney(tx.amount, sym)}.`
        : mode === 'withdraw'
          ? `Recorded expense ${formatMoney(tx.amount, sym)}.`
          : `Transferred ${formatMoney(tx.amount, sym)}.`
    );
  };

  const handleQuickTransfer = () => {
    const amt = Number(quickAmount.replace(/[,$€£৳₹\s]/g, ''));
    if (!Number.isFinite(amt) || amt <= 0) {
      onNotify('Enter a valid quick transfer amount.');
      return;
    }
    const contact = store.quickContacts.find((c) => c.id === selectedContactId);
    const fromAcc = store.accounts[0]?.id ?? 'acc-bank';
    const isInternal = Boolean(contact?.linkedAccountId && contact.linkedAccountId !== fromAcc);
    const tx: FinanceTransaction = {
      id: `tx-qt-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      description: `Quick Transfer → ${contact?.name ?? 'Recipient'}`,
      amount: Math.round(amt * 100) / 100,
      type: isInternal ? 'transfer' : 'expense',
      category: isInternal ? 'Transfer' : 'Family',
      accountId: fromAcc,
      toAccountId: isInternal ? contact?.linkedAccountId : undefined,
      status: 'cleared',
      source: 'manual',
      createdAt: Date.now(),
    };
    onUpdateStore({ ...store, transactions: [tx, ...store.transactions] });
    onNotify(`Sent ${formatMoney(amt, sym)} to ${contact?.name ?? 'Recipient'}.`);
  };

  const handleSaveBill = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(billForm.amount);
    if (!billForm.name.trim() || !Number.isFinite(amt) || amt <= 0) {
      onNotify('Enter a bill name and positive amount.');
      return;
    }
    if (billModal.editingId) {
      onUpdateStore({
        ...store,
        bills: store.bills.map((b) =>
          b.id === billModal.editingId
            ? { ...b, name: billForm.name.trim(), amount: amt, dueDate: billForm.dueDate, status: billForm.status, category: billForm.category }
            : b
        ),
      });
      onNotify(`Updated bill "${billForm.name.trim()}".`);
    } else {
      const created: FinanceBill = {
        id: `bill-${Date.now()}`,
        name: billForm.name.trim(),
        amount: amt,
        dueDate: billForm.dueDate,
        status: billForm.status,
        category: billForm.category,
        recurring: true,
      };
      onUpdateStore({ ...store, bills: [created, ...store.bills] });
      onNotify(`Added monthly bill "${created.name}".`);
    }
    setBillModal({ open: false, editingId: null });
  };

  const cycleBillStatus = (bill: FinanceBill) => {
    const order: BillStatus[] = ['paid', 'pending', 'overdue'];
    const next = order[(order.indexOf(bill.status) + 1) % order.length];
    onUpdateStore({
      ...store,
      bills: store.bills.map((b) => (b.id === bill.id ? { ...b, status: next } : b)),
    });
  };

  const handleAddTransaction = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(txAmount);
    if (!txDesc.trim() || !Number.isFinite(num) || num <= 0) {
      onNotify('Enter a description and positive amount.');
      return;
    }
    const created: FinanceTransaction = {
      id: `tx-${Date.now()}`,
      date: txDate,
      description: txDesc.trim(),
      amount: Math.round(num * 100) / 100,
      type: txType,
      category: txType === 'transfer' ? 'Transfer' : txCategory,
      accountId: txAccount,
      toAccountId: txType === 'transfer' ? txToAccount : undefined,
      status: 'cleared',
      source: 'manual',
      createdAt: Date.now(),
    };
    onUpdateStore({ ...store, transactions: [created, ...store.transactions] });
    setTxDesc('');
    setTxAmount('');
    onNotify(`Logged ${txType}: ${formatMoney(created.amount, sym)}`);
  };

  const handleCommitImport = (payload: {
    transactions: FinanceTransaction[];
    sheets: FinanceSheet[];
    mode: 'ledger' | 'sheet' | 'both';
    sourceLabel: string;
  }) => {
    const nextSheets =
      payload.sheets.length > 0 ? [...store.sheets, ...payload.sheets] : store.sheets;
    const nextActiveId =
      payload.sheets.length > 0 ? payload.sheets[0].id : store.activeSheetId;
    onUpdateStore({
      ...store,
      transactions: [...payload.transactions, ...store.transactions],
      sheets: nextSheets,
      activeSheetId: nextActiveId,
    });
    if (payload.mode === 'sheet' && payload.sheets.length > 0) {
      setActiveTab('spreadsheet');
    }
    onNotify(
      `Imported from ${payload.sourceLabel}: ${payload.transactions.length} tx · ${payload.sheets.length} sheet(s).`
    );
  };

  // Financial calculator results
  const monthlyEmi = Math.abs(calcPMT(loanRatePct / 100 / 12, Math.max(1, loanMonths), loanPrincipal));
  const totalLoanPayable = monthlyEmi * Math.max(1, loanMonths);
  const totalLoanInterest = Math.max(0, totalLoanPayable - loanPrincipal);
  const sipFutureVal = Math.abs(calcFV(sipReturnPct / 100 / 12, Math.max(1, sipYears) * 12, -sipMonthly, -sipInitial));
  const sipInvested = sipInitial + sipMonthly * Math.max(1, sipYears) * 12;
  const sipProfit = Math.max(0, sipFutureVal - sipInvested);
  const efTargetTotal = efMonthlyExpense * efMonthsTarget;

  const primaryCard = store.accounts[activeCardIdx % Math.max(1, store.accounts.length)];
  const secondaryCard = store.accounts[(activeCardIdx + 1) % Math.max(1, store.accounts.length)];

  const railItems: Array<{ id: FinanceTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'savings', label: 'Clay Bank', icon: Coins },
    { id: 'wealth', label: 'Wealth Hub', icon: Moon },
    { id: 'calendar', label: 'Calendar', icon: Calendar },
    { id: 'wallets', label: 'Wallets & Cards', icon: CreditCard },
    { id: 'transactions', label: 'Bills & Ledger', icon: Receipt },
    { id: 'spreadsheet', label: 'Excel Studio', icon: Table2 },
    { id: 'budgets', label: 'Budgets & Goals', icon: Target },
    { id: 'analysis', label: 'Analysis & Calc', icon: Calculator },
  ];

  const activeTitle = railItems.find((r) => r.id === activeTab)?.label ?? 'Overview';

  return (
    <div className="space-y-5 pb-16 text-slate-900 dark:text-white">
      {/* ─── Clean EchoFlow-Native Page Header (No Inner Sidebar / No Nested App Box) ─── */}
      <header className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2.5">
              <h1
                className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2.5"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                <Wallet className="h-6 w-6 text-[var(--echo-accent)]" />
                <span>Finance Planner</span>
              </h1>
              <div className="hidden sm:inline-flex items-center gap-0.5 rounded-full border border-black/10 dark:border-white/12 bg-white/70 dark:bg-white/[0.06] backdrop-blur-md px-1.5 py-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => setSelectedMonth((m) => shiftMonthKey(m, -1))}
                  className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="px-1.5 tabular-nums">{formatMonthLabel(selectedMonth)}</span>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => setSelectedMonth((m) => shiftMonthKey(m, 1))}
                  className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <p className="text-xs text-[#6B7280] dark:text-[#9BA3B0]">
              {activeTitle} · Saved locally on this device · Excel &amp; PDF ready
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search Pill */}
            <div className="relative hidden md:block">
              <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Search bills, ledger..."
                className="w-44 lg:w-52 rounded-xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-white/[0.06] backdrop-blur-md pl-8 pr-3 py-1.5 text-xs focus:outline-none focus:border-[var(--echo-accent)]"
              />
            </div>

            <select
              aria-label="Currency"
              value={store.currencyCode}
              onChange={(e) => {
                const preset = CURRENCY_PRESETS.find((c) => c.code === e.target.value);
                if (!preset) return;
                onUpdateStore({ ...store, currencyCode: preset.code, currencySymbol: preset.symbol });
              }}
              className="rounded-xl border border-black/10 dark:border-white/10 bg-white/75 dark:bg-white/[0.07] backdrop-blur-md px-3 py-1.5 text-xs font-semibold cursor-pointer"
            >
              {CURRENCY_PRESETS.map((c) => (
                <option key={c.code} value={c.code} className="bg-white dark:bg-[#151A24] text-slate-900 dark:text-white">
                  {c.symbol.trim()} {c.code}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setShowImport(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--echo-accent)] hover:brightness-110 px-3.5 py-1.5 text-xs font-bold text-[var(--echo-accent-fg)] cursor-pointer transition-all hover:scale-[1.03] active:scale-95 shadow-sm whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import Excel / PDF</span>
            </button>

            <button
              type="button"
              onClick={() => {
                exportFinanceWorkbookXlsx(store, selectedMonth);
                onNotify(`Exported EchoFlow-Finance-${selectedMonth}.xlsx`);
              }}
              title="Export .XLSX workbook with formulas"
              className="inline-flex items-center gap-1 rounded-xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-white/[0.06] backdrop-blur-md hover:border-emerald-400/50 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5 text-emerald-500" />
              <span className="hidden sm:inline">.XLSX</span>
            </button>

            <button
              type="button"
              onClick={() => {
                exportFinanceReportPdf(store, selectedMonth);
                onNotify(`Exported EchoFlow-Finance-Report-${selectedMonth}.pdf`);
              }}
              title="Export PDF report"
              className="inline-flex items-center gap-1 rounded-xl border border-black/10 dark:border-white/10 bg-white/70 dark:bg-white/[0.06] backdrop-blur-md hover:border-rose-400/50 px-3 py-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              <FileText className="h-3.5 w-3.5 text-rose-400" />
              <span className="hidden sm:inline">PDF</span>
            </button>
          </div>
        </div>

        {/* Single Unified EchoFlow Frosted Navigation Tabs with Animated Icons */}
        <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-black/8 dark:border-white/10 bg-white/60 dark:bg-[#131823]/65 backdrop-blur-md p-1.5 w-fit max-w-full overflow-x-auto">
          {railItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <motion.button
                key={item.id}
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => setActiveTab(item.id)}
                className={`relative group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'text-[var(--echo-accent-fg)]'
                    : 'text-[#525866] dark:text-[#9BA3B0] hover:text-[#14161A] dark:hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="fin-unified-tab"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-[var(--echo-accent)] shadow-xs"
                  />
                )}
                <Icon className={`relative z-10 h-3.5 w-3.5 transition-transform duration-200 group-hover:scale-115 group-hover:-rotate-6`} />
                <span className="relative z-10">{item.label}</span>
              </motion.button>
            );
          })}
        </div>
      </header>

      {/* ─── Studio Content (Floating Directly on EchoFlow's Starry Canvas) ─── */}
      <div className="space-y-5 min-w-0">

        {/* ─── TAB CONTENT ─── */}
        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <motion.div
              key="ov-bento"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-4"
            >
              {/* Subtle prompt if ledger is completely empty */}
              {store.transactions.length === 0 && (
                <div className="rounded-2xl border border-[#0AD167]/30 bg-[#0AD167]/[0.07] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-slate-700 dark:text-emerald-100/90 flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-[#0AD167] shrink-0" />
                    <span>
                      Add your bank/wallet balances with <strong>+</strong> on Total Balance, click <strong>Deposit</strong>, or load a sample ledger to test all live animations.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateStore({
                        ...store,
                        transactions: createSampleTransactions(),
                        bills:
                          store.bills.length > 0
                            ? store.bills
                            : [
                                { id: 'b1', name: 'Fiber Internet', amount: 1800, dueDate: '2026-12-14', status: 'paid', category: 'Utilities' },
                                { id: 'b2', name: 'Apartment Rent', amount: 18000, dueDate: '2026-12-16', status: 'overdue', category: 'Housing' },
                                { id: 'b3', name: 'Cloud & Domain', amount: 1200, dueDate: '2026-12-26', status: 'paid', category: 'Subscriptions' },
                                { id: 'b4', name: 'Electricity Bill', amount: 2650, dueDate: '2026-12-30', status: 'pending', category: 'Utilities' },
                              ],
                      });
                      onNotify('Loaded sample 3-month ledger & monthly bills.');
                    }}
                    className="rounded-full bg-[#0AD167] hover:bg-[#10E272] px-3.5 py-1 text-[11px] font-bold text-[#051F11] cursor-pointer whitespace-nowrap"
                  >
                    Load Sample Data
                  </button>
                </div>
              )}

              {/* ── Premium Monthly Salary & Cost Allocation Runway ── */}
              {(() => {
                const salary = store.monthlySalary ?? 0;
                const autoSavePct = store.autoSavePct ?? 20;
                const salaryBase = salary > 0 ? salary : analytics.totalIncome;
                const fixedBillsTotal = store.bills
                  .filter((b) => b.status !== 'paid')
                  .reduce((s, b) => s + b.amount, 0);
                const saveEarmark = Math.round((salaryBase * autoSavePct) / 100);
                const committed = analytics.totalExpense + fixedBillsTotal + saveEarmark;
                const salaryRemaining = salaryBase - committed;
                const pctSpent = salaryBase > 0 ? Math.min(100, (analytics.totalExpense / salaryBase) * 100) : 0;
                const pctBills = salaryBase > 0 ? Math.min(100 - pctSpent, (fixedBillsTotal / salaryBase) * 100) : 0;
                const pctSave = salaryBase > 0 ? Math.min(100 - pctSpent - pctBills, (saveEarmark / salaryBase) * 100) : 0;

                return (
                  <div className="rounded-[24px] border border-black/8 dark:border-white/[0.08] bg-gradient-to-r from-white/88 via-white/82 to-emerald-50/60 dark:from-[#141B29]/85 dark:via-[#121824]/82 dark:to-[#0E1E19]/78 backdrop-blur-md p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-wrap items-center gap-6">
                        <div>
                          <div className="text-[11px] font-medium text-[#6B7280] dark:text-[#9BA3B0] flex items-center gap-1.5">
                            <Banknote className="h-3.5 w-3.5 text-[#0AD167]" />
                            <span>Monthly Salary Base</span>
                          </div>
                          <div className="mt-0.5 flex items-baseline gap-2">
                            <AnimatedCounter
                              value={salary}
                              symbol={sym}
                              className="text-2xl font-bold tracking-tight"
                            />
                            {salary === 0 && (
                              <span className="text-[11px] text-amber-500 font-semibold">Set salary →</span>
                            )}
                          </div>
                        </div>

                        <div className="hidden sm:block h-9 w-px bg-black/10 dark:bg-white/10" />

                        <div className="grid grid-cols-3 gap-5 text-xs">
                          <div>
                            <div className="text-[10.5px] text-[#6B7280] dark:text-[#9BA3B0]">Spent</div>
                            <div className="font-bold text-[#FF6B5B] tabular-nums">{formatMoney(analytics.totalExpense, sym, true)}</div>
                          </div>
                          <div>
                            <div className="text-[10.5px] text-[#6B7280] dark:text-[#9BA3B0]">Auto-Save ({autoSavePct}%)</div>
                            <div className="font-bold text-amber-500 tabular-nums">{formatMoney(saveEarmark, sym, true)}</div>
                          </div>
                          <div>
                            <div className="text-[10.5px] text-[#6B7280] dark:text-[#9BA3B0]">
                              {salaryRemaining >= 0 ? 'Salary Left' : 'Over Salary'}
                            </div>
                            <div className={`font-bold tabular-nums ${salaryRemaining >= 0 ? 'text-[#0AD167]' : 'text-[#FF6B5B]'}`}>
                              {formatMoney(Math.abs(salaryRemaining), sym, true)}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSalaryDrawerOpen((v) => !v)}
                          className="rounded-xl border border-black/10 dark:border-white/12 bg-white/75 dark:bg-white/[0.06] hover:border-[var(--echo-accent)] px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors"
                        >
                          {salaryDrawerOpen ? 'Hide Salary Slider' : 'Adjust Salary'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (salary <= 0) {
                              setSalaryDrawerOpen(true);
                              onNotify('Set your monthly salary first using the slider.');
                              return;
                            }
                            const tx: FinanceTransaction = {
                              id: `tx-sal-${Date.now()}`,
                              date: new Date().toISOString().slice(0, 10),
                              description: `Monthly Salary (${formatMonthLabel(selectedMonth)})`,
                              amount: salary,
                              type: 'income',
                              category: 'Salary',
                              accountId: store.accounts[0]?.id ?? 'acc-bank',
                              status: 'cleared',
                              source: 'manual',
                              createdAt: Date.now(),
                            };
                            onUpdateStore({ ...store, transactions: [tx, ...store.transactions] });
                            onNotify(`Credited Monthly Salary: ${formatMoney(salary, sym)}!`);
                          }}
                          className="rounded-xl bg-[#0AD167] hover:bg-[#12E673] text-[#051F11] px-3.5 py-1.5 text-xs font-bold cursor-pointer shadow-xs whitespace-nowrap"
                        >
                          + Credit Salary
                        </button>
                      </div>
                    </div>

                    {/* Segmented Allocation Bar */}
                    <div className="space-y-1.5">
                      <div className="h-2.5 w-full rounded-full bg-black/[0.06] dark:bg-white/[0.08] overflow-hidden flex">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pctSpent}%` }}
                          transition={{ duration: 0.55 }}
                          className="h-full bg-[#FF6B5B]"
                          title={`Spent: ${formatMoney(analytics.totalExpense, sym)}`}
                        />
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pctBills}%` }}
                          transition={{ duration: 0.55, delay: 0.08 }}
                          className="h-full bg-sky-400"
                          title={`Unpaid Bills: ${formatMoney(fixedBillsTotal, sym)}`}
                        />
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${pctSave}%` }}
                          transition={{ duration: 0.55, delay: 0.16 }}
                          className="h-full bg-amber-400"
                          title={`Auto-Save Target: ${formatMoney(saveEarmark, sym)}`}
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-[10.5px] text-[#6B7280] dark:text-[#9BA3B0]">
                        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-[#FF6B5B]" />Spent</span>
                        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-sky-400" />Unpaid Bills ({formatMoney(fixedBillsTotal, sym, true)})</span>
                        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-amber-400" />Auto-Save Target</span>
                        <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-sm bg-black/15 dark:bg-white/20" />Free Buffer</span>
                      </div>
                    </div>

                    {/* Expandable Draggable Salary Slider */}
                    <AnimatePresence>
                      {salaryDrawerOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden pt-3 border-t border-black/8 dark:border-white/[0.08] grid grid-cols-1 md:grid-cols-2 gap-4"
                        >
                          <DraggableAmountSlider
                            label="Monthly Salary"
                            value={salary}
                            min={0}
                            max={500000}
                            step={1000}
                            color="#0AD167"
                            formatValue={(v) => formatMoney(v, sym)}
                            presets={[
                              { label: '30K', value: 30000 },
                              { label: '50K', value: 50000 },
                              { label: '75K', value: 75000 },
                              { label: '100K', value: 100000 },
                              { label: '200K', value: 200000 },
                            ]}
                            onChange={(val) => onUpdateStore({ ...store, monthlySalary: val })}
                          />
                          <DraggableAmountSlider
                            label="Auto-Save Split from Salary"
                            value={autoSavePct}
                            min={0}
                            max={60}
                            step={1}
                            color="#F59E0B"
                            formatValue={(v) => `${v}% (${formatMoney(Math.round((salary * v) / 100), sym)})`}
                            presets={[
                              { label: '10%', value: 10 },
                              { label: '20%', value: 20 },
                              { label: '30%', value: 30 },
                              { label: '40%', value: 40 },
                            ]}
                            onChange={(pct) => onUpdateStore({ ...store, autoSavePct: pct })}
                          />
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })()}

              {/* ── Quick Actions Ribbon ── */}
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { label: 'Drop in Clay Bank', icon: Coins, action: () => setActiveTab('savings'), accent: 'text-[#C35428] dark:text-amber-400' },
                  { label: 'Zakat & Sadaqah', icon: Moon, action: () => { setWealthInitialTool('zakat'); setActiveTab('wealth'); }, accent: 'text-emerald-500' },
                  { label: '12-Mo Forecast', icon: TrendingUp, action: () => { setWealthInitialTool('forecast'); setActiveTab('wealth'); }, accent: 'text-sky-400' },
                  { label: 'Open Calendar', icon: Calendar, action: () => setActiveTab('calendar'), accent: 'text-cyan-400' },
                  { label: 'Add Bank / Wallet', icon: CreditCard, action: openAddAccountModal, accent: 'text-[#0AD167]' },
                  { label: 'Excel Studio', icon: Table2, action: () => setActiveTab('spreadsheet'), accent: 'text-violet-400' },
                ].map((qa) => (
                  <button
                    key={qa.label}
                    type="button"
                    onClick={qa.action}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-black/8 dark:border-white/[0.08] bg-white/70 dark:bg-[#131823]/72 backdrop-blur-md hover:border-[var(--echo-accent)]/50 px-3 py-1.5 text-xs font-semibold transition-all hover:-translate-y-0.5 cursor-pointer"
                  >
                    <qa.icon className={`h-3.5 w-3.5 ${qa.accent}`} />
                    <span>{qa.label}</span>
                  </button>
                ))}
              </div>

              {/* ── Main Bento Layout matching Reference Screenshot ── */}
              <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,2.1fr)_minmax(290px,1fr)] gap-4">
                {/* LEFT 2/3 COLUMN */}
                <div className="space-y-4">
                  {/* Top Row: Crisp White Total Balance Card + Income Spline Chart */}
                  <div className="grid grid-cols-1 md:grid-cols-[1fr_1.15fr] gap-4">
                    {/* Hero White Total Balance Card */}
                    <InteractiveTiltCard
                      maxTilt={5.5}
                      spotlightColor="rgba(10,209,103,0.18)"
                      className="rounded-[24px] bg-white text-[#0A0E0C] border border-black/10 dark:border-white/20 p-6 shadow-xl flex flex-col justify-between min-h-[212px]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-medium text-slate-500">Total Balance</div>
                          <div className="mt-2 flex items-baseline gap-2 flex-wrap">
                            <AnimatedCounter
                              value={analytics.netWorth}
                              symbol={sym}
                              className="text-3xl sm:text-[38px] font-bold tracking-tight text-[#0A0E0C] leading-none"
                            />
                            <span className="text-xs font-bold text-slate-500 uppercase">
                              {store.currencyCode}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveTab('wallets')}
                            className="mt-1.5 text-[11px] font-semibold text-emerald-700 hover:underline cursor-pointer"
                          >
                            {store.accounts.length} wallets &amp; banks connected →
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={openAddAccountModal}
                          title="Add Bank Balance / Wallet / Card"
                          aria-label="Add Bank or Wallet"
                          className="h-9 w-9 rounded-full bg-[#111513] text-white flex items-center justify-center hover:bg-[#0AD167] hover:text-[#041D10] hover:rotate-90 transition-all duration-300 cursor-pointer shrink-0"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="mt-5 grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setMoneyFromAcc(store.accounts[0]?.id ?? 'acc-bank');
                            setMoneyCategory('Salary');
                            setMoneyModal({ open: true, mode: 'deposit' });
                          }}
                          className="rounded-full border border-black/15 bg-white hover:bg-slate-50 py-2.5 text-xs font-bold text-[#0A0E0C] transition-all hover:-translate-y-0.5 cursor-pointer"
                        >
                          Deposit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMoneyFromAcc(store.accounts[0]?.id ?? 'acc-bank');
                            setMoneyToAcc(store.accounts[1]?.id ?? store.accounts[0]?.id ?? 'acc-cash');
                            setMoneyModal({ open: true, mode: 'transfer' });
                          }}
                          className="rounded-full bg-[#0AD167] hover:bg-[#0FE472] py-2.5 text-xs font-bold text-[#051E10] shadow-[0_6px_20px_rgba(10,209,103,0.38)] transition-all hover:-translate-y-0.5 cursor-pointer"
                        >
                          Transfer
                        </button>
                      </div>
                    </InteractiveTiltCard>

                    {/* Income Area Spline Chart Card */}
                    <InteractiveTiltCard
                      maxTilt={3.5}
                      className="rounded-[24px] border border-black/8 dark:border-white/[0.06] bg-white/75 dark:bg-[#131823]/72 backdrop-blur-md p-5 flex flex-col justify-between min-h-[212px]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold">Income</div>
                          <span
                            className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                              incomeDeltaPct >= 0
                                ? 'bg-[#0AD167]/20 text-[#078E45] dark:text-[#44F295]'
                                : 'bg-rose-500/15 text-rose-500'
                            }`}
                          >
                            <span>{incomeDeltaPct >= 0 ? '↑' : '↓'}</span>
                            <span>{Math.abs(incomeDeltaPct).toFixed(1)}%</span>
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => setChartRange((r) => (r === '6m' ? '3m' : '6m'))}
                          className="rounded-full bg-[#0AD167] hover:bg-[#0EE270] px-3 py-1 text-[10.5px] font-bold text-[#042011] cursor-pointer transition-colors"
                        >
                          {chartRange === '6m' ? '6 Months' : '3 Months'} ▾
                        </button>
                      </div>

                      <InteractiveSplineChart data={visibleSeries} symbol={sym} />
                    </InteractiveTiltCard>
                  </div>

                  {/* Middle Row: Income Donut + Expense Donut + Savings Candlestick */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {/* Income Ring Card */}
                    <InteractiveTiltCard
                      maxTilt={5}
                      className="rounded-[24px] border border-black/8 dark:border-white/[0.06] bg-white/75 dark:bg-[#131823]/72 backdrop-blur-md p-5 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-2 min-w-0">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#0AD167]/15 text-[#0AD167]">
                          <ArrowDownLeft className="h-4 w-4" />
                        </span>
                        <div className="text-xs text-slate-500 dark:text-slate-400">Income</div>
                        <AnimatedCounter
                          value={analytics.totalIncome}
                          symbol={sym}
                          className="block text-xl font-bold truncate"
                        />
                      </div>
                      <AnimatedRingGauge percent={incomeRingPct} color="#11E170" />
                    </InteractiveTiltCard>

                    {/* Expense Ring Card */}
                    <InteractiveTiltCard
                      maxTilt={5}
                      spotlightColor="rgba(255,122,107,0.16)"
                      className="rounded-[24px] border border-black/8 dark:border-white/[0.06] bg-white/75 dark:bg-[#131823]/72 backdrop-blur-md p-5 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-2 min-w-0">
                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#FF7A6B]/15 text-[#FF7A6B]">
                          <ArrowUpRight className="h-4 w-4" />
                        </span>
                        <div className="text-xs text-slate-500 dark:text-slate-400">Expense</div>
                        <AnimatedCounter
                          value={analytics.totalExpense}
                          symbol={sym}
                          className="block text-xl font-bold truncate"
                        />
                      </div>
                      <AnimatedRingGauge percent={expenseRingPct} color="#FF7A6B" />
                    </InteractiveTiltCard>

                    {/* Savings Candlestick Card */}
                    <InteractiveTiltCard
                      maxTilt={5}
                      className="rounded-[24px] border border-black/8 dark:border-white/[0.06] bg-white/75 dark:bg-[#131823]/72 backdrop-blur-md p-5 flex flex-col justify-between"
                    >
                      <div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">Savings</div>
                        <AnimatedCounter
                          value={analytics.netCashflow}
                          symbol={sym}
                          className="block mt-1 text-xl font-bold truncate"
                        />
                      </div>
                      <SavingsCandlestickChart data={analytics.monthlySeries} symbol={sym} />
                    </InteractiveTiltCard>
                  </div>

                  {/* Bottom Row: Monthly Bills Table (matching reference!) */}
                  <div className="rounded-[24px] border border-black/8 dark:border-white/[0.06] bg-white/75 dark:bg-[#131823]/72 backdrop-blur-md p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <h2 className="text-base font-bold">Monthly Bills</h2>
                        <span className="text-xs text-slate-400 tabular-nums">({visibleBills.length})</span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="inline-flex items-center gap-1 rounded-full bg-black/[0.04] dark:bg-white/[0.06] px-2.5 py-1 text-[11px]">
                          <Filter className="h-3 w-3 text-slate-400" />
                          <select
                            aria-label="Filter bills by status"
                            value={billStatusFilter}
                            onChange={(e) => setBillStatusFilter(e.target.value as 'all' | BillStatus)}
                            className="bg-transparent font-semibold cursor-pointer focus:outline-none"
                          >
                            <option value="all">All</option>
                            <option value="paid">Paid</option>
                            <option value="pending">Pending</option>
                            <option value="overdue">Overdue</option>
                          </select>
                        </div>

                        <button
                          type="button"
                          onClick={() => setBillSortDesc((v) => !v)}
                          title="Sort by amount / date"
                          className="p-2 rounded-full border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                        >
                          <ArrowUpDown className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setBillModal({ open: true, editingId: null });
                            setBillForm({
                              name: '',
                              amount: '',
                              dueDate: new Date().toISOString().slice(0, 10),
                              status: 'pending',
                              category: 'Subscriptions',
                            });
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-[#0AD167]/15 hover:bg-[#0AD167] text-[#078E45] dark:text-[#14EA77] hover:text-[#041D10] px-3 py-1.5 text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          <Plus className="h-3 w-3" />
                          Add Bill
                        </button>
                      </div>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="text-[11px] text-slate-400 border-b border-black/6 dark:border-white/[0.06]">
                          <tr>
                            <th className="py-2.5 pr-3 font-medium">Name</th>
                            <th className="py-2.5 px-3 font-medium">Amount</th>
                            <th className="py-2.5 px-3 font-medium">Date</th>
                            <th className="py-2.5 px-3 font-medium">Status</th>
                            <th className="py-2.5 pl-2 w-10" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/5 dark:divide-white/[0.05]">
                          {visibleBills.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="py-10 text-center text-slate-400">
                                No bills added yet. Click <strong>+ Add Bill</strong> to track rent, internet, subscriptions &amp; utilities.
                              </td>
                            </tr>
                          ) : (
                            visibleBills.map((bill) => {
                              const st = BILL_STATUS_STYLE[bill.status];
                              return (
                                <tr
                                  key={bill.id}
                                  className="group hover:bg-black/[0.02] dark:hover:bg-white/[0.03] transition-colors"
                                >
                                  <td className="py-3 pr-3">
                                    <div className="flex items-center gap-2.5">
                                      <span className="h-8 w-8 rounded-full bg-black/[0.05] dark:bg-white/[0.08] flex items-center justify-center font-bold text-xs uppercase shrink-0">
                                        {bill.name.slice(0, 2)}
                                      </span>
                                      <div className="min-w-0">
                                        <div className="font-semibold truncate">{bill.name}</div>
                                        <div className="text-[10px] text-slate-400">{bill.category}</div>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="py-3 px-3 font-semibold tabular-nums whitespace-nowrap">
                                    {formatMoney(bill.amount, sym)}
                                  </td>
                                  <td className="py-3 px-3 text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                                    {bill.dueDate}
                                  </td>
                                  <td className="py-3 px-3 whitespace-nowrap">
                                    <button
                                      type="button"
                                      onClick={() => cycleBillStatus(bill)}
                                      title="Click to cycle status (Paid → Pending → Overdue)"
                                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold cursor-pointer hover:scale-105 transition-transform ${st.cls}`}
                                    >
                                      <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                                      <span>{st.label}</span>
                                    </button>
                                  </td>
                                  <td className="py-3 pl-2 text-right relative">
                                    <button
                                      type="button"
                                      aria-label="Bill options"
                                      onClick={() => setBillMenuId(billMenuId === bill.id ? null : bill.id)}
                                      className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 text-slate-400 hover:text-white cursor-pointer"
                                    >
                                      <MoreVertical className="h-3.5 w-3.5" />
                                    </button>
                                    {billMenuId === bill.id && (
                                      <div className="absolute right-0 top-full z-30 w-36 rounded-xl border border-black/10 dark:border-white/15 bg-white dark:bg-[#191D1B] shadow-2xl p-1 text-left text-[11px]">
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setBillModal({ open: true, editingId: bill.id });
                                            setBillForm({
                                              name: bill.name,
                                              amount: String(bill.amount),
                                              dueDate: bill.dueDate,
                                              status: bill.status,
                                              category: bill.category,
                                            });
                                            setBillMenuId(null);
                                          }}
                                          className="w-full px-2.5 py-1.5 rounded-lg hover:bg-[#0AD167]/15 flex items-center gap-1.5 cursor-pointer"
                                        >
                                          <Pencil className="h-3 w-3" /> Edit
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            const tx: FinanceTransaction = {
                                              id: `tx-bill-${Date.now()}`,
                                              date: new Date().toISOString().slice(0, 10),
                                              description: `Bill Paid: ${bill.name}`,
                                              amount: bill.amount,
                                              type: 'expense',
                                              category: bill.category,
                                              accountId: store.accounts[0]?.id ?? 'acc-bank',
                                              status: 'cleared',
                                              source: 'manual',
                                              createdAt: Date.now(),
                                            };
                                            onUpdateStore({
                                              ...store,
                                              bills: store.bills.map((b) => (b.id === bill.id ? { ...b, status: 'paid' } : b)),
                                              transactions: [tx, ...store.transactions],
                                            });
                                            setBillMenuId(null);
                                            onNotify(`Marked "${bill.name}" Paid & logged expense.`);
                                          }}
                                          className="w-full px-2.5 py-1.5 rounded-lg hover:bg-[#0AD167]/15 flex items-center gap-1.5 cursor-pointer"
                                        >
                                          <CheckCircle2 className="h-3 w-3 text-[#0AD167]" /> Pay &amp; Log
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            onUpdateStore({ ...store, bills: store.bills.filter((b) => b.id !== bill.id) });
                                            setBillMenuId(null);
                                          }}
                                          className="w-full px-2.5 py-1.5 rounded-lg hover:bg-rose-500/15 text-rose-500 flex items-center gap-1.5 cursor-pointer"
                                        >
                                          <Trash2 className="h-3 w-3" /> Delete
                                        </button>
                                      </div>
                                    )}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* RIGHT 1/3 COLUMN: Your Cards + Quick Transfer + Expenses Capsule Chart */}
                <div className="space-y-4">
                  {/* Your Cards Stack Widget */}
                  <div className="rounded-[24px] border border-black/8 dark:border-white/[0.06] bg-white/75 dark:bg-[#131823]/72 backdrop-blur-md p-5 space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h2 className="text-base font-bold">Your Cards</h2>
                        <span className="mt-1 inline-block rounded-full bg-[#0AD167]/20 text-[#078E45] dark:text-[#44F295] px-2.5 py-0.5 text-[10px] font-bold">
                          {primaryCard?.tier ?? 'Premium'}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={openAddAccountModal}
                        title="Add new bank card or wallet"
                        aria-label="Add Card"
                        className="h-9 w-9 rounded-full border border-dashed border-black/25 dark:border-white/25 hover:border-[#0AD167] hover:bg-[#0AD167]/10 flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Stacked 3D Floating Cards */}
                    <div className="relative h-44 flex items-center">
                      {/* Back Shadow Card */}
                      {secondaryCard && secondaryCard.id !== primaryCard?.id && (
                        <button
                          type="button"
                          onClick={() => setActiveCardIdx((i) => (i + 1) % store.accounts.length)}
                          title={`Switch to ${secondaryCard.name}`}
                          className="absolute left-0 top-3 w-[68%] h-36 rounded-2xl bg-gradient-to-br from-[#2B2F2D] via-[#1B1F1D] to-[#111312] text-white/85 p-4 border border-white/10 shadow-xl text-left cursor-pointer hover:-translate-x-1 transition-transform"
                        >
                          <div className="flex justify-between items-center text-[10px] opacity-70">
                            <span className="truncate font-semibold">{secondaryCard.name}</span>
                            <Wifi className="h-3 w-3 rotate-90 shrink-0" />
                          </div>
                          <div className="mt-6 font-mono text-[11px] tracking-widest opacity-80">
                            •••• •••• {secondaryCard.last4 ?? '0000'}
                          </div>
                          <div className="mt-5 text-[10px] opacity-70 truncate">
                            {formatMoney(analytics.accountBalances[secondaryCard.id] ?? 0, sym)}
                          </div>
                        </button>
                      )}

                      {/* Front 3D Tilt Primary Card */}
                      {primaryCard && (
                        <div className="ml-auto w-[78%] h-40 z-10">
                          <InteractiveTiltCard
                            maxTilt={11}
                            spotlightColor="rgba(255,255,255,0.45)"
                            onClick={() => openEditAccountModal(primaryCard)}
                            className={`h-full rounded-2xl p-4 shadow-2xl border border-white/25 cursor-pointer flex flex-col justify-between ${getCardTheme(primaryCard).className}`}
                          >
                            {/* Subtle decorative arc */}
                            <svg aria-hidden="true" viewBox="0 0 220 120" className="absolute -right-6 -top-4 w-44 h-28 opacity-25 pointer-events-none">
                              <circle cx="140" cy="40" r="68" fill="none" stroke="currentColor" strokeWidth="1" />
                              <circle cx="165" cy="20" r="46" fill="none" stroke="currentColor" strokeWidth="0.9" />
                            </svg>

                            <div className="flex items-center justify-between relative z-10">
                              <span className="inline-flex h-6 w-8 rounded-md border border-current/30 bg-current/10" />
                              <Wifi className="h-4 w-4 rotate-90 opacity-80" />
                            </div>

                            <div className="relative z-10 space-y-1">
                              <div className="font-mono text-xs tracking-[0.14em] font-semibold">
                                •••• •••• •••• {primaryCard.last4 ?? '3507'}
                              </div>
                              <div className="text-[11px] font-bold tabular-nums opacity-85">
                                {formatMoney(analytics.accountBalances[primaryCard.id] ?? 0, sym)}
                              </div>
                            </div>

                            <div className="flex items-center justify-between text-[10.5px] font-semibold opacity-80 relative z-10">
                              <span className="truncate">{primaryCard.name}</span>
                              <span>{primaryCard.expiry ?? '02/30'}</span>
                            </div>
                          </InteractiveTiltCard>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <button
                        type="button"
                        onClick={() => setActiveCardIdx((i) => (i + 1) % Math.max(1, store.accounts.length))}
                        className="hover:text-[#0AD167] font-semibold cursor-pointer"
                      >
                        Cycle cards ({activeCardIdx + 1}/{store.accounts.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setActiveTab('wallets')}
                        className="text-[#0AD167] font-semibold hover:underline cursor-pointer"
                      >
                        Manage All Balances
                      </button>
                    </div>
                  </div>

                  {/* Quick Transfer Widget */}
                  <div className="rounded-[24px] border border-black/8 dark:border-white/[0.06] bg-white/75 dark:bg-[#131823]/72 backdrop-blur-md p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-base font-bold">Quick Transfer</h2>
                      <button
                        type="button"
                        onClick={() => setActiveTab('transactions')}
                        className="text-[11px] font-semibold text-[#0AD167] hover:underline cursor-pointer"
                      >
                        View all
                      </button>
                    </div>

                    <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                      {store.quickContacts.map((c) => {
                        const selected = selectedContactId === c.id;
                        return (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => setSelectedContactId(c.id)}
                            className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group"
                          >
                            <span
                              className={`h-11 w-11 rounded-full flex items-center justify-center text-white font-bold text-xs transition-all group-hover:scale-110 ${
                                selected ? 'ring-2 ring-offset-2 ring-[#0AD167] dark:ring-offset-[#131614]' : ''
                              }`}
                              style={{ backgroundColor: c.color }}
                            >
                              {c.name.slice(0, 2).toUpperCase()}
                            </span>
                            <span className="text-[10px] font-medium text-slate-600 dark:text-slate-300 max-w-[48px] truncate">
                              {c.name}
                            </span>
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setShowAddContact((v) => !v)}
                        title="Add quick transfer contact or wallet"
                        className="flex flex-col items-center gap-1 shrink-0 cursor-pointer"
                      >
                        <span className="h-11 w-11 rounded-full border border-dashed border-black/25 dark:border-white/25 hover:border-[#0AD167] flex items-center justify-center text-slate-400 hover:text-[#0AD167] transition-colors">
                          <Plus className="h-4 w-4" />
                        </span>
                        <span className="text-[10px] text-slate-400">Add</span>
                      </button>
                    </div>

                    {showAddContact && (
                      <div className="flex gap-1.5 pt-1">
                        <input
                          type="text"
                          value={contactName}
                          onChange={(e) => setContactName(e.target.value)}
                          placeholder="Name..."
                          className="flex-1 min-w-0 rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.03] dark:bg-white/[0.05] px-2.5 py-1.5 text-xs"
                        />
                        <select
                          value={contactAccId}
                          onChange={(e) => setContactAccId(e.target.value)}
                          className="w-24 rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#1A1F1C] px-1.5 py-1.5 text-[10px]"
                        >
                          <option value="">External</option>
                          {store.accounts.map((a) => (
                            <option key={a.id} value={a.id}>{a.name}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => {
                            if (!contactName.trim()) return;
                            const colors = ['#0AD167', '#38BDF8', '#EC4899', '#F59E0B', '#8B5CF6'];
                            const created = {
                              id: `qc-${Date.now()}`,
                              name: contactName.trim(),
                              color: colors[store.quickContacts.length % colors.length],
                              linkedAccountId: contactAccId || undefined,
                            };
                            onUpdateStore({ ...store, quickContacts: [...store.quickContacts, created] });
                            setSelectedContactId(created.id);
                            setContactName('');
                            setShowAddContact(false);
                          }}
                          className="rounded-xl bg-[#0AD167] text-[#041D10] px-2.5 py-1 text-xs font-bold cursor-pointer"
                        >
                          Save
                        </button>
                      </div>
                    )}

                    {/* Pill Send Input */}
                    <div className="flex items-center gap-2 rounded-full bg-black/[0.04] dark:bg-[#1E2220] border border-black/5 dark:border-white/[0.06] px-3 py-1.5">
                      <span className="h-7 w-7 rounded-full bg-[#0AD167]/20 text-[#078E45] dark:text-[#14EA77] flex items-center justify-center text-xs font-bold shrink-0">
                        {sym.trim()}
                      </span>
                      <input
                        type="text"
                        value={quickAmount}
                        onChange={(e) => setQuickAmount(e.target.value)}
                        aria-label="Quick transfer amount"
                        className="flex-1 min-w-0 bg-transparent text-sm font-bold tabular-nums focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleQuickTransfer}
                        title="Send Quick Transfer"
                        aria-label="Send Quick Transfer"
                        className="h-8 w-8 rounded-full bg-[#0AD167] hover:bg-[#12E673] text-[#051E10] flex items-center justify-center cursor-pointer transition-transform hover:scale-110 active:scale-95 shrink-0"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Expenses Capsule Bar Chart */}
                  <InteractiveTiltCard
                    maxTilt={3.5}
                    className="rounded-[24px] border border-black/8 dark:border-white/[0.06] bg-white/75 dark:bg-[#131823]/72 backdrop-blur-md p-5"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <h2 className="text-base font-bold">Expenses</h2>
                      <span className="rounded-full bg-[#0AD167] px-2.5 py-0.5 text-[10px] font-bold text-[#051F11]">
                        6 Months
                      </span>
                    </div>
                    <ExpensesCapsuleChart data={analytics.monthlySeries} symbol={sym} />
                  </InteractiveTiltCard>

                  {/* Live Continuous Clay Coin Bank Savings Card */}
                  <InteractiveTiltCard
                    maxTilt={4}
                    spotlightColor="rgba(217,119,6,0.18)"
                    onClick={() => setActiveTab('savings')}
                    className="rounded-[24px] border border-black/8 dark:border-white/[0.07] bg-gradient-to-br from-orange-50/88 via-white/82 to-amber-50/70 dark:from-[#211510]/88 dark:via-[#141720]/85 dark:to-[#1F1A12]/78 backdrop-blur-md p-4 cursor-pointer"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-xs font-bold text-[#B84E24] dark:text-amber-300">Clay Savings Bank</div>
                        <div className="text-[10.5px] text-[#6B7280] dark:text-[#9BA3B0]">
                          Continuous saving · Click to open
                        </div>
                      </div>
                      <span className="text-xs font-bold text-[#0AD167]">Open →</span>
                    </div>
                    <ContinuousClayBankAnimation speed="steady" compact />
                  </InteractiveTiltCard>
                </div>
              </div>
            </motion.div>
          )}

          {/* ─── CLAY SAVINGS BANK TAB (Continuous Infinite Coin-Drop Matir Bank) ─── */}
          {activeTab === 'savings' && (
            <FinanceSavingsView
              store={store}
              accountBalances={analytics.accountBalances}
              monthlyIncome={analytics.totalIncome}
              onUpdateStore={onUpdateStore}
              onNotify={onNotify}
              onJumpToBudgets={() => setActiveTab('budgets')}
            />
          )}

          {/* ─── 8-TOOL WEALTH HUB TAB (Zakat, Recurring, Debts, Subs, Multi-Currency, Receipts, Forecast, Splits) ─── */}
          {activeTab === 'wealth' && (
            <FinanceWealthTools
              key={wealthInitialTool}
              store={store}
              accountBalances={analytics.accountBalances}
              monthlyIncome={analytics.totalIncome}
              monthlyExpense={analytics.totalExpense}
              initialTool={wealthInitialTool}
              onUpdateStore={onUpdateStore}
              onNotify={onNotify}
            />
          )}

          {/* ─── FINANCE ACTIVITY CALENDAR TAB ─── */}
          {activeTab === 'calendar' && (
            <FinanceCalendarView
              store={store}
              selectedMonth={selectedMonth}
              onChangeMonth={setSelectedMonth}
              onUpdateStore={onUpdateStore}
              onNotify={onNotify}
            />
          )}

          {/* ─── WALLETS & CARDS TAB (Add/Edit/Delete Bank Balances & Wallets) ─── */}
          {activeTab === 'wallets' && (
            <motion.div
              key="fin-wallets"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="space-y-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold">Bank Accounts, Cards &amp; Wallets</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Add your real bank balance, cash wallet, bKash/Nagad, credit card, or savings vault — everything saves locally.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMoneyFromAcc(store.accounts[0]?.id ?? 'acc-bank');
                      setMoneyModal({ open: true, mode: 'deposit' });
                    }}
                    className="rounded-full border border-black/12 dark:border-white/15 bg-white dark:bg-[#171B19] px-4 py-2 text-xs font-bold cursor-pointer hover:border-[#0AD167]"
                  >
                    + Deposit / Income
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMoneyFromAcc(store.accounts[0]?.id ?? 'acc-bank');
                      setMoneyToAcc(store.accounts[1]?.id ?? store.accounts[0]?.id ?? 'acc-cash');
                      setMoneyModal({ open: true, mode: 'transfer' });
                    }}
                    className="rounded-full border border-black/12 dark:border-white/15 bg-white dark:bg-[#171B19] px-4 py-2 text-xs font-bold cursor-pointer hover:border-[#0AD167]"
                  >
                    ⇄ Transfer Between Wallets
                  </button>
                  <button
                    type="button"
                    onClick={openAddAccountModal}
                    className="rounded-full bg-[#0AD167] hover:bg-[#12E673] text-[#051E10] px-4 py-2 text-xs font-bold cursor-pointer"
                  >
                    + Add Bank / Wallet / Card
                  </button>
                </div>
              </div>

              {/* Net Worth Summary Strip */}
              <div className="rounded-[24px] bg-white/75 dark:bg-[#131823]/72 backdrop-blur-md border border-black/8 dark:border-white/[0.06] p-5 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">Combined Total Balance</div>
                  <AnimatedCounter
                    value={analytics.netWorth}
                    symbol={sym}
                    className="text-3xl font-bold mt-0.5 block"
                  />
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {store.accounts.length} active accounts · Click any card to edit balance, name, digits or theme
                </div>
              </div>

              {/* Cards Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {store.accounts.map((acc) => {
                  const Icon = getAccountTypeIcon(acc.type);
                  const theme = getCardTheme(acc);
                  const liveBal = analytics.accountBalances[acc.id] ?? acc.openingBalance;
                  return (
                    <div key={acc.id} className="space-y-2.5">
                      <div className="h-48">
                        <InteractiveTiltCard
                          maxTilt={7}
                          onClick={() => openEditAccountModal(acc)}
                          className={`h-full rounded-[22px] p-5 shadow-xl border border-white/25 flex flex-col justify-between cursor-pointer ${theme.className}`}
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="flex items-center gap-1.5 text-xs font-bold opacity-85">
                                <Icon className="h-3.5 w-3.5" />
                                <span>{acc.name}</span>
                              </div>
                              <div className="text-[10px] opacity-65">{acc.institution || acc.type.toUpperCase()}</div>
                            </div>
                            <span className="rounded-full bg-current/15 px-2.5 py-0.5 text-[10px] font-bold">
                              {acc.tier ?? acc.type}
                            </span>
                          </div>

                          <div>
                            <div className="text-[10.5px] opacity-70">Live Balance</div>
                            <div className="text-2xl font-bold tabular-nums tracking-tight">
                              {formatMoney(liveBal, sym)}
                            </div>
                          </div>

                          <div className="flex items-center justify-between text-[11px] font-mono font-semibold opacity-80">
                            <span>•••• {acc.last4 ?? '0000'}</span>
                            <span>{acc.holderName || 'Holder'} · {acc.expiry || '—'}</span>
                          </div>
                        </InteractiveTiltCard>
                      </div>

                      <div className="flex items-center justify-between gap-2 px-1 text-xs">
                        <span className="text-slate-500 dark:text-slate-400 tabular-nums">
                          Opening: <strong>{formatMoney(acc.openingBalance, sym)}</strong>
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setMoneyFromAcc(acc.id);
                              setMoneyModal({ open: true, mode: 'deposit' });
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#0AD167]/15 text-[#068E45] dark:text-[#15EB79] font-semibold hover:bg-[#0AD167]/25 cursor-pointer"
                          >
                            + Add
                          </button>
                          <button
                            type="button"
                            onClick={() => openEditAccountModal(acc)}
                            className="px-2.5 py-1 rounded-lg border border-black/10 dark:border-white/12 hover:bg-black/5 dark:hover:bg-white/10 font-semibold cursor-pointer"
                          >
                            Edit
                          </button>
                          {store.accounts.length > 1 && (
                            <button
                              type="button"
                              aria-label={`Delete ${acc.name}`}
                              onClick={() => {
                                onUpdateStore({
                                  ...store,
                                  accounts: store.accounts.filter((a) => a.id !== acc.id),
                                });
                                onNotify(`Removed "${acc.name}".`);
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* ─── BILLS & LEDGER TAB ─── */}
          {activeTab === 'transactions' && (
            <motion.div
              key="fin-tx"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="space-y-5"
            >
              <form
                onSubmit={handleAddTransaction}
                className="rounded-[24px] border border-black/8 dark:border-white/[0.06] bg-white/75 dark:bg-[#131823]/72 backdrop-blur-md p-5 space-y-3"
              >
                <div className="text-sm font-bold">Add Transaction / Transfer</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
                  <input
                    type="date"
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    className="rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-xs"
                  />
                  <input
                    type="text"
                    value={txDesc}
                    onChange={(e) => setTxDesc(e.target.value)}
                    placeholder="Description..."
                    className="rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-xs lg:col-span-2"
                  />
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    placeholder={`Amount (${sym.trim()})`}
                    className="rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-xs tabular-nums"
                  />
                  <select
                    value={txType}
                    onChange={(e) => {
                      const nextType = e.target.value as TransactionType;
                      setTxType(nextType);
                      if (nextType === 'income') setTxCategory(store.incomeCategories[0] ?? 'Salary');
                      else if (nextType === 'expense') setTxCategory(store.expenseCategories[0] ?? 'Groceries');
                    }}
                    className="rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#181C1A] px-3 py-2 text-xs font-semibold"
                  >
                    <option value="expense">Expense</option>
                    <option value="income">Income</option>
                    <option value="transfer">Transfer</option>
                  </select>
                  {txType === 'transfer' ? (
                    <select
                      value={txToAccount}
                      onChange={(e) => setTxToAccount(e.target.value)}
                      className="rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#181C1A] px-3 py-2 text-xs"
                    >
                      {store.accounts.map((a) => (
                        <option key={a.id} value={a.id}>To: {a.name}</option>
                      ))}
                    </select>
                  ) : (
                    <select
                      value={txCategory}
                      onChange={(e) => setTxCategory(e.target.value)}
                      className="rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#181C1A] px-3 py-2 text-xs"
                    >
                      {(txType === 'income' ? store.incomeCategories : store.expenseCategories).map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <select
                    value={txAccount}
                    onChange={(e) => setTxAccount(e.target.value)}
                    className="rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#181C1A] px-3 py-1.5 text-xs"
                  >
                    {store.accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {txType === 'transfer' ? `From: ${a.name}` : a.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#0AD167] hover:bg-[#12E673] px-4 py-2 text-xs font-bold text-[#051F11] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Entry</span>
                  </button>
                </div>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={txFilterType}
                    onChange={(e) => setTxFilterType(e.target.value as 'all' | TransactionType)}
                    className="rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#181C1A] px-3 py-2 text-xs"
                  >
                    <option value="all">All Types</option>
                    <option value="income">Income</option>
                    <option value="expense">Expense</option>
                    <option value="transfer">Transfer</option>
                  </select>
                  <select
                    value={txFilterSource}
                    onChange={(e) => setTxFilterSource(e.target.value as 'all' | 'manual' | 'excel' | 'pdf')}
                    className="rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#181C1A] px-3 py-2 text-xs"
                  >
                    <option value="all">All Sources</option>
                    <option value="manual">Manual</option>
                    <option value="excel">Excel Import</option>
                    <option value="pdf">PDF Import</option>
                  </select>
                </div>
                {store.transactions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      onUpdateStore({ ...store, transactions: [] });
                      onNotify('Cleared all transactions.');
                    }}
                    className="rounded-full border border-rose-500/30 px-3.5 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                  >
                    Clear All Ledger
                  </button>
                )}
              </div>

              <div className="rounded-[24px] border border-black/8 dark:border-white/[0.06] bg-white/75 dark:bg-[#131823]/72 backdrop-blur-md overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-black/[0.025] dark:bg-white/[0.04] border-b border-black/8 dark:border-white/8 text-slate-500 dark:text-slate-300">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Date</th>
                        <th className="px-4 py-3 font-semibold">Description</th>
                        <th className="px-4 py-3 font-semibold">Category</th>
                        <th className="px-4 py-3 font-semibold">Account</th>
                        <th className="px-4 py-3 font-semibold">Source</th>
                        <th className="px-4 py-3 font-semibold text-right">Amount</th>
                        <th className="px-4 py-3 w-10" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/6 dark:divide-white/[0.05]">
                      {filteredTx.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="px-4 py-12 text-center text-slate-400">
                            No matching transactions. Add one above or import an Excel / PDF statement.
                          </td>
                        </tr>
                      ) : (
                        filteredTx.map((t) => {
                          const acc = store.accounts.find((a) => a.id === t.accountId);
                          const toAcc = t.toAccountId ? store.accounts.find((a) => a.id === t.toAccountId) : null;
                          return (
                            <tr key={t.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                              <td className="px-4 py-2.5 tabular-nums whitespace-nowrap text-slate-500 dark:text-slate-400">{t.date}</td>
                              <td className="px-4 py-2.5 font-semibold max-w-[260px] truncate">
                                <span className="inline-flex items-center gap-1.5">
                                  <span>{t.description}</span>
                                  {t.receiptDataUrl && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setWealthInitialTool('receipts');
                                        setActiveTab('wealth');
                                      }}
                                      title="View attached receipt in Vault"
                                      className="text-emerald-500 hover:scale-110 transition-transform cursor-pointer"
                                    >
                                      <Receipt className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </span>
                              </td>
                              <td className="px-4 py-2.5 whitespace-nowrap text-slate-500 dark:text-slate-300">{t.category}</td>
                              <td className="px-4 py-2.5 whitespace-nowrap text-slate-500 dark:text-slate-400">
                                {toAcc ? `${acc?.name ?? 'Acc'} → ${toAcc.name}` : acc?.name ?? 'Account'}
                              </td>
                              <td className="px-4 py-2.5 uppercase text-[10px] font-semibold text-slate-400">{t.source}</td>
                              <td
                                className={`px-4 py-2.5 text-right font-bold tabular-nums whitespace-nowrap ${
                                  t.type === 'income'
                                    ? 'text-[#079A4B] dark:text-[#12E673]'
                                    : t.type === 'transfer'
                                      ? 'text-sky-500'
                                      : 'text-rose-500 dark:text-[#FF7A6B]'
                                }`}
                              >
                                {t.type === 'income' ? '+' : t.type === 'transfer' ? '⇄ ' : '-'}
                                {formatMoney(t.amount, sym)}
                              </td>
                              <td className="px-2 py-2.5 text-right">
                                <button
                                  type="button"
                                  aria-label="Delete transaction"
                                  onClick={() =>
                                    onUpdateStore({
                                      ...store,
                                      transactions: store.transactions.filter((x) => x.id !== t.id),
                                    })
                                  }
                                  className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          {/* ─── EXCEL STUDIO TAB (102 Formulas + Insert/Delete Rows & Cols) ─── */}
          {activeTab === 'spreadsheet' && (
            <motion.div
              key="fin-sheet"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
            >
              <FinanceSpreadsheet
                sheets={store.sheets}
                activeSheetId={store.activeSheetId}
                currencySymbol={sym}
                onChangeSheets={(nextSheets, nextActiveId) =>
                  onUpdateStore({ ...store, sheets: nextSheets, activeSheetId: nextActiveId })
                }
                onOpenImport={() => setShowImport(true)}
                onExportXlsx={() => {
                  exportFinanceWorkbookXlsx(store, selectedMonth);
                  onNotify(`Exported EchoFlow-Finance-${selectedMonth}.xlsx with all formulas.`);
                }}
                onNotify={onNotify}
              />
            </motion.div>
          )}

          {/* ─── BUDGETS & GOALS TAB (Interactive Draggable Sliders & Live Gauges) ─── */}
          {activeTab === 'budgets' && (() => {
            const totalBudgeted = store.expenseCategories.reduce((sum, cat) => sum + (store.budgets[cat] ?? 0), 0);
            const totalSpentBudgeted = store.expenseCategories.reduce(
              (sum, cat) =>
                sum +
                analytics.monthTx
                  .filter((t) => t.type === 'expense' && t.category === cat)
                  .reduce((a, b) => a + b.amount, 0),
              0
            );
            const overallBudgetPct = totalBudgeted > 0 ? Math.round((totalSpentBudgeted / totalBudgeted) * 100) : 0;
            const safeRemaining = totalBudgeted - totalSpentBudgeted;
            const overBudgetCount = store.expenseCategories.filter((cat) => {
              const limit = store.budgets[cat] ?? 0;
              const spent = analytics.monthTx
                .filter((t) => t.type === 'expense' && t.category === cat)
                .reduce((a, b) => a + b.amount, 0);
              return limit > 0 && spent > limit;
            }).length;

            const totalGoalTarget = store.goals.reduce((s, g) => s + g.targetAmount, 0);
            const totalGoalSaved = store.goals.reduce((s, g) => s + g.currentAmount, 0);
            const totalGoalPct = totalGoalTarget > 0 ? Math.round((totalGoalSaved / totalGoalTarget) * 100) : 0;
            const fundedGoalsCount = store.goals.filter((g) => g.targetAmount > 0 && g.currentAmount >= g.targetAmount).length;

            const daysUntil = (iso: string) => {
              const diff = Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
              if (!Number.isFinite(diff)) return null;
              return diff;
            };

            return (
              <motion.div
                key="fin-budgets"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-5"
              >
                {/* Executive Hero Strip */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <InteractiveTiltCard
                    maxTilt={4}
                    className="rounded-[24px] border border-black/8 dark:border-white/[0.07] bg-white/80 dark:bg-[#131823]/75 backdrop-blur-md p-5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="text-xs font-medium text-[#6B7280] dark:text-[#9BA3B0]">Monthly Budget Pool</div>
                      <AnimatedCounter
                        value={totalBudgeted}
                        symbol={sym}
                        className="block text-2xl font-bold tracking-tight truncate"
                      />
                      <div className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0] tabular-nums">
                        {formatMoney(totalSpentBudgeted, sym)} spent · {overBudgetCount > 0 ? `${overBudgetCount} over limit` : 'All on track'}
                      </div>
                    </div>
                    <AnimatedRingGauge
                      percent={overallBudgetPct}
                      size={74}
                      strokeWidth={7.5}
                      color={overallBudgetPct > 100 ? '#FF6B5B' : overallBudgetPct >= 80 ? '#F59E0B' : '#0AD167'}
                    />
                  </InteractiveTiltCard>

                  <InteractiveTiltCard
                    maxTilt={4}
                    spotlightColor={safeRemaining < 0 ? 'rgba(255,107,91,0.18)' : 'rgba(10,209,103,0.16)'}
                    className="rounded-[24px] border border-black/8 dark:border-white/[0.07] bg-white/80 dark:bg-[#131823]/75 backdrop-blur-md p-5 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#6B7280] dark:text-[#9BA3B0]">
                        {safeRemaining >= 0 ? 'Safe to Spend' : 'Over Budget By'}
                      </span>
                      <span
                        className={`text-[10.5px] font-bold ${
                          safeRemaining >= 0 ? 'text-[#078E45] dark:text-[#44F295]' : 'text-[#FF6B5B]'
                        }`}
                      >
                        {safeRemaining >= 0 ? 'Available' : 'Exceeds Limit'}
                      </span>
                    </div>
                    <AnimatedCounter
                      value={Math.abs(safeRemaining)}
                      symbol={sym}
                      className={`block text-2xl font-bold tracking-tight ${
                        safeRemaining >= 0 ? '' : 'text-[#FF6B5B]'
                      }`}
                    />
                    <div className="h-2 rounded-full bg-black/[0.07] dark:bg-white/[0.09] overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, overallBudgetPct)}%` }}
                        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full rounded-full"
                        style={{
                          backgroundColor: overallBudgetPct > 100 ? '#FF6B5B' : overallBudgetPct >= 80 ? '#F59E0B' : '#0AD167',
                        }}
                      />
                    </div>
                  </InteractiveTiltCard>

                  <InteractiveTiltCard
                    maxTilt={4}
                    spotlightColor="rgba(56,189,248,0.16)"
                    className="rounded-[24px] border border-black/8 dark:border-white/[0.07] bg-white/80 dark:bg-[#131823]/75 backdrop-blur-md p-5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="text-xs font-medium text-[#6B7280] dark:text-[#9BA3B0]">Savings Goals Velocity</div>
                      <AnimatedCounter
                        value={totalGoalSaved}
                        symbol={sym}
                        className="block text-2xl font-bold tracking-tight truncate"
                      />
                      <div className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0] tabular-nums">
                        of {formatMoney(totalGoalTarget, sym)} · {fundedGoalsCount}/{store.goals.length} funded
                      </div>
                    </div>
                    <AnimatedRingGauge
                      percent={totalGoalPct}
                      size={74}
                      strokeWidth={7.5}
                      color="#38BDF8"
                    />
                  </InteractiveTiltCard>
                </div>

                {/* Main Split: Draggable Category Budgets + Interactive Savings Goals */}
                <div className="grid grid-cols-1 xl:grid-cols-[1.08fr_1fr] gap-5 items-start">
                  {/* LEFT: Category Budgets with Draggable Sliders & Spent Marker */}
                  <div className="rounded-[24px] border border-black/8 dark:border-white/[0.07] bg-white/80 dark:bg-[#131823]/75 backdrop-blur-md p-5 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2 className="text-base font-bold">Monthly Category Budgets</h2>
                        <p className="text-xs text-[#6B7280] dark:text-[#9BA3B0]">
                          Drag any slider to adjust limits — dark notch marks what you already spent. Click the amount to type exactly.
                        </p>
                      </div>

                      {/* Slider Scale Selector */}
                      <div className="flex items-center gap-1 rounded-xl bg-black/[0.05] dark:bg-white/[0.06] p-1 text-[10.5px] font-bold">
                        {[
                          { label: '25K', val: 25000 },
                          { label: '50K', val: 50000 },
                          { label: '150K', val: 150000 },
                          { label: '500K', val: 500000 },
                        ].map((s) => (
                          <button
                            key={s.label}
                            type="button"
                            onClick={() => setBudgetScaleMax(s.val)}
                            className={`px-2 py-1 rounded-lg transition-colors cursor-pointer ${
                              budgetScaleMax === s.val
                                ? 'bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] shadow-xs'
                                : 'text-[#525866] dark:text-[#9BA3B0] hover:text-[#14161A] dark:hover:text-white'
                            }`}
                          >
                            {s.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="divide-y divide-black/6 dark:divide-white/[0.06]">
                      {store.expenseCategories.map((cat) => {
                        const limit = store.budgets[cat] ?? 0;
                        const spent = analytics.monthTx
                          .filter((t) => t.type === 'expense' && t.category === cat)
                          .reduce((a, b) => a + b.amount, 0);
                        const over = limit > 0 && spent > limit;
                        const near = limit > 0 && !over && spent / limit >= 0.8;
                        const statusText = limit === 0 ? 'Unset' : over ? 'Over limit' : near ? 'Near limit' : 'On track';
                        const catColor = CATEGORY_COLORS[cat] ?? '#0AD167';
                        const sliderMax = Math.max(budgetScaleMax, Math.ceil((Math.max(limit, spent) * 1.25) / 1000) * 1000);
                        const step = sliderMax >= 250000 ? 1000 : sliderMax >= 50000 ? 500 : 250;

                        return (
                          <div key={cat} className="py-3.5 first:pt-1 last:pb-1 space-y-1.5">
                            <DraggableAmountSlider
                              label={cat}
                              value={limit}
                              min={0}
                              max={sliderMax}
                              step={step}
                              color={over ? '#FF6B5B' : near ? '#F59E0B' : catColor}
                              markerValue={spent}
                              markerLabel={`Spent so far: ${formatMoney(spent, sym)}`}
                              formatValue={(v) => (v === 0 ? 'No limit' : formatMoney(v, sym))}
                              sublabel={
                                <span className="flex items-center gap-1.5 text-[10.5px] text-[#6B7280] dark:text-[#9BA3B0] whitespace-nowrap">
                                  <span
                                    aria-hidden="true"
                                    className="h-2 w-2 rounded-sm shrink-0"
                                    style={{ backgroundColor: catColor }}
                                  />
                                  <span className="tabular-nums">{formatMoney(spent, sym)} spent</span>
                                  <span aria-hidden="true">·</span>
                                  <span
                                    className={
                                      over
                                        ? 'text-[#FF6B5B] font-semibold'
                                        : near
                                          ? 'text-amber-500 font-semibold'
                                          : 'text-[#6B7280] dark:text-[#9BA3B0]'
                                    }
                                  >
                                    {statusText}
                                  </span>
                                </span>
                              }
                              onChange={(nextLimit) =>
                                onUpdateStore({
                                  ...store,
                                  budgets: { ...store.budgets, [cat]: nextLimit },
                                })
                              }
                            />

                            {/* Quiet inline micro actions */}
                            <div className="flex items-center justify-between text-[10.5px] text-[#6B7280] dark:text-[#8E96A4]">
                              <div className="flex items-center gap-2.5">
                                {spent > 0 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateStore({
                                        ...store,
                                        budgets: { ...store.budgets, [cat]: Math.ceil(spent / 100) * 100 },
                                      })
                                    }
                                    className="hover:text-[var(--echo-accent)] font-medium cursor-pointer"
                                  >
                                    Match spent
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateStore({
                                      ...store,
                                      budgets: {
                                        ...store.budgets,
                                        [cat]: Math.round(((limit || 2000) * 1.2) / 100) * 100,
                                      },
                                    })
                                  }
                                  className="hover:text-[var(--echo-accent)] font-medium cursor-pointer"
                                >
                                  +20%
                                </button>
                                {limit > 0 && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onUpdateStore({
                                        ...store,
                                        budgets: { ...store.budgets, [cat]: 0 },
                                      })
                                    }
                                    className="hover:text-rose-400 font-medium cursor-pointer"
                                  >
                                    Clear
                                  </button>
                                )}
                              </div>
                              <span className="tabular-nums">
                                {limit > 0
                                  ? spent <= limit
                                    ? `${formatMoney(limit - spent, sym)} left`
                                    : `${formatMoney(spent - limit, sym)} over`
                                  : 'Drag to set'}
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Add custom category */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const trimmed = newCatName.trim();
                        if (!trimmed || store.expenseCategories.includes(trimmed)) return;
                        onUpdateStore({
                          ...store,
                          expenseCategories: [...store.expenseCategories, trimmed],
                          budgets: { ...store.budgets, [trimmed]: 5000 },
                        });
                        setNewCatName('');
                        onNotify(`Added category "${trimmed}".`);
                      }}
                      className="flex gap-2 pt-3 border-t border-black/8 dark:border-white/8"
                    >
                      <input
                        type="text"
                        value={newCatName}
                        onChange={(e) => setNewCatName(e.target.value)}
                        placeholder="Add custom expense category..."
                        className="flex-1 rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-xs focus:outline-none focus:border-[var(--echo-accent)]"
                      />
                      <button
                        type="submit"
                        className="rounded-xl bg-[var(--echo-accent)] hover:brightness-110 text-[var(--echo-accent-fg)] px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        Add Category
                      </button>
                    </form>
                  </div>

                  {/* RIGHT: Interactive Savings Goals with Draggable Progress & Target Sliders */}
                  <div className="space-y-4">
                    <div className="rounded-[24px] border border-black/8 dark:border-white/[0.07] bg-white/80 dark:bg-[#131823]/75 backdrop-blur-md p-5 space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <h2 className="text-base font-bold">Savings Goals</h2>
                          <p className="text-xs text-[#6B7280] dark:text-[#9BA3B0]">
                            Drag each slider to log savings live and watch the ring fill.
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#6B7280] dark:text-[#9BA3B0] tabular-nums">
                          {fundedGoalsCount}/{store.goals.length} Funded
                        </span>
                      </div>

                      <div className="space-y-4">
                        {store.goals.length === 0 ? (
                          <div className="py-10 text-center text-xs text-[#6B7280] dark:text-[#9BA3B0]">
                            No savings goals yet. Create your first goal below using the draggable target slider.
                          </div>
                        ) : (
                          store.goals.map((g) => {
                            const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
                            const funded = g.targetAmount > 0 && g.currentAmount >= g.targetAmount;
                            const dLeft = daysUntil(g.deadline);
                            const isTargetOpen = expandedGoalTargetId === g.id;
                            const step = g.targetAmount >= 500000 ? 5000 : g.targetAmount >= 100000 ? 1000 : 500;
                            const remaining = Math.max(0, g.targetAmount - g.currentAmount);

                            return (
                              <motion.div
                                key={g.id}
                                layout
                                className="rounded-2xl bg-black/[0.025] dark:bg-white/[0.035] border border-black/6 dark:border-white/[0.06] p-4 space-y-3"
                              >
                                <div className="flex items-start justify-between gap-3">
                                  <div className="space-y-0.5 min-w-0">
                                    <div className="flex items-center gap-2">
                                      <h3 className="text-sm font-bold truncate">{g.name}</h3>
                                      {funded && (
                                        <span className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[#078E45] dark:text-[#44F295] shrink-0">
                                          <CheckCircle2 className="h-3.5 w-3.5" /> Funded
                                        </span>
                                      )}
                                    </div>
                                    <div className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0] tabular-nums">
                                      Target {formatMoney(g.targetAmount, sym)} · {g.deadline}
                                      {dLeft !== null && !funded
                                        ? dLeft >= 0
                                          ? ` · ${dLeft}d left`
                                          : ' · Past due'
                                        : ''}
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 shrink-0">
                                    <AnimatedRingGauge
                                      percent={pct}
                                      size={52}
                                      strokeWidth={6}
                                      color={funded ? '#0AD167' : g.color}
                                    />
                                    <button
                                      type="button"
                                      aria-label={`Delete ${g.name}`}
                                      onClick={() =>
                                        onUpdateStore({ ...store, goals: store.goals.filter((x) => x.id !== g.id) })
                                      }
                                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {/* Draggable Saved Progress Slider */}
                                <DraggableAmountSlider
                                  label="Saved so far"
                                  value={g.currentAmount}
                                  min={0}
                                  max={Math.max(step, g.targetAmount)}
                                  step={step}
                                  color={funded ? '#0AD167' : g.color}
                                  formatValue={(v) => formatMoney(v, sym)}
                                  compact
                                  onChange={(nextVal) =>
                                    onUpdateStore({
                                      ...store,
                                      goals: store.goals.map((x) =>
                                        x.id === g.id ? { ...x, currentAmount: nextVal } : x
                                      ),
                                    })
                                  }
                                />

                                {/* Quick Boosts + Target Slider Toggle */}
                                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {[1000, 5000, 10000].map((amt) => (
                                      <button
                                        key={amt}
                                        type="button"
                                        onClick={() =>
                                          onUpdateStore({
                                            ...store,
                                            goals: store.goals.map((x) =>
                                              x.id === g.id ? { ...x, currentAmount: x.currentAmount + amt } : x
                                            ),
                                          })
                                        }
                                        className="px-2.5 py-1 rounded-lg bg-black/[0.045] dark:bg-white/[0.07] hover:bg-[var(--echo-accent)]/20 hover:text-[var(--echo-accent)] text-[10.5px] font-semibold tabular-nums transition-colors cursor-pointer"
                                      >
                                        +{amt >= 1000 ? `${amt / 1000}K` : amt}
                                      </button>
                                    ))}
                                    {!funded && (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          onUpdateStore({
                                            ...store,
                                            goals: store.goals.map((x) =>
                                              x.id === g.id ? { ...x, currentAmount: x.targetAmount } : x
                                            ),
                                          })
                                        }
                                        className="px-2.5 py-1 rounded-lg bg-[#0AD167]/15 text-[#078E45] dark:text-[#44F295] hover:bg-[#0AD167]/25 text-[10.5px] font-bold cursor-pointer"
                                      >
                                        Complete
                                      </button>
                                    )}
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => setExpandedGoalTargetId(isTargetOpen ? null : g.id)}
                                    className="text-[10.5px] font-semibold text-[#6B7280] dark:text-[#9BA3B0] hover:text-[var(--echo-accent)] cursor-pointer"
                                  >
                                    {isTargetOpen ? 'Hide target' : remaining > 0 ? `${formatMoney(remaining, sym)} to go · Edit target` : 'Edit target'}
                                  </button>
                                </div>

                                {/* Optional Draggable Target Editor */}
                                <AnimatePresence>
                                  {isTargetOpen && (
                                    <motion.div
                                      initial={{ opacity: 0, height: 0 }}
                                      animate={{ opacity: 1, height: 'auto' }}
                                      exit={{ opacity: 0, height: 0 }}
                                      className="overflow-hidden pt-2 border-t border-black/8 dark:border-white/[0.07]"
                                    >
                                      <DraggableAmountSlider
                                        label="Goal target amount"
                                        value={g.targetAmount}
                                        min={1000}
                                        max={Math.max(500000, Math.ceil((g.targetAmount * 1.5) / 10000) * 10000)}
                                        step={1000}
                                        color="#38BDF8"
                                        compact
                                        formatValue={(v) => formatMoney(v, sym)}
                                        onChange={(nextTarget) =>
                                          onUpdateStore({
                                            ...store,
                                            goals: store.goals.map((x) =>
                                              x.id === g.id ? { ...x, targetAmount: nextTarget } : x
                                            ),
                                          })
                                        }
                                      />
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </motion.div>
                            );
                          })
                        )}
                      </div>
                    </div>

                    {/* New Goal Composer with Draggable Target Slider */}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!newGoalName.trim() || newGoalTarget <= 0) {
                          onNotify('Enter a goal name and pick a target amount.');
                          return;
                        }
                        const palette = ['#0AD167', '#38BDF8', '#A78BFA', '#F59E0B', '#EC4899'];
                        onUpdateStore({
                          ...store,
                          goals: [
                            ...store.goals,
                            {
                              id: `goal-${Date.now()}`,
                              name: newGoalName.trim(),
                              targetAmount: newGoalTarget,
                              currentAmount: 0,
                              deadline: newGoalDeadline,
                              color: palette[store.goals.length % palette.length],
                            },
                          ],
                        });
                        setNewGoalName('');
                        setNewGoalTarget(50000);
                        onNotify(`Created savings goal "${newGoalName.trim()}".`);
                      }}
                      className="rounded-[24px] border border-black/8 dark:border-white/[0.07] bg-white/80 dark:bg-[#131823]/75 backdrop-blur-md p-5 space-y-4"
                    >
                      <h3 className="text-sm font-bold flex items-center gap-2">
                        <Target className="h-4 w-4 text-[var(--echo-accent)]" />
                        <span>Create New Savings Goal</span>
                      </h3>

                      <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px] gap-2.5">
                        <input
                          type="text"
                          value={newGoalName}
                          onChange={(e) => setNewGoalName(e.target.value)}
                          placeholder="Goal name (e.g., Umrah 2027, Laptop, Emergency)..."
                          className="rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-xs focus:outline-none focus:border-[var(--echo-accent)]"
                        />
                        <input
                          type="date"
                          value={newGoalDeadline}
                          onChange={(e) => setNewGoalDeadline(e.target.value)}
                          className="rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-2.5 py-2 text-xs"
                        />
                      </div>

                      <DraggableAmountSlider
                        label="Target Amount"
                        value={newGoalTarget}
                        min={5000}
                        max={1000000}
                        step={5000}
                        color="#0AD167"
                        formatValue={(v) => formatMoney(v, sym)}
                        presets={[
                          { label: '25K', value: 25000 },
                          { label: '50K', value: 50000 },
                          { label: '100K', value: 100000 },
                          { label: '250K', value: 250000 },
                          { label: '500K', value: 500000 },
                        ]}
                        onChange={setNewGoalTarget}
                      />

                      <button
                        type="submit"
                        className="w-full py-2.5 rounded-xl bg-[var(--echo-accent)] hover:brightness-110 text-[var(--echo-accent-fg)] text-xs font-bold cursor-pointer transition-all active:scale-[0.99]"
                      >
                        Add Savings Goal
                      </button>
                    </form>
                  </div>
                </div>
              </motion.div>
            );
          })()}

          {/* ─── ANALYSIS & CALCULATORS TAB (Interactive Draggable Sliders) ─── */}
          {activeTab === 'analysis' && (
            <motion.div
              key="fin-analysis"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-5"
            >
              <InteractiveTiltCard maxTilt={2.5} className="rounded-[24px] border border-black/8 dark:border-white/[0.07] bg-white/80 dark:bg-[#131823]/75 backdrop-blur-md p-5 space-y-4">
                <div>
                  <h2 className="text-base font-bold flex items-center gap-2"><Landmark className="h-4 w-4 text-[#0AD167]" /> Loan / EMI Calculator (PMT)</h2>
                  <p className="text-xs text-[#6B7280] dark:text-[#9BA3B0]">Drag sliders or click any figure to type · <code>=EMI(principal, rate, months)</code></p>
                </div>
                <div className="space-y-3">
                  <DraggableAmountSlider
                    label="Principal Amount"
                    value={loanPrincipal}
                    min={10000}
                    max={5000000}
                    step={10000}
                    color="#0AD167"
                    formatValue={(v) => formatMoney(v, sym)}
                    presets={[
                      { label: '100K', value: 100000 },
                      { label: '500K', value: 500000 },
                      { label: '1M', value: 1000000 },
                      { label: '2.5M', value: 2500000 },
                    ]}
                    onChange={setLoanPrincipal}
                  />
                  <DraggableAmountSlider
                    label="Annual Interest Rate"
                    value={loanRatePct}
                    min={0}
                    max={30}
                    step={0.25}
                    color="#F59E0B"
                    formatValue={(v) => `${v.toFixed(2)}%`}
                    onChange={setLoanRatePct}
                  />
                  <DraggableAmountSlider
                    label="Repayment Tenure"
                    value={loanMonths}
                    min={6}
                    max={240}
                    step={6}
                    color="#38BDF8"
                    formatValue={(v) => `${v} mo (${(v / 12).toFixed(1)} yrs)`}
                    onChange={setLoanMonths}
                  />
                </div>
                <div className="grid grid-cols-3 gap-3 rounded-2xl bg-[#0AD167]/[0.08] border border-[#0AD167]/25 p-4 text-center">
                  <div>
                    <div className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0]">Monthly EMI</div>
                    <AnimatedCounter value={monthlyEmi} symbol={sym} className="block text-base font-bold text-[#0AD167]" />
                  </div>
                  <div>
                    <div className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0]">Total Interest</div>
                    <AnimatedCounter value={totalLoanInterest} symbol={sym} className="block text-base font-bold text-amber-500" />
                  </div>
                  <div>
                    <div className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0]">Total Payable</div>
                    <AnimatedCounter value={totalLoanPayable} symbol={sym} className="block text-base font-bold" />
                  </div>
                </div>
              </InteractiveTiltCard>

              <InteractiveTiltCard maxTilt={2.5} className="rounded-[24px] border border-black/8 dark:border-white/[0.07] bg-white/80 dark:bg-[#131823]/75 backdrop-blur-md p-5 space-y-4">
                <div>
                  <h2 className="text-base font-bold flex items-center gap-2"><TrendingUp className="h-4 w-4 text-sky-400" /> Compound / SIP Growth (FV)</h2>
                  <p className="text-xs text-[#6B7280] dark:text-[#9BA3B0]">Drag sliders to forecast compounding · <code>=SIP(monthly, rate, years)</code></p>
                </div>
                <div className="space-y-2.5">
                  <DraggableAmountSlider
                    label="Initial Lump Sum"
                    value={sipInitial}
                    min={0}
                    max={1000000}
                    step={5000}
                    color="#38BDF8"
                    formatValue={(v) => formatMoney(v, sym)}
                    onChange={setSipInitial}
                  />
                  <DraggableAmountSlider
                    label="Monthly Deposit"
                    value={sipMonthly}
                    min={0}
                    max={150000}
                    step={1000}
                    color="#0AD167"
                    formatValue={(v) => formatMoney(v, sym)}
                    onChange={setSipMonthly}
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <DraggableAmountSlider
                      label="Expected Return"
                      value={sipReturnPct}
                      min={0}
                      max={25}
                      step={0.5}
                      color="#A78BFA"
                      formatValue={(v) => `${v.toFixed(1)}%`}
                      onChange={setSipReturnPct}
                    />
                    <DraggableAmountSlider
                      label="Horizon"
                      value={sipYears}
                      min={1}
                      max={35}
                      step={1}
                      color="#F59E0B"
                      formatValue={(v) => `${v} yrs`}
                      onChange={setSipYears}
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 rounded-2xl bg-sky-500/[0.08] border border-sky-500/25 p-4 text-center">
                  <div>
                    <div className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0]">Future Value</div>
                    <AnimatedCounter value={sipFutureVal} symbol={sym} className="block text-base font-bold text-sky-400" />
                  </div>
                  <div>
                    <div className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0]">Invested</div>
                    <AnimatedCounter value={sipInvested} symbol={sym} className="block text-base font-bold" />
                  </div>
                  <div>
                    <div className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0]">Est. Profit</div>
                    <AnimatedCounter value={sipProfit} symbol={sym} className="block text-base font-bold text-[#0AD167]" />
                  </div>
                </div>
              </InteractiveTiltCard>

              <InteractiveTiltCard maxTilt={2.5} className="rounded-[24px] border border-black/8 dark:border-white/[0.07] bg-white/80 dark:bg-[#131823]/75 backdrop-blur-md p-5 space-y-4">
                <h2 className="text-base font-bold flex items-center gap-2"><PieChart className="h-4 w-4 text-amber-400" /> Emergency Fund Target</h2>
                <div className="space-y-3">
                  <DraggableAmountSlider
                    label="Monthly Essentials"
                    value={efMonthlyExpense}
                    min={5000}
                    max={250000}
                    step={2500}
                    color="#F59E0B"
                    formatValue={(v) => formatMoney(v, sym)}
                    onChange={setEfMonthlyExpense}
                  />
                  <DraggableAmountSlider
                    label="Safety Runway"
                    value={efMonthsTarget}
                    min={1}
                    max={24}
                    step={1}
                    color="#0AD167"
                    formatValue={(v) => `${v} months`}
                    presets={[
                      { label: '3 mo', value: 3 },
                      { label: '6 mo', value: 6 },
                      { label: '9 mo', value: 9 },
                      { label: '12 mo', value: 12 },
                    ]}
                    onChange={setEfMonthsTarget}
                  />
                </div>
                <div className="rounded-2xl border border-amber-500/25 bg-amber-500/[0.08] p-4 flex items-center justify-between">
                  <span className="text-xs text-[#525866] dark:text-slate-300">Recommended Reserve</span>
                  <AnimatedCounter value={efTargetTotal} symbol={sym} className="text-xl font-bold text-amber-500" />
                </div>
              </InteractiveTiltCard>

              <InteractiveTiltCard maxTilt={2.5} className="rounded-[24px] border border-black/8 dark:border-white/[0.07] bg-white/80 dark:bg-[#131823]/75 backdrop-blur-md p-5 space-y-4">
                <h2 className="text-base font-bold flex items-center gap-2"><FileSpreadsheet className="h-4 w-4 text-[#0AD167]" /> 50 / 30 / 20 Guideline</h2>
                <p className="text-xs text-[#6B7280] dark:text-[#9BA3B0]">
                  Based on {formatMoney(analytics.totalIncome, sym)} monthly income ({formatMonthLabel(selectedMonth)})
                </p>
                <div className="space-y-3 text-xs">
                  {[
                    { label: 'Needs (50%) — Rent, Food, Bills', pct: 0.5, color: '#38BDF8' },
                    { label: 'Wants (30%) — Dining, Lifestyle', pct: 0.3, color: '#F59E0B' },
                    { label: 'Savings & Charity (20%)', pct: 0.2, color: '#0AD167' },
                  ].map((b) => (
                    <div key={b.label} className="space-y-1.5">
                      <div className="flex justify-between">
                        <span className="font-medium">{b.label}</span>
                        <span className="font-bold tabular-nums">{formatMoney(analytics.totalIncome * b.pct, sym)}</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-black/8 dark:bg-white/10 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${b.pct * 100}%` }}
                          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full rounded-full"
                          style={{ backgroundColor: b.color }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </InteractiveTiltCard>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* ─── MODAL: Add / Edit Bank Account, Card or Wallet ─── */}
      <AnimatePresence>
        {accountModal.open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setAccountModal({ open: false, editingId: null })}
          >
            <motion.form
              initial={{ scale: 0.94, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveAccount}
              className="w-full max-w-md rounded-3xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#141923] p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">
                  {accountModal.editingId ? 'Edit Bank / Wallet / Card' : 'Add Bank / Wallet / Card'}
                </h3>
                <button type="button" onClick={() => setAccountModal({ open: false, editingId: null })} className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <label className="col-span-2 space-y-1">
                  <span className="text-slate-400">Name (e.g., BRAC Bank, Cash Wallet, bKash)</span>
                  <input required type="text" value={accForm.name} onChange={(e) => setAccForm({ ...accForm, name: e.target.value })} placeholder="Account / Wallet Name" className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Type</span>
                  <select value={accForm.type} onChange={(e) => setAccForm({ ...accForm, type: e.target.value as FinanceAccount['type'] })} className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#191E1C] px-3 py-2">
                    <option value="bank">Bank Account</option>
                    <option value="cash">Cash Wallet</option>
                    <option value="mobile">Mobile (bKash/Nagad)</option>
                    <option value="credit">Credit / Debit Card</option>
                    <option value="savings">Savings Vault</option>
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Opening Balance ({sym.trim()})</span>
                  <input type="number" step="0.01" value={accForm.openingBalance} onChange={(e) => setAccForm({ ...accForm, openingBalance: e.target.value })} className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 font-bold tabular-nums" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Last 4 Digits</span>
                  <input maxLength={4} value={accForm.last4} onChange={(e) => setAccForm({ ...accForm, last4: e.target.value })} className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 font-mono" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Expiry (e.g. 02/30)</span>
                  <input value={accForm.expiry} onChange={(e) => setAccForm({ ...accForm, expiry: e.target.value })} className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 font-mono" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Card Holder</span>
                  <input value={accForm.holderName} onChange={(e) => setAccForm({ ...accForm, holderName: e.target.value })} className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2" />
                </label>
                <label className="space-y-1">
                  <span className="text-slate-400">Badge / Tier</span>
                  <input value={accForm.tier} onChange={(e) => setAccForm({ ...accForm, tier: e.target.value })} placeholder="Premium / Debit" className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2" />
                </label>
                <label className="col-span-2 space-y-1">
                  <span className="text-slate-400">Wallet Currency (Multi-Currency Net Worth)</span>
                  <select value={accForm.currencyCode} onChange={(e) => setAccForm({ ...accForm, currencyCode: e.target.value })} className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#191E1C] px-3 py-2">
                    {CURRENCY_PRESETS.map((c) => (
                      <option key={c.code} value={c.code}>{c.symbol.trim()} {c.code} — {c.label}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs text-slate-400">Card Theme</div>
                <div className="grid grid-cols-3 gap-2">
                  {CARD_THEME_OPTIONS.map((t) => (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => setAccForm({ ...accForm, cardTheme: t.key })}
                      className={`h-10 rounded-xl text-[10px] font-bold border-2 cursor-pointer transition-transform hover:scale-105 ${t.className} ${
                        accForm.cardTheme === t.key ? 'border-[#0AD167]' : 'border-transparent'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button type="button" onClick={() => setAccountModal({ open: false, editingId: null })} className="rounded-full px-4 py-2 text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer">Cancel</button>
                <button type="submit" className="rounded-full bg-[#0AD167] hover:bg-[#12E673] text-[#051F11] px-5 py-2 text-xs font-bold cursor-pointer">
                  {accountModal.editingId ? 'Save Changes' : 'Create Account'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── MODAL: Deposit / Transfer / Withdraw ─── */}
      <AnimatePresence>
        {moneyModal.open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setMoneyModal({ open: false, mode: 'deposit' })}
          >
            <motion.form
              initial={{ scale: 0.94, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSubmitMoneyModal}
              className="w-full max-w-sm rounded-3xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#141923] p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold capitalize">{moneyModal.mode}</h3>
                <button type="button" onClick={() => setMoneyModal({ open: false, mode: 'deposit' })} className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] p-1 text-[11px] font-bold">
                {(['deposit', 'withdraw', 'transfer'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMoneyModal({ open: true, mode: m })}
                    className={`rounded-lg py-1.5 capitalize cursor-pointer ${moneyModal.mode === m ? 'bg-[#0AD167] text-[#051F11]' : 'text-slate-500'}`}
                  >
                    {m}
                  </button>
                ))}
              </div>

              <div className="space-y-3 text-xs">
                <div className="space-y-2">
                  <DraggableAmountSlider
                    label={`Amount (${sym.trim()})`}
                    value={Number(moneyAmount) || 0}
                    min={0}
                    max={Math.max(
                      50000,
                      moneyModal.mode !== 'deposit'
                        ? Math.max(50000, Math.ceil((analytics.accountBalances[moneyFromAcc] ?? 0) / 1000) * 1000)
                        : 100000
                    )}
                    step={500}
                    color="#0AD167"
                    formatValue={(v) => formatMoney(v, sym)}
                    presets={[
                      { label: '1K', value: 1000 },
                      { label: '5K', value: 5000 },
                      { label: '10K', value: 10000 },
                      { label: '25K', value: 25000 },
                      { label: '50K', value: 50000 },
                    ]}
                    onChange={(v) => setMoneyAmount(String(v))}
                  />
                  <input
                    required
                    type="text"
                    inputMode="decimal"
                    value={moneyAmount}
                    onChange={(e) => setMoneyAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                    placeholder="Or type exact amount..."
                    className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-base font-bold tabular-nums focus:outline-none focus:border-[var(--echo-accent)]"
                  />
                </div>

                <label className="block space-y-1">
                  <span className="text-slate-400">{moneyModal.mode === 'deposit' ? 'To Wallet / Bank' : 'From Wallet / Bank'}</span>
                  <select value={moneyFromAcc} onChange={(e) => setMoneyFromAcc(e.target.value)} className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#191E1C] px-3 py-2">
                    {store.accounts.map((a) => (
                      <option key={a.id} value={a.id}>{a.name} ({formatMoney(analytics.accountBalances[a.id] ?? 0, sym)})</option>
                    ))}
                  </select>
                </label>

                {moneyModal.mode === 'transfer' ? (
                  <label className="block space-y-1">
                    <span className="text-slate-400">To Wallet / Bank</span>
                    <select value={moneyToAcc} onChange={(e) => setMoneyToAcc(e.target.value)} className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#191E1C] px-3 py-2">
                      {store.accounts.map((a) => (
                        <option key={a.id} value={a.id}>{a.name} ({formatMoney(analytics.accountBalances[a.id] ?? 0, sym)})</option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <label className="block space-y-1">
                    <span className="text-slate-400">Category</span>
                    <select value={moneyCategory} onChange={(e) => setMoneyCategory(e.target.value)} className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#191E1C] px-3 py-2">
                      {(moneyModal.mode === 'deposit' ? store.incomeCategories : store.expenseCategories).map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                )}

                <label className="block space-y-1">
                  <span className="text-slate-400">Note / Description</span>
                  <input value={moneyDesc} onChange={(e) => setMoneyDesc(e.target.value)} placeholder="Optional memo..." className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2" />
                </label>
              </div>

              <button type="submit" className="w-full rounded-full bg-[#0AD167] hover:bg-[#12E673] text-[#051F11] py-2.5 text-xs font-bold cursor-pointer">
                Confirm {moneyModal.mode}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─── MODAL: Add / Edit Monthly Bill ─── */}
      <AnimatePresence>
        {billModal.open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setBillModal({ open: false, editingId: null })}
          >
            <motion.form
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSaveBill}
              className="w-full max-w-sm rounded-3xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#141923] p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold">{billModal.editingId ? 'Edit Monthly Bill' : 'Add Monthly Bill'}</h3>
                <button type="button" onClick={() => setBillModal({ open: false, editingId: null })} className="p-1 rounded-full hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="space-y-3 text-xs">
                <label className="block space-y-1">
                  <span className="text-slate-400">Bill Name</span>
                  <input required value={billForm.name} onChange={(e) => setBillForm({ ...billForm, name: e.target.value })} placeholder="Rent, Internet, Netflix..." className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2" />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-slate-400">Amount</span>
                    <input required type="number" min="0.01" step="0.01" value={billForm.amount} onChange={(e) => setBillForm({ ...billForm, amount: e.target.value })} className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 tabular-nums" />
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400">Due Date</span>
                    <input type="date" value={billForm.dueDate} onChange={(e) => setBillForm({ ...billForm, dueDate: e.target.value })} className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2" />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="text-slate-400">Status</span>
                    <select value={billForm.status} onChange={(e) => setBillForm({ ...billForm, status: e.target.value as BillStatus })} className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#191E1C] px-3 py-2">
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                      <option value="overdue">Overdue</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400">Category</span>
                    <select value={billForm.category} onChange={(e) => setBillForm({ ...billForm, category: e.target.value })} className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#191E1C] px-3 py-2">
                      {store.expenseCategories.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </label>
                </div>
              </div>
              <button type="submit" className="w-full rounded-full bg-[#0AD167] hover:bg-[#12E673] text-[#051F11] py-2.5 text-xs font-bold cursor-pointer">
                {billModal.editingId ? 'Save Bill' : 'Add Bill'}
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Excel & PDF Import Studio Modal */}
      <FinanceImportModal
        open={showImport}
        onClose={() => setShowImport(false)}
        accounts={store.accounts}
        currencySymbol={sym}
        onCommitImport={handleCommitImport}
        onNotify={onNotify}
      />
    </div>
  );
}
