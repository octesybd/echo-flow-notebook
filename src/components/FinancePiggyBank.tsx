import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  PiggyBank,
  Sparkles,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import {
  formatMoney,
  type FinanceAccount,
  type FinanceStore,
  type FinanceTransaction,
} from '../lib/financeStore';
import {
  AnimatedCounter,
  AnimatedRingGauge,
  DraggableAmountSlider,
  InteractiveTiltCard,
} from './FinanceMotionPrimitives';

interface FinanceSavingsViewProps {
  store: FinanceStore;
  accountBalances: Record<string, number>;
  monthlyIncome: number;
  onUpdateStore: (next: FinanceStore) => void;
  onNotify: (msg: string) => void;
  onJumpToBudgets: () => void;
}

/**
 * Continuous infinite animated Piggy Bank SVG scene where gleaming gold coins
 * tumble smoothly into the coin slot endlessly, triggering a gentle elastic bounce
 * on the piggy bank body and shimmering light ripples at impact.
 */
export function ContinuousPiggyBankAnimation({
  speed = 'steady',
  burstKey = 0,
  compact = false,
}: {
  speed?: 'calm' | 'steady' | 'rain';
  burstKey?: number;
  compact?: boolean;
}) {
  const coins = useMemo(() => {
    const count = speed === 'rain' ? 7 : speed === 'steady' ? 4 : 3;
    const cycle = speed === 'rain' ? 2.1 : speed === 'steady' ? 2.8 : 3.8;
    return Array.from({ length: count }, (_, i) => ({
      id: i,
      delay: (i * cycle) / count,
      duration: cycle,
      xDrift: ((i % 3) - 1) * (compact ? 7 : 12),
      size: compact ? 18 : i % 2 === 0 ? 28 : 24,
      rotateStart: i % 2 === 0 ? -28 : 24,
    }));
  }, [speed, compact]);

  const bounceDur = speed === 'rain' ? 0.55 : speed === 'steady' ? 0.72 : 1.25;

  return (
    <div
      className={`relative flex items-center justify-center select-none overflow-hidden ${
        compact ? 'h-32 w-full' : 'h-[310px] sm:h-[340px] w-full'
      }`}
    >
      {/* Ambient Radial Golden Glow */}
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.09, 1], opacity: [0.36, 0.58, 0.36] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        className={`pointer-events-none absolute rounded-full blur-3xl ${
          compact ? 'h-24 w-24' : 'h-64 w-64'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(245,181,46,0.42) 0%, rgba(10,209,103,0.22) 52%, transparent 74%)',
        }}
      />

      {/* Subtle Floating Dust Motes */}
      {!compact &&
        [
          { left: '22%', top: '24%', delay: 0, s: 4 },
          { left: '76%', top: '20%', delay: 0.9, s: 5 },
          { left: '16%', top: '60%', delay: 1.6, s: 3.5 },
          { left: '84%', top: '58%', delay: 2.2, s: 4 },
        ].map((m, idx) => (
          <motion.span
            key={idx}
            aria-hidden="true"
            animate={{ y: [-6, -22, -6], opacity: [0.2, 0.75, 0.2] }}
            transition={{ duration: 3.4, delay: m.delay, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute rounded-full bg-amber-300"
            style={{ left: m.left, top: m.top, width: m.s, height: m.s }}
          />
        ))}

      {/* Falling Coins Column (Infinite Loop!) */}
      <div
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-10 ${
          compact ? 'top-0 h-[56%] w-16' : 'top-0 h-[54%] w-28'
        }`}
      >
        {coins.map((c) => (
          <motion.div
            key={`${speed}-${c.id}`}
            initial={{ y: -26, x: c.xDrift, opacity: 0, rotate: c.rotateStart, scale: 0.92 }}
            animate={{
              y: compact ? [-22, 54, 62] : [-30, 134, 152],
              x: [c.xDrift, c.xDrift * 0.15, 0],
              opacity: [0, 1, 1, 0],
              rotate: [c.rotateStart, 0, 12],
              scale: [0.92, 1, 0.85],
            }}
            transition={{
              duration: c.duration,
              delay: c.delay,
              repeat: Infinity,
              repeatDelay: 0,
              ease: [0.42, 0, 0.88, 0.56],
              times: [0, 0.18, 0.86, 1],
            }}
            className="absolute left-1/2 -translate-x-1/2"
            style={{ width: c.size, height: c.size }}
          >
            <svg viewBox="0 0 36 36" className="w-full h-full drop-shadow-[0_4px_8px_rgba(245,158,11,0.5)]">
              <defs>
                <radialGradient id={`coinGold-${c.id}`} cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#FFF6B8" />
                  <stop offset="45%" stopColor="#FBBF24" />
                  <stop offset="85%" stopColor="#D97706" />
                  <stop offset="100%" stopColor="#92400E" />
                </radialGradient>
              </defs>
              <circle cx="18" cy="18" r="16" fill={`url(#coinGold-${c.id})`} stroke="#FEF08A" strokeWidth="1.5" />
              <circle cx="18" cy="18" r="11.5" fill="none" stroke="#B45309" strokeWidth="1" strokeDasharray="2 1.5" opacity="0.6" />
              <text x="18" y="22.5" textAnchor="middle" fill="#78350F" fontSize="13" fontWeight="800">$</text>
            </svg>
          </motion.div>
        ))}

        {/* Extra celebratory burst coins when user deposits */}
        {burstKey > 0 &&
          [0, 1, 2, 3, 4].map((b) => (
            <motion.div
              key={`burst-${burstKey}-${b}`}
              initial={{ y: -24, x: (b - 2) * (compact ? 10 : 22), opacity: 1, scale: 0.7, rotate: (b - 2) * 20 }}
              animate={{
                y: compact ? 64 : 158,
                x: 0,
                opacity: [1, 1, 0],
                scale: [0.85, 1.08, 0.7],
                rotate: (b - 2) * -15,
              }}
              transition={{ duration: 0.85, delay: b * 0.08, ease: [0.35, 0, 0.85, 0.55] }}
              className="absolute left-1/2 -translate-x-1/2"
              style={{ width: compact ? 16 : 24, height: compact ? 16 : 24 }}
            >
              <svg viewBox="0 0 36 36" className="w-full h-full drop-shadow-[0_0_10px_rgba(251,191,36,0.85)]">
                <circle cx="18" cy="18" r="16" fill="#FBBF24" stroke="#FEF9C3" strokeWidth="2" />
                <text x="18" y="22.5" textAnchor="middle" fill="#78350F" fontSize="13" fontWeight="800">★</text>
              </svg>
            </motion.div>
          ))}
      </div>

      {/* Impact Ripple Ring right on top of the piggy bank slot */}
      <motion.div
        aria-hidden="true"
        animate={{ scale: [0.4, 1.8], opacity: [0.85, 0] }}
        transition={{ duration: bounceDur, repeat: Infinity, ease: 'easeOut' }}
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 rounded-full border-2 border-amber-300 ${
          compact ? 'top-[47%] h-3 w-7' : 'top-[47%] h-4 w-12'
        }`}
      />

      {/* Elastic Bouncing Piggy Bank SVG */}
      <motion.div
        animate={{
          y: [0, compact ? 3 : 5, 0],
          scaleX: [1, 1.035, 0.99, 1],
          scaleY: [1, 0.955, 1.02, 1],
        }}
        transition={{
          duration: bounceDur,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className={`relative z-20 origin-bottom ${
          compact ? 'mt-12 w-24 h-20' : 'mt-32 w-56 sm:w-64 h-44 sm:h-48'
        }`}
      >
        <svg viewBox="0 0 240 190" className="w-full h-full drop-shadow-[0_22px_32px_rgba(0,0,0,0.35)]">
          <defs>
            <linearGradient id="pigBody" x1="20%" y1="10%" x2="85%" y2="95%">
              <stop offset="0%" stopColor="#6EF7B0" />
              <stop offset="48%" stopColor="#12C96B" />
              <stop offset="100%" stopColor="#07703E" />
            </linearGradient>
            <linearGradient id="pigSnout" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#A7F3D0" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
            <linearGradient id="pigEar" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#34D399" />
              <stop offset="100%" stopColor="#047857" />
            </linearGradient>
          </defs>

          {/* Ground Contact Shadow */}
          <ellipse cx="122" cy="176" rx="72" ry="9" fill="rgba(0,0,0,0.28)" />

          {/* Curly Tail */}
          <path
            d="M 46 98 C 22 92, 18 72, 32 68 C 44 65, 42 82, 30 82"
            fill="none"
            stroke="#0FA95A"
            strokeWidth="6"
            strokeLinecap="round"
          />

          {/* Back Legs */}
          <rect x="74" y="138" width="22" height="32" rx="9" fill="#066B3B" />
          <rect x="136" y="138" width="22" height="32" rx="9" fill="#066B3B" />

          {/* Back Ear */}
          <path d="M 148 56 C 154 32, 174 28, 178 46 Z" fill="#059669" />

          {/* Main Plump Body */}
          <ellipse cx="120" cy="100" rx="76" ry="56" fill="url(#pigBody)" />

          {/* Glossy Rim Highlight */}
          <ellipse cx="104" cy="70" rx="40" ry="13" fill="rgba(255,255,255,0.28)" transform="rotate(-10 104 70)" />

          {/* Front Legs */}
          <rect x="82" y="140" width="24" height="34" rx="10" fill="url(#pigBody)" />
          <rect x="142" y="140" width="24" height="34" rx="10" fill="url(#pigBody)" />

          {/* Front Ear */}
          <path d="M 158 58 C 168 30, 192 28, 190 54 Z" fill="url(#pigEar)" />

          {/* Coin Slot with Glowing Rim */}
          <rect x="97" y="42" width="46" height="9" rx="4.5" fill="#052E1C" stroke="#FCD34D" strokeWidth="1.5" />

          {/* Snout */}
          <ellipse cx="197" cy="102" rx="19" ry="22" fill="url(#pigSnout)" />
          <ellipse cx="193" cy="98" rx="3.2" ry="4.8" fill="#064E3B" />
          <ellipse cx="204" cy="98" rx="3.2" ry="4.8" fill="#064E3B" />

          {/* Happy Eye */}
          <circle cx="168" cy="82" r="5.5" fill="#052E1C" />
          <circle cx="169.8" cy="80.2" r="1.8" fill="#FFFFFF" />

          {/* Rosy Cheek */}
          <ellipse cx="172" cy="102" rx="8" ry="4.5" fill="rgba(255,255,255,0.28)" />
        </svg>
      </motion.div>
    </div>
  );
}

export function FinanceSavingsView({
  store,
  accountBalances,
  monthlyIncome,
  onUpdateStore,
  onNotify,
  onJumpToBudgets,
}: FinanceSavingsViewProps) {
  const sym = store.currencySymbol;
  const [dropAmount, setDropAmount] = useState(2500);
  const [dropNote, setDropNote] = useState('');
  const [speed, setSpeed] = useState<'calm' | 'steady' | 'rain'>('steady');
  const [burstKey, setBurstKey] = useState(0);
  const [sourceAccId, setSourceAccId] = useState(store.accounts[0]?.id ?? 'acc-bank');

  const savingsAccount: FinanceAccount | undefined =
    store.accounts.find((a) => a.type === 'savings') ?? store.accounts[0];

  const vaultBalance = savingsAccount
    ? accountBalances[savingsAccount.id] ?? savingsAccount.openingBalance
    : 0;
  const totalGoalSaved = store.goals.reduce((s, g) => s + g.currentAmount, 0);
  const totalGoalTarget = store.goals.reduce((s, g) => s + g.targetAmount, 0);
  const goalsPct = totalGoalTarget > 0 ? Math.round((totalGoalSaved / totalGoalTarget) * 100) : 0;

  const monthlySalary = store.monthlySalary ?? 0;
  const autoSavePct = store.autoSavePct ?? 20;
  const baseForAutoSave = monthlySalary > 0 ? monthlySalary : monthlyIncome;
  const monthlyAutoSaveAmt = Math.round((baseForAutoSave * autoSavePct) / 100);
  const yearlyProjected = vaultBalance + monthlyAutoSaveAmt * 12;
  const fiveYearProjected = vaultBalance + monthlyAutoSaveAmt * 60 * 1.18;

  const recentDrops = useMemo(() => {
    const savId = savingsAccount?.id;
    return [...store.transactions]
      .filter((t) => (savId && (t.toAccountId === savId || (t.accountId === savId && t.type === 'income'))) || t.category === 'Savings')
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
      .slice(0, 8);
  }, [store.transactions, savingsAccount?.id]);

  const handleDropIntoPiggy = () => {
    if (!Number.isFinite(dropAmount) || dropAmount <= 0) {
      onNotify('Slide or enter a positive amount to drop into your piggy bank.');
      return;
    }
    const targetAcc = savingsAccount ?? store.accounts[0];
    const fromAcc = store.accounts.find((a) => a.id === sourceAccId);
    const isTransfer = targetAcc && fromAcc && fromAcc.id !== targetAcc.id;

    const tx: FinanceTransaction = {
      id: `tx-piggy-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      description: dropNote.trim() || `Piggy Bank Deposit → ${targetAcc?.name ?? 'Savings'}`,
      amount: dropAmount,
      type: isTransfer ? 'transfer' : 'income',
      category: isTransfer ? 'Transfer' : 'Savings',
      accountId: isTransfer ? fromAcc.id : targetAcc?.id ?? 'acc-savings',
      toAccountId: isTransfer ? targetAcc.id : undefined,
      status: 'cleared',
      source: 'manual',
      createdAt: Date.now(),
    };

    // Also advance the first non-funded savings goal slightly if user has one? No, keep ledger clean!
    onUpdateStore({
      ...store,
      transactions: [tx, ...store.transactions],
    });
    setBurstKey((k) => k + 1);
    setDropNote('');
    onNotify(`Dropped ${formatMoney(dropAmount, sym)} into ${targetAcc?.name ?? 'Savings Vault'}!`);
  };

  return (
    <motion.div
      key="fin-savings-tab"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-5"
    >
      {/* Hero Split: Continuous Coin-Drop Piggy Bank + Instant Deposit Composer */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_1fr] gap-5 items-stretch">
        {/* Left: Live Piggy Bank Stage */}
        <InteractiveTiltCard
          maxTilt={2.5}
          spotlightColor="rgba(251,191,36,0.16)"
          className="rounded-[26px] border border-black/8 dark:border-white/[0.08] bg-gradient-to-br from-emerald-50/90 via-white/85 to-amber-50/70 dark:from-[#0E1E19]/90 dark:via-[#121923]/88 dark:to-[#1E1A12]/80 backdrop-blur-md p-6 flex flex-col justify-between"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-600 dark:text-amber-300">
                <Coins className="h-3.5 w-3.5" />
                <span>Continuous Savings Vault</span>
              </div>
              <AnimatedCounter
                value={vaultBalance}
                symbol={sym}
                className="block mt-1 text-3xl sm:text-[42px] font-bold tracking-tight leading-none"
              />
              <div className="mt-1.5 text-xs text-[#6B7280] dark:text-[#9BA3B0]">
                {savingsAccount?.name ?? 'Savings Vault'} · {store.goals.length} active goals ({goalsPct}% funded)
              </div>
            </div>

            {/* Coin Rain Speed Toggle */}
            <div className="flex items-center gap-1 rounded-xl bg-black/[0.05] dark:bg-white/[0.07] p-1 text-[10.5px] font-bold">
              {([
                { id: 'calm', label: 'Calm' },
                { id: 'steady', label: 'Steady' },
                { id: 'rain', label: 'Coin Rain' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSpeed(opt.id)}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    speed === opt.id
                      ? 'bg-amber-400 text-[#1E1504] shadow-xs'
                      : 'text-[#525866] dark:text-[#9BA3B0] hover:text-[#14161A] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <ContinuousPiggyBankAnimation speed={speed} burstKey={burstKey} />

          <div className="grid grid-cols-3 gap-3 pt-2 border-t border-black/8 dark:border-white/[0.08] text-center">
            <div>
              <div className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0]">Auto-Save / mo</div>
              <AnimatedCounter value={monthlyAutoSaveAmt} symbol={sym} className="block text-sm sm:text-base font-bold text-[#0AD167]" />
            </div>
            <div>
              <div className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0]">1-Year Outlook</div>
              <AnimatedCounter value={yearlyProjected} symbol={sym} className="block text-sm sm:text-base font-bold text-amber-500" />
            </div>
            <div>
              <div className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0]">5-Year Est.</div>
              <AnimatedCounter value={fiveYearProjected} symbol={sym} className="block text-sm sm:text-base font-bold text-sky-400" />
            </div>
          </div>
        </InteractiveTiltCard>

        {/* Right: Drop Coins Composer + Salary Auto-Save Rule */}
        <div className="flex flex-col gap-5">
          <div className="rounded-[26px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 backdrop-blur-md p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold flex items-center gap-2">
                <PiggyBank className="h-4.5 w-4.5 text-[#0AD167]" />
                <span>Drop Coins Into Savings</span>
              </h2>
              <span className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0]">Instant burst</span>
            </div>

            <DraggableAmountSlider
              label="Deposit Amount"
              value={dropAmount}
              min={100}
              max={100000}
              step={100}
              color="#F59E0B"
              formatValue={(v) => formatMoney(v, sym)}
              presets={[
                { label: '500', value: 500 },
                { label: '1K', value: 1000 },
                { label: '2.5K', value: 2500 },
                { label: '5K', value: 5000 },
                { label: '10K', value: 10000 },
                { label: '25K', value: 25000 },
              ]}
              onChange={setDropAmount}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <label className="space-y-1">
                <span className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0]">Source Wallet</span>
                <select
                  value={sourceAccId}
                  onChange={(e) => setSourceAccId(e.target.value)}
                  className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-white dark:bg-[#171D29] px-3 py-2 font-medium"
                >
                  {store.accounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({formatMoney(accountBalances[a.id] ?? 0, sym)})
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0]">Savings Note</span>
                <input
                  type="text"
                  value={dropNote}
                  onChange={(e) => setDropNote(e.target.value)}
                  placeholder="Weekly save, bonus..."
                  className="w-full rounded-xl border border-black/10 dark:border-white/12 bg-black/[0.02] dark:bg-white/[0.04] px-3 py-2"
                />
              </label>
            </div>

            <motion.button
              type="button"
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleDropIntoPiggy}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-emerald-500 text-[#11150C] font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 cursor-pointer"
            >
              <Coins className="h-4 w-4" />
              <span>Drop {formatMoney(dropAmount, sym)} into Piggy Bank</span>
            </motion.button>
          </div>

          {/* Salary Auto-Save Rule Slider */}
          <div className="rounded-[26px] border border-black/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#131823]/78 backdrop-blur-md p-5 space-y-3 flex-1 flex flex-col justify-between">
            <div className="space-y-1">
              <h3 className="text-sm font-bold flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-sky-400" />
                <span>Auto-Save Rule (% of Salary)</span>
              </h3>
              <p className="text-xs text-[#6B7280] dark:text-[#9BA3B0]">
                Based on {monthlySalary > 0 ? `${formatMoney(monthlySalary, sym)} monthly salary` : `${formatMoney(monthlyIncome, sym)} monthly income`}.
              </p>
            </div>

            <DraggableAmountSlider
              label="Save Percentage"
              value={autoSavePct}
              min={0}
              max={60}
              step={1}
              color="#0AD167"
              formatValue={(v) => `${v}% (${formatMoney(Math.round((baseForAutoSave * v) / 100), sym)}/mo)`}
              presets={[
                { label: '10%', value: 10 },
                { label: '20%', value: 20 },
                { label: '30%', value: 30 },
                { label: '50%', value: 50 },
              ]}
              onChange={(pct) => onUpdateStore({ ...store, autoSavePct: pct })}
            />
          </div>
        </div>
      </div>

      {/* Bottom Split: Goal Vaults Overview + Recent Drops History */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-[24px] border border-black/8 dark:border-white/[0.07] bg-white/80 dark:bg-[#131823]/75 backdrop-blur-md p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-base font-bold flex items-center gap-2">
              <Target className="h-4 w-4 text-[var(--echo-accent)]" />
              <span>Savings Goal Vaults</span>
            </h3>
            <button
              type="button"
              onClick={onJumpToBudgets}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#0AD167] hover:underline cursor-pointer"
            >
              <span>Manage Goals</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {store.goals.length === 0 ? (
            <p className="text-xs text-[#6B7280] dark:text-[#9BA3B0] py-6 text-center">
              No savings goals yet. Open Budgets &amp; Goals to create one.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {store.goals.map((g) => {
                const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
                const funded = pct >= 100;
                return (
                  <div
                    key={g.id}
                    className="rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-black/6 dark:border-white/[0.06] p-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="text-xs font-bold truncate flex items-center gap-1">
                        <span>{g.name}</span>
                        {funded && <CheckCircle2 className="h-3.5 w-3.5 text-[#0AD167] shrink-0" />}
                      </div>
                      <div className="text-[11px] font-semibold tabular-nums">
                        {formatMoney(g.currentAmount, sym)}
                      </div>
                      <div className="text-[10px] text-[#6B7280] dark:text-[#9BA3B0] tabular-nums">
                        of {formatMoney(g.targetAmount, sym)}
                      </div>
                    </div>
                    <AnimatedRingGauge percent={pct} size={50} strokeWidth={5.5} color={funded ? '#0AD167' : g.color} />
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-[24px] border border-black/8 dark:border-white/[0.07] bg-white/80 dark:bg-[#131823]/75 backdrop-blur-md p-5 space-y-4">
          <h3 className="text-base font-bold flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-400" />
            <span>Recent Piggy Bank Deposits</span>
          </h3>

          {recentDrops.length === 0 ? (
            <div className="py-8 text-center text-xs text-[#6B7280] dark:text-[#9BA3B0]">
              Your coin drops will appear here. Use the slider above to make your first savings deposit!
            </div>
          ) : (
            <div className="divide-y divide-black/6 dark:divide-white/[0.06]">
              {recentDrops.map((d) => (
                <div key={d.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="h-8 w-8 rounded-xl bg-amber-400/15 text-amber-500 flex items-center justify-center shrink-0">
                      <Wallet className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{d.description}</div>
                      <div className="text-[10.5px] text-[#6B7280] dark:text-[#9BA3B0] tabular-nums">{d.date}</div>
                    </div>
                  </div>
                  <span className="font-bold text-[#0AD167] tabular-nums whitespace-nowrap">
                    +{formatMoney(d.amount, sym)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
