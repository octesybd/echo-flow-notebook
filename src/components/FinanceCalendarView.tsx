import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Receipt,
  Repeat,
  Trash2,
} from 'lucide-react';
import {
  formatMoney,
  type FinanceBill,
  type FinanceStore,
  type FinanceTransaction,
  type TransactionType,
} from '../lib/financeStore';
import { AnimatedCounter, DraggableAmountSlider } from './FinanceMotionPrimitives';

interface FinanceCalendarViewProps {
  store: FinanceStore;
  selectedMonth: string; // YYYY-MM
  onChangeMonth: (next: string) => void;
  onUpdateStore: (next: FinanceStore) => void;
  onNotify: (msg: string) => void;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function shiftMonthKey(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function monthTitle(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

export function FinanceCalendarView({
  store,
  selectedMonth,
  onChangeMonth,
  onUpdateStore,
  onNotify,
}: FinanceCalendarViewProps) {
  const sym = store.currencySymbol;
  const todayIso = new Date().toISOString().slice(0, 10);

  const [selectedDay, setSelectedDay] = useState<string>(() =>
    todayIso.startsWith(selectedMonth) ? todayIso : `${selectedMonth}-01`
  );
  const [entryMode, setEntryMode] = useState<'income' | 'expense' | 'transfer' | 'bill'>('expense');
  const [amount, setAmount] = useState(1500);
  const [desc, setDesc] = useState('');
  const [category, setCategory] = useState(store.expenseCategories[0] ?? 'Groceries');
  const [accountId, setAccountId] = useState(store.accounts[0]?.id ?? 'acc-bank');
  const [toAccountId, setToAccountId] = useState(store.accounts[1]?.id ?? store.accounts[0]?.id ?? 'acc-cash');

  const { cells, byDate, monthIncome, monthExpense, activeDays, highestSpendDay } = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const first = new Date(y, m - 1, 1);
    const startWeekday = (first.getDay() + 6) % 7; // Mon = 0
    const daysInMonth = new Date(y, m, 0).getDate();

    const map: Record<
      string,
      { income: number; expense: number; transfer: number; txs: FinanceTransaction[]; bills: FinanceBill[] }
    > = {};

    const ensure = (iso: string) => {
      if (!map[iso]) map[iso] = { income: 0, expense: 0, transfer: 0, txs: [], bills: [] };
      return map[iso];
    };

    for (const tx of store.transactions) {
      if (!tx.date.startsWith(selectedMonth)) continue;
      const entry = ensure(tx.date);
      entry.txs.push(tx);
      if (tx.type === 'income') entry.income += tx.amount;
      else if (tx.type === 'expense') entry.expense += tx.amount;
      else entry.transfer += tx.amount;
    }

    for (const bill of store.bills) {
      if (!bill.dueDate.startsWith(selectedMonth)) continue;
      ensure(bill.dueDate).bills.push(bill);
    }

    const grid: Array<{ iso: string | null; dayNum: number | null }> = [];
    for (let i = 0; i < startWeekday; i += 1) grid.push({ iso: null, dayNum: null });
    for (let d = 1; d <= daysInMonth; d += 1) {
      grid.push({ iso: `${selectedMonth}-${String(d).padStart(2, '0')}`, dayNum: d });
    }
    while (grid.length % 7 !== 0) grid.push({ iso: null, dayNum: null });

    let inc = 0;
    let exp = 0;
    let act = 0;
    let highDay: { iso: string; amount: number } | null = null;
    Object.entries(map).forEach(([iso, v]) => {
      inc += v.income;
      exp += v.expense;
      if (v.txs.length > 0 || v.bills.length > 0) act += 1;
      if (v.expense > 0 && (!highDay || v.expense > highDay.amount)) {
        highDay = { iso, amount: v.expense };
      }
    });

    return {
      cells: grid,
      byDate: map,
      monthIncome: inc,
      monthExpense: exp,
      activeDays: act,
      highestSpendDay: highDay as { iso: string; amount: number } | null,
    };
  }, [selectedMonth, store.transactions, store.bills]);

  const activeDayData = byDate[selectedDay] ?? { income: 0, expense: 0, transfer: 0, txs: [], bills: [] };

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!Number.isFinite(amount) || amount <= 0) {
      onNotify('Drag the slider or enter a positive amount.');
      return;
    }

    if (entryMode === 'bill') {
      const bill: FinanceBill = {
        id: `bill-cal-${Date.now()}`,
        name: desc.trim() || `${category} Bill`,
        amount,
        dueDate: selectedDay,
        status: 'pending',
        category,
        accountId,
        recurring: true,
      };
      onUpdateStore({ ...store, bills: [bill, ...store.bills] });
      onNotify(`Scheduled bill "${bill.name}" on ${selectedDay}.`);
      setDesc('');
      return;
    }

    if (entryMode === 'transfer' && accountId === toAccountId) {
      onNotify('Select two different wallets for a transfer.');
      return;
    }

    const tx: FinanceTransaction = {
      id: `tx-cal-${Date.now()}`,
      date: selectedDay,
      description:
        desc.trim() ||
        (entryMode === 'income'
          ? category === 'Salary'
            ? 'Monthly Salary'
            : `${category} Income`
          : entryMode === 'transfer'
            ? `Transfer → ${store.accounts.find((a) => a.id === toAccountId)?.name ?? 'Wallet'}`
            : category),
      amount,
      type: entryMode as TransactionType,
      category: entryMode === 'transfer' ? 'Transfer' : category,
      accountId,
      toAccountId: entryMode === 'transfer' ? toAccountId : undefined,
      status: 'cleared',
      source: 'manual',
      createdAt: Date.now(),
    };
    onUpdateStore({ ...store, transactions: [tx, ...store.transactions] });
    onNotify(`Logged ${entryMode} (${formatMoney(amount, sym)}) on ${selectedDay}.`);
    setDesc('');
  };

  return (
    <motion.div
      key="fin-calendar-tab"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-5"
    >
      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-[22px] border border-black/8 dark:border-white/[0.07] bg-white/80 dark:bg-[#131823]/75 backdrop-blur-md p-4">
          <div className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0]">Month Income</div>
          <AnimatedCounter value={monthIncome} symbol={sym} className="block mt-1 text-xl font-bold text-[#0AD167]" />
        </div>
        <div className="rounded-[22px] border border-black/8 dark:border-white/[0.07] bg-white/80 dark:bg-[#131823]/75 backdrop-blur-md p-4">
          <div className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0]">Month Expense</div>
          <AnimatedCounter value={monthExpense} symbol={sym} className="block mt-1 text-xl font-bold text-[#FF6B5B]" />
        </div>
        <div className="rounded-[22px] border border-black/8 dark:border-white/[0.07] bg-white/80 dark:bg-[#131823]/75 backdrop-blur-md p-4">
          <div className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0]">Active Days</div>
          <div className="mt-1 text-xl font-bold tabular-nums">{activeDays} days</div>
        </div>
        <div className="rounded-[22px] border border-black/8 dark:border-white/[0.07] bg-white/80 dark:bg-[#131823]/75 backdrop-blur-md p-4">
          <div className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0]">Highest Spend Day</div>
          <div className="mt-1 text-xl font-bold tabular-nums truncate">
            {highestSpendDay ? formatMoney(highestSpendDay.amount, sym, true) : '—'}
          </div>
          {highestSpendDay && (
            <div className="text-[10px] text-[#6B7280] dark:text-[#9BA3B0] tabular-nums">{highestSpendDay.iso}</div>
          )}
        </div>
      </div>

      {/* Main Split: Calendar Grid + Day Quick Composer */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.45fr_1fr] gap-5 items-start">
        {/* Calendar Grid */}
        <div className="rounded-[26px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 backdrop-blur-md p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <CalendarIcon className="h-5 w-5 text-[var(--echo-accent)]" />
              <h2 className="text-base font-bold">{monthTitle(selectedMonth)}</h2>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const next = shiftMonthKey(selectedMonth, -1);
                  onChangeMonth(next);
                  setSelectedDay(`${next}-01`);
                }}
                aria-label="Previous month"
                className="p-2 rounded-xl border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const thisMonth = todayIso.slice(0, 7);
                  onChangeMonth(thisMonth);
                  setSelectedDay(todayIso);
                }}
                className="px-3 py-1.5 rounded-xl border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/10 text-xs font-semibold cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => {
                  const next = shiftMonthKey(selectedMonth, 1);
                  onChangeMonth(next);
                  setSelectedDay(`${next}-01`);
                }}
                aria-label="Next month"
                className="p-2 rounded-xl border border-black/10 dark:border-white/10 hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-[#6B7280] dark:text-[#9BA3B0]">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1">{w}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((cell, idx) => {
              if (!cell.iso || cell.dayNum === null) {
                return <div key={`empty-${idx}`} className="h-20 sm:h-24 rounded-2xl bg-black/[0.015] dark:bg-white/[0.015]" />;
              }
              const info = byDate[cell.iso];
              const isSelected = cell.iso === selectedDay;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDay(cell.iso as string)}
                  className={`relative h-20 sm:h-24 rounded-2xl p-2 text-left flex flex-col justify-between border transition-all cursor-pointer group hover:-translate-y-0.5 ${
                    isSelected
                      ? 'border-[var(--echo-accent)] bg-[var(--echo-accent)]/12 shadow-sm'
                      : isToday
                        ? 'border-emerald-500/45 bg-emerald-500/[0.06]'
                        : 'border-black/6 dark:border-white/[0.06] bg-black/[0.015] dark:bg-white/[0.025] hover:border-black/15 dark:hover:border-white/20'
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-bold tabular-nums ${
                        isSelected
                          ? 'text-[var(--echo-accent)]'
                          : isToday
                            ? 'text-emerald-500'
                            : ''
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                    {info?.bills && info.bills.length > 0 && (
                      <span className="text-[9px] font-bold text-amber-500">Bill</span>
                    )}
                  </div>

                  {info && (
                    <div className="space-y-0.5 text-[9.5px] font-bold tabular-nums leading-tight overflow-hidden">
                      {info.income > 0 && (
                        <div className="text-[#078E45] dark:text-[#44F295] truncate">
                          +{formatMoney(info.income, sym, true)}
                        </div>
                      )}
                      {info.expense > 0 && (
                        <div className="text-rose-500 dark:text-[#FF8577] truncate">
                          -{formatMoney(info.expense, sym, true)}
                        </div>
                      )}
                      {info.transfer > 0 && (
                        <div className="text-sky-400 truncate">
                          ⇄{formatMoney(info.transfer, sym, true)}
                        </div>
                      )}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Day Drawer & Quick Composer */}
        <div className="rounded-[26px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 backdrop-blur-md p-5 space-y-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-black/8 dark:border-white/[0.08]">
            <div>
              <div className="text-xs text-[#6B7280] dark:text-[#9BA3B0]">Selected Date</div>
              <div className="text-lg font-bold tabular-nums">{selectedDay}</div>
            </div>
            <div className="text-right text-xs tabular-nums">
              <div className="text-[#0AD167] font-semibold">+{formatMoney(activeDayData.income, sym)}</div>
              <div className="text-[#FF6B5B] font-semibold">-{formatMoney(activeDayData.expense, sym)}</div>
            </div>
          </div>

          {/* Add Entry Form on this exact date */}
          <form onSubmit={handleSaveEntry} className="space-y-3.5">
            <div className="grid grid-cols-4 gap-1 rounded-xl bg-black/[0.045] dark:bg-white/[0.06] p-1 text-[11px] font-bold">
              {([
                { id: 'expense', label: 'Expense', icon: ArrowUpRight },
                { id: 'income', label: 'Income', icon: ArrowDownLeft },
                { id: 'transfer', label: 'Move', icon: Repeat },
                { id: 'bill', label: 'Bill', icon: Receipt },
              ] as const).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setEntryMode(m.id);
                    if (m.id === 'income') setCategory(store.incomeCategories[0] ?? 'Salary');
                    else if (m.id === 'expense') setCategory(store.expenseCategories[0] ?? 'Groceries');
                    else if (m.id === 'bill') setCategory('Subscriptions');
                  }}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded-lg cursor-pointer transition-colors ${
                    entryMode === m.id
                      ? 'bg-[var(--echo-accent)] text-[var(--echo-accent-fg)] shadow-xs'
                      : 'text-[#525866] dark:text-[#9BA3B0] hover:text-[#14161A] dark:hover:text-white'
                  }`}
                >
                  <m.icon className="h-3 w-3" />
                  <span>{m.label}</span>
                </button>
              ))}
            </div>

            <DraggableAmountSlider
              label="Amount"
              value={amount}
              min={50}
              max={100000}
              step={50}
              color={entryMode === 'income' ? '#0AD167' : entryMode === 'transfer' ? '#38BDF8' : entryMode === 'bill' ? '#F59E0B' : '#FF6B5B'}
              formatValue={(v) => formatMoney(v, sym)}
              compact
              presets={[
                { label: '500', value: 500 },
                { label: '1K', value: 1000 },
                { label: '5K', value: 5000 },
                { label: '15K', value: 15000 },
                { label: '50K', value: 50000 },
              ]}
              onChange={setAmount}
            />

            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder={
                entryMode === 'income'
                  ? 'Salary, freelance payment...'
                  : entryMode === 'bill'
                    ? 'Rent, fiber internet, electricity...'
                    : entryMode === 'transfer'
                      ? 'Wallet transfer memo...'
                      : 'Groceries, dining, commute...'
              }
              className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2 text-xs focus:outline-none focus:border-[var(--echo-accent)]"
            />

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {entryMode !== 'transfer' ? (
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#171D29] px-2.5 py-2"
                >
                  {(entryMode === 'income' ? store.incomeCategories : store.expenseCategories).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              ) : (
                <select
                  value={toAccountId}
                  onChange={(e) => setToAccountId(e.target.value)}
                  className="rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#171D29] px-2.5 py-2"
                >
                  {store.accounts.map((a) => (
                    <option key={a.id} value={a.id}>To: {a.name}</option>
                  ))}
                </select>
              )}

              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#171D29] px-2.5 py-2"
              >
                {store.accounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {entryMode === 'transfer' ? `From: ${a.name}` : a.name}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[var(--echo-accent)] hover:brightness-110 text-[var(--echo-accent-fg)] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add {entryMode} on {selectedDay}</span>
            </button>
          </form>

          {/* Existing entries for this day */}
          <div className="space-y-2 pt-2 border-t border-black/8 dark:border-white/[0.08]">
            <div className="text-xs font-bold text-[#6B7280] dark:text-[#9BA3B0]">
              Activity on {selectedDay} ({activeDayData.txs.length + activeDayData.bills.length})
            </div>

            {activeDayData.txs.length === 0 && activeDayData.bills.length === 0 ? (
              <p className="text-xs text-[#6B7280] dark:text-[#9BA3B0] py-4 text-center">
                Nothing logged on this day yet.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                {activeDayData.bills.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-amber-500/[0.09] border border-amber-500/20 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{b.name} (Bill · {b.status})</div>
                      <div className="text-[10px] text-[#6B7280] dark:text-[#9BA3B0]">{b.category}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-bold text-amber-500 tabular-nums">{formatMoney(b.amount, sym)}</span>
                      <button
                        type="button"
                        aria-label="Delete bill"
                        onClick={() => onUpdateStore({ ...store, bills: store.bills.filter((x) => x.id !== b.id) })}
                        className="text-slate-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}

                {activeDayData.txs.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-black/[0.03] dark:bg-white/[0.04] px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{t.description}</div>
                      <div className="text-[10px] text-[#6B7280] dark:text-[#9BA3B0]">{t.category}</div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`font-bold tabular-nums ${
                          t.type === 'income' ? 'text-[#0AD167]' : t.type === 'transfer' ? 'text-sky-400' : 'text-[#FF6B5B]'
                        }`}
                      >
                        {t.type === 'income' ? '+' : t.type === 'transfer' ? '⇄' : '-'}
                        {formatMoney(t.amount, sym)}
                      </span>
                      <button
                        type="button"
                        aria-label="Delete transaction"
                        onClick={() =>
                          onUpdateStore({
                            ...store,
                            transactions: store.transactions.filter((x) => x.id !== t.id),
                          })
                        }
                        className="text-slate-400 hover:text-rose-500 cursor-pointer"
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
      </div>
    </motion.div>
  );
}
