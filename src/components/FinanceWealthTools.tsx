import { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Camera,
  CheckCircle2,
  Coins,
  Download,
  ExternalLink,
  Globe,
  HandCoins,
  Image as ImageIcon,
  Landmark,
  Moon,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  Scale,
  Search,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  CURRENCY_PRESETS,
  formatMoney,
  type DebtEntry,
  type FinanceStore,
  type FinanceTransaction,
  type RecurringRule,
  type SplitBillEntry,
  type SplitParticipant,
  type SubscriptionItem,
  type TransactionType,
  type ZakatCharityLog,
} from '../lib/financeStore';
import {
  RAMADAN_STORAGE_KEY,
  RAUDATUL_SADAQAH_URL,
  type RamadanDayLog,
  type RamadanStore,
} from '../lib/ramadanPlanner';
import {
  AnimatedCounter,
  DraggableAmountSlider,
  InteractiveTiltCard,
} from './FinanceMotionPrimitives';

export type WealthToolId =
  | 'zakat'
  | 'recurring'
  | 'debts'
  | 'subscriptions'
  | 'currency'
  | 'receipts'
  | 'forecast'
  | 'splits';

interface FinanceWealthToolsProps {
  store: FinanceStore;
  accountBalances: Record<string, number>;
  monthlyIncome: number;
  monthlyExpense: number;
  initialTool?: WealthToolId;
  onUpdateStore: (next: FinanceStore) => void;
  onNotify: (msg: string) => void;
}

const GOLD_NISAB_GRAMS = 87.48;
const SILVER_NISAB_GRAMS = 612.36;

function syncSadaqahToRamadan(date: string, amount: number, label: string): boolean {
  try {
    const raw = window.localStorage.getItem(RAMADAN_STORAGE_KEY);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as RamadanStore;
    if (!parsed || typeof parsed !== 'object') return false;
    const days = parsed.days && typeof parsed.days === 'object' ? { ...parsed.days } : {};
    const existing: RamadanDayLog = days[date] ?? {
      fastStatus: 'none',
      taraweeh: 0,
      tahajjud: false,
      duha: false,
      witr: false,
      quranPages: 0,
      quranMinutes: 0,
      quranSurahNote: '',
      sadaqahDone: false,
      sadaqahAmount: 0,
      sadaqahNote: '',
      deeds: {},
      duaNote: '',
      reflection: '',
    };
    const nextNote = existing.sadaqahNote
      ? `${existing.sadaqahNote} · ${label}`
      : label;
    days[date] = {
      ...existing,
      sadaqahDone: true,
      sadaqahAmount: Math.round(((existing.sadaqahAmount || 0) + amount) * 100) / 100,
      sadaqahNote: nextNote.slice(0, 200),
    };
    window.localStorage.setItem(RAMADAN_STORAGE_KEY, JSON.stringify({ ...parsed, days }));
    return true;
  } catch {
    return false;
  }
}

async function compressReceiptFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
  return new Promise<string>((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const maxW = 960;
      const scale = img.width > maxW ? maxW / img.width : 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.68));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function daysFromToday(iso: string): number {
  const target = new Date(`${iso}T00:00:00`).getTime();
  const today = new Date();
  const base = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
  if (!Number.isFinite(target)) return 999;
  return Math.round((target - base) / 86400000);
}

export function FinanceWealthTools({
  store,
  accountBalances,
  monthlyIncome,
  monthlyExpense,
  initialTool = 'zakat',
  onUpdateStore,
  onNotify,
}: FinanceWealthToolsProps) {
  const [tool, setTool] = useState<WealthToolId>(initialTool);
  const sym = store.currencySymbol;
  const todayIso = new Date().toISOString().slice(0, 10);
  const currentMonthKey = todayIso.slice(0, 7);

  // ── 1. Zakat & Sadaqah state ──
  const [goldAssetsVal, setGoldAssetsVal] = useState(0);
  const [investAssetsVal, setInvestAssetsVal] = useState(0);
  const [charityKind, setCharityKind] = useState<'zakat' | 'sadaqah' | 'fitrah'>('sadaqah');
  const [charityAmt, setCharityAmt] = useState('1000');
  const [charityRecipient, setCharityRecipient] = useState('Raudatul Quran');
  const [charityNote, setCharityNote] = useState('');
  const [logToLedger, setLogToLedger] = useState(true);
  const [syncRamadan, setSyncRamadan] = useState(true);

  // ── 2. Recurring Rules state ──
  const [recName, setRecName] = useState('');
  const [recType, setRecType] = useState<TransactionType>('expense');
  const [recAmount, setRecAmount] = useState('15000');
  const [recDay, setRecDay] = useState(1);
  const [recCat, setRecCat] = useState('Housing');
  const [recAcc, setRecAcc] = useState(store.accounts[0]?.id ?? 'acc-bank');

  // ── 3. Debt / Loan / IOU state ──
  const [debtPerson, setDebtPerson] = useState('');
  const [debtDir, setDebtDir] = useState<'owed_to_me' | 'i_owe'>('owed_to_me');
  const [debtTotal, setDebtTotal] = useState('10000');
  const [debtDue, setDebtDue] = useState(todayIso);
  const [debtNote, setDebtNote] = useState('');
  const [debtPayoffMonths, setDebtPayoffMonths] = useState(6);

  // ── 4. Subscriptions state ──
  const [subName, setSubName] = useState('');
  const [subAmount, setSubAmount] = useState('1200');
  const [subCycle, setSubCycle] = useState<'monthly' | 'quarterly' | 'yearly'>('monthly');
  const [subNext, setSubNext] = useState(todayIso);

  // ── 6. Receipt Vault state ──
  const [receiptSearch, setReceiptSearch] = useState('');
  const [receiptTargetTxId, setReceiptTargetTxId] = useState('');
  const [lightboxReceipt, setLightboxReceipt] = useState<{
    tx: FinanceTransaction;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── 7. 12-Month Forecast what-if sliders ──
  const baseSalary = (store.monthlySalary ?? 0) > 0 ? (store.monthlySalary ?? 0) : monthlyIncome;
  const [fcIncomeBoost, setFcIncomeBoost] = useState(0);
  const [fcExpenseTrim, setFcExpenseTrim] = useState(0);
  const [fcReturnPct, setFcReturnPct] = useState(6);

  // ── 8. Split Bills state ──
  const [splitTitle, setSplitTitle] = useState('');
  const [splitTotal, setSplitTotal] = useState('2400');
  const [splitParticipantsText, setSplitParticipantsText] = useState('Me, Tariq, Rafiq');

  // Live computed wealth figures
  const totalWalletLiquid = useMemo(
    () => Object.values(accountBalances).reduce((a, b) => a + b, 0),
    [accountBalances]
  );

  const debts = store.debts ?? [];
  const totalOwedToMe = useMemo(
    () => debts.filter((d) => d.direction === 'owed_to_me').reduce((s, d) => s + Math.max(0, d.totalAmount - d.paidAmount), 0),
    [debts]
  );
  const totalIOwe = useMemo(
    () => debts.filter((d) => d.direction === 'i_owe').reduce((s, d) => s + Math.max(0, d.totalAmount - d.paidAmount), 0),
    [debts]
  );

  const nisabBasis = store.zakatNisabBasis ?? 'silver';
  const goldPrice = store.zakatGoldPricePerGram ?? 11500;
  const silverPrice = store.zakatSilverPricePerGram ?? 185;
  const nisabThreshold = nisabBasis === 'gold' ? GOLD_NISAB_GRAMS * goldPrice : SILVER_NISAB_GRAMS * silverPrice;
  const netZakatable = Math.max(0, totalWalletLiquid + goldAssetsVal + investAssetsVal + totalOwedToMe - totalIOwe);
  const zakatDue = netZakatable >= nisabThreshold ? Math.round(netZakatable * 0.025) : 0;
  const zakatLogs = store.zakatLogs ?? [];
  const totalZakatPaid = zakatLogs.reduce((s, l) => s + l.amount, 0);

  const recurringRules = store.recurringRules ?? [];
  const subscriptions = store.subscriptions ?? [];
  const splitBills = store.splitBills ?? [];
  const currencyRates = store.currencyRates ?? { BDT: 1, USD: 119.5, EUR: 129.8, GBP: 151.4, INR: 1.42, SAR: 31.85, AED: 32.54, MYR: 26.8 };

  const monthlySubBurn = useMemo(
    () =>
      subscriptions
        .filter((s) => s.active)
        .reduce((sum, s) => sum + (s.cycle === 'yearly' ? s.amount / 12 : s.cycle === 'quarterly' ? s.amount / 3 : s.amount), 0),
    [subscriptions]
  );
  const dueSoonSubs = useMemo(
    () => subscriptions.filter((s) => s.active && daysFromToday(s.nextRenewal) <= 7),
    [subscriptions]
  );

  const totalSplitOwedToMe = useMemo(
    () =>
      splitBills
        .filter((sb) => sb.paidByMe)
        .reduce((sum, sb) => sum + sb.participants.filter((p) => !p.settled).reduce((a, p) => a + p.share, 0), 0),
    [splitBills]
  );

  // Multi-currency converted net worth
  const multiCurrencyBreakdown = useMemo(() => {
    const baseRate = currencyRates[store.currencyCode] ?? 1;
    const rows = store.accounts.map((acc) => {
      const code = acc.currencyCode || store.currencyCode;
      const rawBal = accountBalances[acc.id] ?? acc.openingBalance;
      const walletRate = currencyRates[code] ?? 1;
      const converted = baseRate > 0 ? (rawBal * walletRate) / baseRate : rawBal;
      const preset = CURRENCY_PRESETS.find((c) => c.code === code);
      return { acc, code, symbol: preset?.symbol ?? `${code} `, rawBal, converted };
    });
    const convertedTotal = rows.reduce((s, r) => s + r.converted, 0);
    return { rows, convertedTotal };
  }, [store.accounts, store.currencyCode, accountBalances, currencyRates]);

  // Receipts gallery
  const receiptTransactions = useMemo(() => {
    const q = receiptSearch.trim().toLowerCase();
    return store.transactions
      .filter((t) => Boolean(t.receiptDataUrl))
      .filter((t) => !q || `${t.description} ${t.category} ${t.receiptName ?? ''}`.toLowerCase().includes(q))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [store.transactions, receiptSearch]);

  // 12-Month Net Worth & Cashflow Forecast
  const forecastSeries = useMemo(() => {
    const recurringInc = recurringRules.filter((r) => r.active && r.type === 'income').reduce((s, r) => s + r.amount, 0);
    const recurringExp = recurringRules.filter((r) => r.active && r.type === 'expense').reduce((s, r) => s + r.amount, 0);
    const projMonthlyIncome = Math.max(baseSalary, recurringInc) + fcIncomeBoost;
    const projMonthlyExpense = Math.max(0, Math.max(monthlyExpense, recurringExp + monthlySubBurn) - fcExpenseTrim);
    const monthlyNet = projMonthlyIncome - projMonthlyExpense;
    const monthlyRate = fcReturnPct / 100 / 12;

    const now = new Date();
    let balance = totalWalletLiquid;
    const points: Array<{ label: string; balance: number; monthlyNet: number; income: number; expense: number }> = [];
    for (let i = 1; i <= 12; i += 1) {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      balance = balance * (1 + monthlyRate) + monthlyNet;
      points.push({
        label: d.toLocaleDateString(undefined, { month: 'short' }),
        balance: Math.round(balance),
        monthlyNet: Math.round(monthlyNet),
        income: Math.round(projMonthlyIncome),
        expense: Math.round(projMonthlyExpense),
      });
    }
    return { points, projMonthlyIncome, projMonthlyExpense, monthlyNet, yearEndBalance: points[11]?.balance ?? totalWalletLiquid };
  }, [baseSalary, recurringRules, monthlyExpense, monthlySubBurn, fcIncomeBoost, fcExpenseTrim, fcReturnPct, totalWalletLiquid]);

  const tools: Array<{ id: WealthToolId; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'zakat', label: 'Zakat & Sadaqah', icon: Moon },
    { id: 'recurring', label: 'Auto-Bills & Salary', icon: Repeat, badge: recurringRules.filter((r) => r.active && r.lastAppliedMonth !== currentMonthKey).length || undefined },
    { id: 'debts', label: 'Debts & IOUs', icon: HandCoins },
    { id: 'subscriptions', label: 'Subscriptions', icon: Bell, badge: dueSoonSubs.length || undefined },
    { id: 'currency', label: 'Multi-Currency', icon: Globe },
    { id: 'receipts', label: 'Receipt Vault', icon: Camera, badge: receiptTransactions.length || undefined },
    { id: 'forecast', label: '12-Mo Forecast', icon: TrendingUp },
    { id: 'splits', label: 'Split Bills', icon: Users },
  ];

  const handleLogCharity = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(charityAmt);
    if (!Number.isFinite(amt) || amt <= 0) {
      onNotify('Enter a positive charity amount.');
      return;
    }
    const label = `${charityKind.toUpperCase()}: ${charityRecipient.trim() || 'Charity'}`;
    const synced = syncRamadan ? syncSadaqahToRamadan(todayIso, amt, label) : false;
    const logEntry: ZakatCharityLog = {
      id: `zk-${Date.now()}`,
      date: todayIso,
      kind: charityKind,
      amount: amt,
      recipient: charityRecipient.trim() || 'Charity',
      note: charityNote.trim() || undefined,
      syncedToRamadan: synced,
    };
    const nextTx = logToLedger
      ? [
          {
            id: `tx-zk-${Date.now()}`,
            date: todayIso,
            description: `${charityKind === 'zakat' ? 'Zakat' : charityKind === 'fitrah' ? 'Fitrah' : 'Sadaqah'} → ${logEntry.recipient}`,
            amount: amt,
            type: 'expense' as const,
            category: 'Sadaqah & Charity',
            accountId: store.accounts[0]?.id ?? 'acc-bank',
            status: 'cleared' as const,
            note: charityNote.trim() || undefined,
            source: 'manual' as const,
            createdAt: Date.now(),
          },
          ...store.transactions,
        ]
      : store.transactions;

    onUpdateStore({
      ...store,
      zakatLogs: [logEntry, ...zakatLogs],
      transactions: nextTx,
    });
    setCharityNote('');
    onNotify(
      `Logged ${formatMoney(amt, sym)} ${charityKind}${synced ? ' & synced to Ramadan 2027 planner!' : '.'}`
    );
  };

  const handleApplyDueRecurring = () => {
    const due = recurringRules.filter((r) => r.active && r.lastAppliedMonth !== currentMonthKey);
    if (due.length === 0) {
      onNotify('All active recurring rules are already applied for this month.');
      return;
    }
    const createdTx: FinanceTransaction[] = due.map((r, i) => ({
      id: `tx-rec-${Date.now()}-${i}`,
      date: `${currentMonthKey}-${String(Math.min(28, Math.max(1, r.dayOfMonth))).padStart(2, '0')}`,
      description: `${r.name} (Auto-rule)`,
      amount: r.amount,
      type: r.type,
      category: r.category,
      accountId: r.accountId,
      toAccountId: r.toAccountId,
      status: 'cleared',
      source: 'manual',
      createdAt: Date.now() + i,
    }));
    onUpdateStore({
      ...store,
      transactions: [...createdTx, ...store.transactions],
      recurringRules: recurringRules.map((r) =>
        r.active && r.lastAppliedMonth !== currentMonthKey
          ? { ...r, lastAppliedMonth: currentMonthKey }
          : r
      ),
    });
    onNotify(`Auto-logged ${createdTx.length} recurring rule(s) for ${currentMonthKey}.`);
  };

  const handleReceiptAttach = async (file: File | undefined) => {
    if (!file) return;
    const targetId = receiptTargetTxId || store.transactions[0]?.id;
    if (!targetId) {
      onNotify('Create a transaction first before attaching a receipt photo.');
      return;
    }
    try {
      const compressed = await compressReceiptFile(file);
      onUpdateStore({
        ...store,
        transactions: store.transactions.map((t) =>
          t.id === targetId
            ? { ...t, receiptDataUrl: compressed, receiptName: file.name }
            : t
        ),
      });
      onNotify(`Saved compressed receipt "${file.name}" locally.`);
    } catch {
      onNotify('Could not process that image file.');
    }
  };

  return (
    <motion.div
      key="fin-wealth-hub"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-5"
    >
      {/* Clean EchoFlow Sub-Navigation Strip */}
      <div className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-black/8 dark:border-white/10 bg-white/65 dark:bg-[#131823]/70 backdrop-blur-md p-1.5">
        {tools.map((item) => {
          const Icon = item.icon;
          const active = tool === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTool(item.id)}
              className={`relative inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] shadow-xs'
                  : 'text-[#525866] dark:text-[#9BA3B0] hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.label}</span>
              {item.badge !== undefined && item.badge > 0 && (
                <span
                  className={`ml-0.5 rounded-full px-1.5 py-0 text-[10px] font-bold tabular-nums ${
                    active ? 'bg-black/20 text-current' : 'bg-amber-500/20 text-amber-600 dark:text-amber-300'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {/* ═══ 1. ZAKAT & SADAQAH CALCULATOR ═══ */}
        {tool === 'zakat' && (
          <motion.div
            key="wt-zakat"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="grid grid-cols-1 xl:grid-cols-[1.15fr_1fr] gap-5"
          >
            <div className="space-y-4">
              <InteractiveTiltCard
                maxTilt={2.5}
                spotlightColor="rgba(16,185,129,0.18)"
                className="rounded-[26px] border border-emerald-500/25 bg-gradient-to-br from-emerald-50/90 via-white/85 to-amber-50/60 dark:from-[#0C2119]/90 dark:via-[#121822]/88 dark:to-[#1E1A10]/80 backdrop-blur-md p-6 space-y-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                      <Moon className="h-3.5 w-3.5" />
                      <span>Zakat &amp; Sadaqah Calculator</span>
                    </div>
                    <AnimatedCounter
                      value={zakatDue}
                      symbol={sym}
                      className="block mt-1 text-3xl sm:text-4xl font-bold tracking-tight"
                    />
                    <div className="text-xs text-[#6B7280] dark:text-[#9BA3B0] mt-1">
                      {netZakatable >= nisabThreshold
                        ? 'Above Nisab threshold — 2.5% annual Zakat is due.'
                        : `${formatMoney(nisabThreshold - netZakatable, sym)} below Nisab threshold.`}
                    </div>
                  </div>

                  {/* Gold vs Silver Nisab Preset */}
                  <div className="flex items-center gap-1 rounded-xl bg-black/[0.05] dark:bg-white/[0.08] p-1 text-[11px] font-bold">
                    {([
                      { id: 'silver', label: 'Silver (612.36g)' },
                      { id: 'gold', label: 'Gold (87.48g)' },
                    ] as const).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => onUpdateStore({ ...store, zakatNisabBasis: b.id })}
                        className={`px-2.5 py-1 rounded-lg cursor-pointer transition-colors ${
                          nisabBasis === b.id
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'text-[#525866] dark:text-[#9BA3B0]'
                        }`}
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  {[
                    { label: 'Wallet Balances', value: formatMoney(totalWalletLiquid, sym, true), color: 'text-emerald-600 dark:text-emerald-400' },
                    { label: 'Receivables (+)', value: formatMoney(totalOwedToMe, sym, true), color: 'text-sky-500' },
                    { label: 'Debts Owed (−)', value: formatMoney(totalIOwe, sym, true), color: 'text-rose-500' },
                    { label: 'Nisab Limit', value: formatMoney(nisabThreshold, sym, true), color: 'text-amber-500' },
                  ].map((stat) => (
                    <div key={stat.label} className="rounded-2xl bg-black/[0.03] dark:bg-white/[0.05] p-3">
                      <div className="text-[10.5px] text-[#6B7280] dark:text-[#9BA3B0]">{stat.label}</div>
                      <div className={`font-bold text-sm tabular-nums mt-0.5 ${stat.color}`}>{stat.value}</div>
                    </div>
                  ))}
                </div>

                <div className="space-y-3 pt-2 border-t border-black/8 dark:border-white/8">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <DraggableAmountSlider
                      label={nisabBasis === 'gold' ? 'Gold price / gram' : 'Silver price / gram'}
                      value={nisabBasis === 'gold' ? goldPrice : silverPrice}
                      min={nisabBasis === 'gold' ? 5000 : 50}
                      max={nisabBasis === 'gold' ? 25000 : 1000}
                      step={nisabBasis === 'gold' ? 100 : 5}
                      color="#F59E0B"
                      compact
                      formatValue={(v) => formatMoney(v, sym)}
                      onChange={(v) =>
                        onUpdateStore(
                          nisabBasis === 'gold'
                            ? { ...store, zakatGoldPricePerGram: v }
                            : { ...store, zakatSilverPricePerGram: v }
                        )
                      }
                    />
                    <DraggableAmountSlider
                      label="Gold & Silver Owned"
                      value={goldAssetsVal}
                      min={0}
                      max={2000000}
                      step={5000}
                      color="#E5A235"
                      compact
                      formatValue={(v) => formatMoney(v, sym)}
                      onChange={setGoldAssetsVal}
                    />
                  </div>
                  <DraggableAmountSlider
                    label="Investments & Trade Inventory"
                    value={investAssetsVal}
                    min={0}
                    max={3000000}
                    step={5000}
                    color="#10B981"
                    compact
                    formatValue={(v) => formatMoney(v, sym)}
                    onChange={setInvestAssetsVal}
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/8 dark:border-white/8 text-xs">
                  <span className="font-semibold">
                    Net Zakatable Wealth: <strong className="tabular-nums text-emerald-600 dark:text-emerald-400">{formatMoney(netZakatable, sym)}</strong>
                  </span>
                  <a
                    href={RAUDATUL_SADAQAH_URL}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 font-bold transition-colors"
                  >
                    <span>Donate via Raudatul Quran</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </InteractiveTiltCard>
            </div>

            {/* Charity Payment Logger & History */}
            <div className="space-y-4">
              <form
                onSubmit={handleLogCharity}
                className="rounded-[24px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 backdrop-blur-md p-5 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <Scale className="h-4 w-4 text-emerald-500" />
                    <span>Log Zakat / Sadaqah / Fitrah</span>
                  </h3>
                  <span className="text-[11px] font-semibold text-emerald-500 tabular-nums">
                    Total given: {formatMoney(totalZakatPaid, sym)}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] p-1 text-xs font-bold">
                  {(['sadaqah', 'zakat', 'fitrah'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        setCharityKind(k);
                        if (k === 'zakat' && zakatDue > 0) setCharityAmt(String(zakatDue));
                      }}
                      className={`py-1.5 rounded-lg capitalize cursor-pointer ${
                        charityKind === k ? 'bg-emerald-600 text-white' : 'text-[#6B7280]'
                      }`}
                    >
                      {k}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={charityAmt}
                    onChange={(e) => setCharityAmt(e.target.value.replace(/[^0-9.]/g, ''))}
                    placeholder="Amount"
                    className="rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 font-bold tabular-nums"
                  />
                  <input
                    type="text"
                    value={charityRecipient}
                    onChange={(e) => setCharityRecipient(e.target.value)}
                    placeholder="Recipient / Mosque"
                    className="rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2"
                  />
                </div>
                <input
                  type="text"
                  value={charityNote}
                  onChange={(e) => setCharityNote(e.target.value)}
                  placeholder="Optional note or intention..."
                  className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-xs"
                />
                <div className="flex flex-wrap gap-4 text-[11px] text-[#525866] dark:text-[#9BA3B0]">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={logToLedger} onChange={(e) => setLogToLedger(e.target.checked)} />
                    <span>Deduct from ledger</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={syncRamadan} onChange={(e) => setSyncRamadan(e.target.checked)} />
                    <span>Sync to Ramadan 2027 planner</span>
                  </label>
                </div>
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs cursor-pointer"
                >
                  Record Charity Payment
                </button>
              </form>

              <div className="rounded-[24px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 backdrop-blur-md p-5 space-y-3">
                <h4 className="text-sm font-bold">Charity Log ({zakatLogs.length})</h4>
                {zakatLogs.length === 0 ? (
                  <p className="text-xs text-[#6B7280] py-5 text-center">No Zakat or Sadaqah logged yet.</p>
                ) : (
                  <div className="divide-y divide-black/6 dark:divide-white/[0.06] max-h-64 overflow-y-auto">
                    {zakatLogs.map((entry) => (
                      <div key={entry.id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-semibold truncate capitalize">
                            {entry.kind} → {entry.recipient}
                          </div>
                          <div className="text-[10.5px] text-[#6B7280] tabular-nums">
                            {entry.date}{entry.syncedToRamadan ? ' · Synced to Ramadan' : ''}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="font-bold text-emerald-500 tabular-nums">{formatMoney(entry.amount, sym)}</span>
                          <button
                            type="button"
                            onClick={() => onUpdateStore({ ...store, zakatLogs: zakatLogs.filter((x) => x.id !== entry.id) })}
                            className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* ═══ 2. RECURRING RULES & AUTO-BILLS ═══ */}
        {tool === 'recurring' && (
          <motion.div
            key="wt-rec"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="grid grid-cols-1 xl:grid-cols-[1fr_1.4fr] gap-5"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const amt = Number(recAmount);
                if (!recName.trim() || !Number.isFinite(amt) || amt <= 0) {
                  onNotify('Enter rule name and positive amount.');
                  return;
                }
                const created: RecurringRule = {
                  id: `rec-${Date.now()}`,
                  name: recName.trim(),
                  type: recType,
                  amount: amt,
                  category: recCat,
                  accountId: recAcc,
                  dayOfMonth: recDay,
                  active: true,
                };
                onUpdateStore({ ...store, recurringRules: [created, ...recurringRules] });
                setRecName('');
                onNotify(`Created recurring rule "${created.name}".`);
              }}
              className="rounded-[24px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 backdrop-blur-md p-5 space-y-3"
            >
              <h3 className="text-base font-bold flex items-center gap-2">
                <Repeat className="h-4 w-4 text-[#0AD167]" />
                <span>Add Monthly Auto-Rule</span>
              </h3>
              <p className="text-xs text-[#6B7280] dark:text-[#9BA3B0]">
                Auto-log monthly salary on payday, rent, internet, or utility bills in one click.
              </p>
              <input
                required
                value={recName}
                onChange={(e) => setRecName(e.target.value)}
                placeholder="e.g., Monthly Salary, Rent, Fiber Internet"
                className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-xs"
              />
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <select
                  value={recType}
                  onChange={(e) => setRecType(e.target.value as TransactionType)}
                  className="rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#181E2B] px-3 py-2 font-semibold"
                >
                  <option value="expense">Auto Expense</option>
                  <option value="income">Auto Income / Salary</option>
                </select>
                <input
                  required
                  type="text"
                  inputMode="decimal"
                  value={recAmount}
                  onChange={(e) => setRecAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                  placeholder="Amount"
                  className="rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 font-bold tabular-nums"
                />
              </div>
              <DraggableAmountSlider
                label="Day of Month"
                value={recDay}
                min={1}
                max={28}
                step={1}
                color="#0AD167"
                compact
                formatValue={(v) => `Day ${v}`}
                onChange={setRecDay}
              />
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <select
                  value={recCat}
                  onChange={(e) => setRecCat(e.target.value)}
                  className="rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#181E2B] px-3 py-2"
                >
                  {(recType === 'income' ? store.incomeCategories : store.expenseCategories).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <select
                  value={recAcc}
                  onChange={(e) => setRecAcc(e.target.value)}
                  className="rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#181E2B] px-3 py-2"
                >
                  {store.accounts.map((a) => (
                    <option key={a.id} value={a.id}>{a.name}</option>
                  ))}
                </select>
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] font-bold text-xs cursor-pointer">
                <Plus className="h-3.5 w-3.5 inline mr-1" />
                Save Recurring Rule
              </button>
            </form>

            <div className="rounded-[24px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 backdrop-blur-md p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold">Active Rules ({recurringRules.length})</h3>
                  <p className="text-xs text-[#6B7280]">Current month: {currentMonthKey}</p>
                </div>
                <button
                  type="button"
                  onClick={handleApplyDueRecurring}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0AD167] hover:bg-[#12E673] text-[#051F11] px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Apply Due Rules
                </button>
              </div>

              {recurringRules.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#6B7280]">
                  Add your payday salary, rent, internet, or bills to apply them automatically every month.
                </div>
              ) : (
                <div className="divide-y divide-black/6 dark:divide-white/[0.06]">
                  {recurringRules.map((r) => {
                    const applied = r.lastAppliedMonth === currentMonthKey;
                    return (
                      <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                        <div className="min-w-0">
                          <div className="font-bold flex items-center gap-2">
                            <span>{r.name}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              applied
                                ? 'bg-emerald-500/15 text-emerald-500'
                                : r.active
                                  ? 'bg-amber-500/15 text-amber-500'
                                  : 'bg-slate-500/15 text-slate-400'
                            }`}>
                              {applied ? 'Logged' : r.active ? 'Due' : 'Paused'}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#6B7280] tabular-nums">
                            Day {r.dayOfMonth} · {r.category} · {store.accounts.find((a) => a.id === r.accountId)?.name ?? 'Wallet'}
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`font-bold tabular-nums ${r.type === 'income' ? 'text-[#0AD167]' : 'text-rose-500'}`}>
                            {r.type === 'income' ? '+' : '-'}{formatMoney(r.amount, sym)}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateStore({
                                ...store,
                                recurringRules: recurringRules.map((x) => (x.id === r.id ? { ...x, active: !x.active } : x)),
                              })
                            }
                            className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                            title={r.active ? 'Pause rule' : 'Resume rule'}
                          >
                            {r.active ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 text-[#0AD167]" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateStore({ ...store, recurringRules: recurringRules.filter((x) => x.id !== r.id) })}
                            className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* ═══ 3. DEBT, LOAN & IOU TRACKER ═══ */}
        {tool === 'debts' && (
          <motion.div
            key="wt-debts"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-[22px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 p-4">
                <div className="text-xs text-[#6B7280]">Owed to Me</div>
                <AnimatedCounter value={totalOwedToMe} symbol={sym} className="block text-2xl font-bold text-[#0AD167] mt-0.5" />
              </div>
              <div className="rounded-[22px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 p-4">
                <div className="text-xs text-[#6B7280]">I Owe Others</div>
                <AnimatedCounter value={totalIOwe} symbol={sym} className="block text-2xl font-bold text-rose-500 mt-0.5" />
              </div>
              <div className="rounded-[22px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 p-4">
                <div className="text-xs text-[#6B7280]">Payoff Monthly Target ({debtPayoffMonths} mo)</div>
                <AnimatedCounter value={totalIOwe / Math.max(1, debtPayoffMonths)} symbol={sym} className="block text-2xl font-bold text-amber-500 mt-0.5" />
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[1fr_1.45fr] gap-5">
              <div className="space-y-4">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const tot = Number(debtTotal);
                    if (!debtPerson.trim() || !Number.isFinite(tot) || tot <= 0) {
                      onNotify('Enter person name and positive amount.');
                      return;
                    }
                    const created: DebtEntry = {
                      id: `debt-${Date.now()}`,
                      person: debtPerson.trim(),
                      direction: debtDir,
                      totalAmount: tot,
                      paidAmount: 0,
                      dueDate: debtDue,
                      note: debtNote.trim() || undefined,
                    };
                    onUpdateStore({ ...store, debts: [created, ...debts] });
                    setDebtPerson('');
                    setDebtNote('');
                    onNotify(`Added ${debtDir === 'owed_to_me' ? 'receivable' : 'loan'} for ${created.person}.`);
                  }}
                  className="rounded-[24px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 p-5 space-y-3"
                >
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    <HandCoins className="h-4 w-4 text-sky-400" />
                    <span>Add Loan / IOU</span>
                  </h3>
                  <div className="grid grid-cols-2 gap-1 rounded-xl bg-black/[0.04] dark:bg-white/[0.06] p-1 text-xs font-bold">
                    <button type="button" onClick={() => setDebtDir('owed_to_me')} className={`py-1.5 rounded-lg cursor-pointer ${debtDir === 'owed_to_me' ? 'bg-[#0AD167] text-[#051F11]' : 'text-[#6B7280]'}`}>Owed to Me</button>
                    <button type="button" onClick={() => setDebtDir('i_owe')} className={`py-1.5 rounded-lg cursor-pointer ${debtDir === 'i_owe' ? 'bg-rose-500 text-white' : 'text-[#6B7280]'}`}>I Owe</button>
                  </div>
                  <input required value={debtPerson} onChange={(e) => setDebtPerson(e.target.value)} placeholder="Person / Lender name" className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-xs" />
                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <input required type="text" inputMode="decimal" value={debtTotal} onChange={(e) => setDebtTotal(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="Total amount" className="rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 font-bold tabular-nums" />
                    <input type="date" value={debtDue} onChange={(e) => setDebtDue(e.target.value)} className="rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2" />
                  </div>
                  <input value={debtNote} onChange={(e) => setDebtNote(e.target.value)} placeholder="Reason / note..." className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-xs" />
                  <button type="submit" className="w-full py-2.5 rounded-xl bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] font-bold text-xs cursor-pointer">Save Entry</button>
                </form>

                <div className="rounded-[24px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 p-5">
                  <DraggableAmountSlider
                    label="Debt-Free Payoff Timeline"
                    value={debtPayoffMonths}
                    min={1}
                    max={36}
                    step={1}
                    color="#F59E0B"
                    formatValue={(v) => `${v} months`}
                    onChange={setDebtPayoffMonths}
                  />
                </div>
              </div>

              <div className="rounded-[24px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 p-5 space-y-4">
                <h3 className="text-base font-bold">Open Debts &amp; IOUs ({debts.length})</h3>
                {debts.length === 0 ? (
                  <p className="text-xs text-[#6B7280] py-10 text-center">No debts or IOUs tracked yet.</p>
                ) : (
                  <div className="space-y-4">
                    {debts.map((d) => {
                      const remaining = Math.max(0, d.totalAmount - d.paidAmount);
                      const settled = remaining <= 0;
                      return (
                        <div key={d.id} className="rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-black/6 dark:border-white/[0.06] p-4 space-y-3">
                          <div className="flex items-start justify-between gap-2 text-xs">
                            <div>
                              <div className="font-bold flex items-center gap-2">
                                <span>{d.person}</span>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  d.direction === 'owed_to_me' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'
                                }`}>
                                  {d.direction === 'owed_to_me' ? 'Owes you' : 'You owe'}
                                </span>
                                {settled && <CheckCircle2 className="h-3.5 w-3.5 text-[#0AD167]" />}
                              </div>
                              <div className="text-[11px] text-[#6B7280]">Due {d.dueDate}{d.note ? ` · ${d.note}` : ''}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onUpdateStore({ ...store, debts: debts.filter((x) => x.id !== d.id) })}
                              className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <DraggableAmountSlider
                            label="Repaid Amount"
                            value={d.paidAmount}
                            min={0}
                            max={d.totalAmount}
                            step={Math.max(100, Math.round(d.totalAmount / 40 / 100) * 100)}
                            color={d.direction === 'owed_to_me' ? '#0AD167' : '#F43F5E'}
                            compact
                            formatValue={(v) => `${formatMoney(v, sym)} / ${formatMoney(d.totalAmount, sym)}`}
                            onChange={(val) =>
                              onUpdateStore({
                                ...store,
                                debts: debts.map((x) => (x.id === d.id ? { ...x, paidAmount: val } : x)),
                              })
                            }
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* ═══ 4. SUBSCRIPTION AUDIT & RENEWAL ALERTS ═══ */}
        {tool === 'subscriptions' && (
          <motion.div
            key="wt-subs"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="space-y-5"
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-[22px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 p-4">
                <div className="text-xs text-[#6B7280]">Monthly Burn</div>
                <AnimatedCounter value={monthlySubBurn} symbol={sym} className="block text-2xl font-bold mt-0.5" />
              </div>
              <div className="rounded-[22px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 p-4">
                <div className="text-xs text-[#6B7280]">Annualized Cost</div>
                <AnimatedCounter value={monthlySubBurn * 12} symbol={sym} className="block text-2xl font-bold text-amber-500 mt-0.5" />
              </div>
              <div className="rounded-[22px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 p-4">
                <div className="text-xs text-[#6B7280]">Renewing Soon (≤7d)</div>
                <div className="text-2xl font-bold text-rose-500 mt-0.5 tabular-nums">{dueSoonSubs.length}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[1fr_1.45fr] gap-5">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const amt = Number(subAmount);
                  if (!subName.trim() || !Number.isFinite(amt) || amt <= 0) return;
                  const created: SubscriptionItem = {
                    id: `sub-${Date.now()}`,
                    name: subName.trim(),
                    amount: amt,
                    cycle: subCycle,
                    nextRenewal: subNext,
                    category: 'Subscriptions',
                    accountId: store.accounts[0]?.id,
                    active: true,
                  };
                  onUpdateStore({ ...store, subscriptions: [created, ...subscriptions] });
                  setSubName('');
                  onNotify(`Added subscription "${created.name}".`);
                }}
                className="rounded-[24px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 p-5 space-y-3"
              >
                <h3 className="text-sm font-bold flex items-center gap-2">
                  <Bell className="h-4 w-4 text-amber-400" />
                  <span>Add Subscription</span>
                </h3>
                <input required value={subName} onChange={(e) => setSubName(e.target.value)} placeholder="Domain, iCloud, Fiber, Gym..." className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-xs" />
                <div className="grid grid-cols-2 gap-2.5 text-xs">
                  <input required type="text" inputMode="decimal" value={subAmount} onChange={(e) => setSubAmount(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="Amount" className="rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 font-bold tabular-nums" />
                  <select value={subCycle} onChange={(e) => setSubCycle(e.target.value as 'monthly' | 'quarterly' | 'yearly')} className="rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#181E2B] px-3 py-2 font-semibold">
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
                <input type="date" value={subNext} onChange={(e) => setSubNext(e.target.value)} className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-xs" />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] font-bold text-xs cursor-pointer">Save Subscription</button>
              </form>

              <div className="rounded-[24px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 p-5 space-y-3">
                <h3 className="text-base font-bold">Audit List ({subscriptions.length})</h3>
                {subscriptions.length === 0 ? (
                  <p className="text-xs text-[#6B7280] py-10 text-center">No subscriptions tracked yet.</p>
                ) : (
                  <div className="divide-y divide-black/6 dark:divide-white/[0.06]">
                    {subscriptions.map((s) => {
                      const dLeft = daysFromToday(s.nextRenewal);
                      const yearlyCost = s.cycle === 'yearly' ? s.amount : s.cycle === 'quarterly' ? s.amount * 4 : s.amount * 12;
                      return (
                        <div key={s.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div>
                            <div className="font-bold flex items-center gap-2">
                              <span className={!s.active ? 'line-through opacity-50' : ''}>{s.name}</span>
                              {s.active && dLeft <= 7 && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/15 text-rose-500 px-2 py-0.5 text-[10px] font-bold">
                                  <AlertTriangle className="h-3 w-3" /> {dLeft <= 0 ? 'Due now' : `In ${dLeft}d`}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-[#6B7280] tabular-nums">
                              {s.cycle} · Next {s.nextRenewal} · {formatMoney(yearlyCost, sym)}/yr
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold tabular-nums">{formatMoney(s.amount, sym)}</span>
                            <button
                              type="button"
                              onClick={() => {
                                const tx: FinanceTransaction = {
                                  id: `tx-sub-${Date.now()}`,
                                  date: todayIso,
                                  description: `Subscription: ${s.name}`,
                                  amount: s.amount,
                                  type: 'expense',
                                  category: 'Subscriptions',
                                  accountId: s.accountId ?? store.accounts[0]?.id ?? 'acc-bank',
                                  status: 'cleared',
                                  source: 'manual',
                                  createdAt: Date.now(),
                                };
                                onUpdateStore({ ...store, transactions: [tx, ...store.transactions] });
                                onNotify(`Logged ${formatMoney(s.amount, sym)} renewal for "${s.name}".`);
                              }}
                              className="px-2 py-1 rounded-lg bg-[#0AD167]/15 text-[#0AD167] font-bold text-[10.5px] cursor-pointer"
                            >
                              Log
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateStore({ ...store, subscriptions: subscriptions.map((x) => (x.id === s.id ? { ...x, active: !x.active } : x)) })}
                              className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                            >
                              {s.active ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 text-[#0AD167]" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => onUpdateStore({ ...store, subscriptions: subscriptions.filter((x) => x.id !== s.id) })}
                              className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {/* ═══ 5. MULTI-CURRENCY NET WORTH ═══ */}
        {tool === 'currency' && (
          <motion.div
            key="wt-fx"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="grid grid-cols-1 xl:grid-cols-[1.25fr_1fr] gap-5"
          >
            <div className="rounded-[24px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold flex items-center gap-2">
                    <Globe className="h-4 w-4 text-sky-400" />
                    <span>Converted Net Worth ({store.currencyCode})</span>
                  </h3>
                  <p className="text-xs text-[#6B7280]">Assign a native currency to any wallet for live converted totals.</p>
                </div>
                <AnimatedCounter value={multiCurrencyBreakdown.convertedTotal} symbol={sym} className="text-2xl font-bold text-[#0AD167]" />
              </div>

              <div className="divide-y divide-black/6 dark:divide-white/[0.06]">
                {multiCurrencyBreakdown.rows.map(({ acc, code, symbol: wSym, rawBal, converted }) => (
                  <div key={acc.id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Landmark className="h-4 w-4 text-sky-400 shrink-0" />
                      <div>
                        <div className="font-bold">{acc.name}</div>
                        <div className="text-[11px] text-[#6B7280] tabular-nums">
                          Native: {formatMoney(rawBal, wSym)}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <select
                        value={code}
                        onChange={(e) =>
                          onUpdateStore({
                            ...store,
                            accounts: store.accounts.map((a) => (a.id === acc.id ? { ...a, currencyCode: e.target.value } : a)),
                          })
                        }
                        className="rounded-lg border border-black/10 dark:border-white/12 bg-white dark:bg-[#181E2B] px-2 py-1 text-[11px] font-semibold"
                      >
                        {CURRENCY_PRESETS.map((c) => (
                          <option key={c.code} value={c.code}>{c.code}</option>
                        ))}
                      </select>
                      <span className="font-bold tabular-nums min-w-[82px] text-right">
                        {formatMoney(converted, sym)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-[24px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 p-5 space-y-3">
              <h3 className="text-sm font-bold">Custom Exchange Rates (to BDT base)</h3>
              <p className="text-[11px] text-[#6B7280]">1 unit of each currency equals how many BDT. Changes save offline immediately.</p>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                {CURRENCY_PRESETS.filter((c) => c.code !== 'BDT').map((c) => (
                  <label key={c.code} className="space-y-1">
                    <span className="text-[10.5px] font-semibold text-[#6B7280]">1 {c.code}</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={String(currencyRates[c.code] ?? 1)}
                      onChange={(e) => {
                        const n = Number(e.target.value.replace(/[^0-9.]/g, ''));
                        if (!Number.isFinite(n)) return;
                        onUpdateStore({
                          ...store,
                          currencyRates: { ...currencyRates, [c.code]: n },
                        });
                      }}
                      className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-1.5 font-bold tabular-nums"
                    />
                  </label>
                ))}
              </div>
            </div>
          </motion.div>
        )}

        {/* ═══ 6. RECEIPT PHOTO VAULT ═══ */}
        {tool === 'receipts' && (
          <motion.div
            key="wt-receipts"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="space-y-4"
          >
            <div className="rounded-[24px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[240px]">
                <select
                  value={receiptTargetTxId || store.transactions[0]?.id || ''}
                  onChange={(e) => setReceiptTargetTxId(e.target.value)}
                  className="rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#181E2B] px-3 py-2 text-xs max-w-xs"
                >
                  {store.transactions.length === 0 ? (
                    <option value="">No transactions yet</option>
                  ) : (
                    store.transactions.slice(0, 40).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.date} · {t.description} ({formatMoney(t.amount, sym)})
                      </option>
                    ))
                  )}
                </select>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    void handleReceiptAttach(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] px-4 py-2 text-xs font-bold cursor-pointer"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Attach Receipt Photo
                </button>
              </div>
              <div className="relative">
                <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={receiptSearch}
                  onChange={(e) => setReceiptSearch(e.target.value)}
                  placeholder="Filter receipts..."
                  className="rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] pl-8 pr-3 py-2 text-xs"
                />
              </div>
            </div>

            {receiptTransactions.length === 0 ? (
              <div className="rounded-[24px] border border-dashed border-black/15 dark:border-white/15 py-14 text-center space-y-2">
                <ImageIcon className="h-8 w-8 mx-auto text-slate-400" />
                <p className="text-xs text-[#6B7280]">Attach invoices or receipts locally — images are auto-compressed for offline storage.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {receiptTransactions.map((t) => (
                  <div key={t.id} className="rounded-2xl border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 overflow-hidden flex flex-col">
                    <button
                      type="button"
                      onClick={() => setLightboxReceipt({ tx: t })}
                      className="h-44 w-full overflow-hidden bg-black/10 cursor-pointer"
                    >
                      <img src={t.receiptDataUrl} alt={t.receiptName || t.description} className="w-full h-full object-cover hover:scale-105 transition-transform duration-300" />
                    </button>
                    <div className="p-3.5 flex items-center justify-between gap-2 text-xs">
                      <div className="min-w-0">
                        <div className="font-bold truncate">{t.description}</div>
                        <div className="text-[10.5px] text-[#6B7280] tabular-nums">{t.date} · {formatMoney(t.amount, sym)}</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <a href={t.receiptDataUrl} download={t.receiptName || `receipt-${t.date}.jpg`} className="p-1.5 rounded-lg hover:bg-black/5 dark:hover:bg-white/10">
                          <Download className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateStore({
                              ...store,
                              transactions: store.transactions.map((x) =>
                                x.id === t.id ? { ...x, receiptDataUrl: undefined, receiptName: undefined } : x
                              ),
                            })
                          }
                          className="p-1.5 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}

        {/* ═══ 7. 12-MONTH NET WORTH & CASHFLOW FORECAST ═══ */}
        {tool === 'forecast' && (
          <motion.div
            key="wt-forecast"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="space-y-5"
          >
            <div className="rounded-[26px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 backdrop-blur-md p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-[#0AD167]" />
                    <span>12-Month Net Worth Projection</span>
                  </h3>
                  <p className="text-xs text-[#6B7280]">Combines wallet balance, salary/recurring rules, subscriptions, and what-if sliders.</p>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-[#6B7280]">Projected in 12 Months</div>
                  <AnimatedCounter value={forecastSeries.yearEndBalance} symbol={sym} className="text-2xl sm:text-3xl font-bold text-[#0AD167]" />
                </div>
              </div>

              {/* Clean Responsive SVG Area Chart */}
              {(() => {
                const pts = forecastSeries.points;
                const minV = Math.min(totalWalletLiquid, ...pts.map((p) => p.balance), 0);
                const maxV = Math.max(totalWalletLiquid + 1000, ...pts.map((p) => p.balance));
                const range = Math.max(1, maxV - minV);
                const W = 720;
                const H = 220;
                const padX = 28;
                const padY = 20;
                const coords = pts.map((p, i) => ({
                  x: padX + (i * (W - padX * 2)) / Math.max(1, pts.length - 1),
                  y: H - padY - ((p.balance - minV) / range) * (H - padY * 2),
                  ...p,
                }));
                const linePath = coords.map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');
                const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${H - padY} L ${coords[0].x} ${H - padY} Z`;
                return (
                  <div className="w-full overflow-x-auto">
                    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-56">
                      <defs>
                        <linearGradient id="fcGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#0AD167" stopOpacity="0.38" />
                          <stop offset="100%" stopColor="#0AD167" stopOpacity="0.02" />
                        </linearGradient>
                      </defs>
                      <path d={areaPath} fill="url(#fcGrad)" />
                      <path d={linePath} fill="none" stroke="#0AD167" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                      {coords.map((c) => (
                        <g key={c.label}>
                          <circle cx={c.x} cy={c.y} r="4.5" fill="#0AD167" stroke="#ffffff" strokeWidth="1.5" />
                          <text x={c.x} y={H - 4} textAnchor="middle" className="fill-slate-400 text-[10px] font-medium">
                            {c.label}
                          </text>
                        </g>
                      ))}
                    </svg>
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-3 border-t border-black/8 dark:border-white/[0.08]">
                <DraggableAmountSlider
                  label="Extra Monthly Income"
                  value={fcIncomeBoost}
                  min={0}
                  max={150000}
                  step={1000}
                  color="#0AD167"
                  compact
                  formatValue={(v) => `+${formatMoney(v, sym)}`}
                  onChange={setFcIncomeBoost}
                />
                <DraggableAmountSlider
                  label="Monthly Expense Trim"
                  value={fcExpenseTrim}
                  min={0}
                  max={100000}
                  step={500}
                  color="#38BDF8"
                  compact
                  formatValue={(v) => `-${formatMoney(v, sym)}`}
                  onChange={setFcExpenseTrim}
                />
                <DraggableAmountSlider
                  label="Annual Savings Growth"
                  value={fcReturnPct}
                  min={0}
                  max={20}
                  step={0.5}
                  color="#F59E0B"
                  compact
                  formatValue={(v) => `${v.toFixed(1)}%`}
                  onChange={setFcReturnPct}
                />
              </div>

              <div className="grid grid-cols-3 gap-3 text-center text-xs rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] p-3.5">
                <div>
                  <div className="text-[#6B7280]">Est. Income / mo</div>
                  <div className="font-bold text-[#0AD167] tabular-nums">{formatMoney(forecastSeries.projMonthlyIncome, sym)}</div>
                </div>
                <div>
                  <div className="text-[#6B7280]">Est. Expense / mo</div>
                  <div className="font-bold text-rose-500 tabular-nums">{formatMoney(forecastSeries.projMonthlyExpense, sym)}</div>
                </div>
                <div>
                  <div className="text-[#6B7280]">Est. Net Cashflow / mo</div>
                  <div className={`font-bold tabular-nums ${forecastSeries.monthlyNet >= 0 ? 'text-[#0AD167]' : 'text-rose-500'}`}>
                    {formatMoney(forecastSeries.monthlyNet, sym)}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* ═══ 8. SPLIT BILLS & SHARED EXPENSES ═══ */}
        {tool === 'splits' && (
          <motion.div
            key="wt-splits"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="grid grid-cols-1 xl:grid-cols-[1fr_1.45fr] gap-5"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const tot = Number(splitTotal);
                const names = splitParticipantsText.split(',').map((s) => s.trim()).filter(Boolean);
                if (!splitTitle.trim() || !Number.isFinite(tot) || tot <= 0 || names.length === 0) {
                  onNotify('Enter title, positive amount, and comma-separated names.');
                  return;
                }
                const equalShare = Math.round((tot / names.length) * 100) / 100;
                const participants: SplitParticipant[] = names.map((name, i) => ({
                  id: `sp-${Date.now()}-${i}`,
                  name,
                  share: equalShare,
                  settled: name.toLowerCase() === 'me',
                }));
                const created: SplitBillEntry = {
                  id: `sb-${Date.now()}`,
                  title: splitTitle.trim(),
                  date: todayIso,
                  totalAmount: tot,
                  paidByMe: true,
                  participants,
                };
                onUpdateStore({ ...store, splitBills: [created, ...splitBills] });
                setSplitTitle('');
                onNotify(`Split "${created.title}" across ${names.length} people.`);
              }}
              className="rounded-[24px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 p-5 space-y-3"
            >
              <h3 className="text-base font-bold flex items-center gap-2">
                <Users className="h-4 w-4 text-violet-400" />
                <span>Split a Group Expense</span>
              </h3>
              <p className="text-xs text-[#6B7280]">Divide dinners, trips, or shared rent equally and track who has settled.</p>
              <input required value={splitTitle} onChange={(e) => setSplitTitle(e.target.value)} placeholder="Iftar Dinner, Cox's Bazar Trip..." className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-xs" />
              <input required type="text" inputMode="decimal" value={splitTotal} onChange={(e) => setSplitTotal(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="Total bill amount" className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-xs font-bold tabular-nums" />
              <label className="block space-y-1 text-xs">
                <span className="text-[11px] text-[#6B7280]">Participants (comma-separated)</span>
                <input value={splitParticipantsText} onChange={(e) => setSplitParticipantsText(e.target.value)} className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2" />
              </label>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] font-bold text-xs cursor-pointer">
                Create Split Bill
              </button>
            </form>

            <div className="rounded-[24px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold">Shared Balances ({splitBills.length})</h3>
                <span className="text-xs font-bold text-[#0AD167] tabular-nums">
                  You are owed: {formatMoney(totalSplitOwedToMe, sym)}
                </span>
              </div>
              {splitBills.length === 0 ? (
                <p className="text-xs text-[#6B7280] py-10 text-center">No shared expenses added yet.</p>
              ) : (
                <div className="space-y-3">
                  {splitBills.map((sb) => (
                    <div key={sb.id} className="rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-black/6 dark:border-white/[0.06] p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div>
                          <div className="font-bold">{sb.title}</div>
                          <div className="text-[10.5px] text-[#6B7280] tabular-nums">{sb.date} · Total {formatMoney(sb.totalAmount, sym)}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onUpdateStore({ ...store, splitBills: splitBills.filter((x) => x.id !== sb.id) })}
                          className="p-1 text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {sb.participants.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() =>
                              onUpdateStore({
                                ...store,
                                splitBills: splitBills.map((entry) =>
                                  entry.id === sb.id
                                    ? {
                                        ...entry,
                                        participants: entry.participants.map((part) =>
                                          part.id === p.id ? { ...part, settled: !part.settled } : part
                                        ),
                                      }
                                    : entry
                                ),
                              })
                            }
                            className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                              p.settled
                                ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                                : 'border-amber-500/30 bg-amber-500/12 text-amber-600 dark:text-amber-300'
                            }`}
                          >
                            {p.settled ? <CheckCircle2 className="h-3 w-3" /> : <ArrowRight className="h-3 w-3" />}
                            <span>{p.name}: {formatMoney(p.share, sym)}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Receipt Lightbox */}
      <AnimatePresence>
        {lightboxReceipt && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setLightboxReceipt(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <div onClick={(e) => e.stopPropagation()} className="relative max-w-2xl w-full rounded-2xl overflow-hidden bg-[#111621] border border-white/15 shadow-2xl">
              <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 text-xs text-white">
                <span className="font-bold truncate">{lightboxReceipt.tx.description} · {formatMoney(lightboxReceipt.tx.amount, sym)}</span>
                <button type="button" onClick={() => setLightboxReceipt(null)} className="p-1 rounded-full hover:bg-white/10 cursor-pointer">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <img src={lightboxReceipt.tx.receiptDataUrl} alt={lightboxReceipt.tx.description} className="w-full max-h-[75vh] object-contain bg-black" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle footer note */}
      <div className="flex items-center gap-1.5 text-[11px] text-[#6B7280] dark:text-[#8E96A4]">
        <Coins className="h-3 w-3 text-amber-500" />
        <span>All Wealth Hub records, exchange rates, receipts, and charity logs stay 100% locally on this device.</span>
      </div>
    </motion.div>
  );
}
