import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  Landmark,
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
 * Handcrafted traditional Terracotta Clay Coin Bank ("Matir Bank").
 * Pure geometric pottery silhouette with ornamental diamond rim band —
 * zero animal or human figures anywhere. Gleaming gold coins drop endlessly
 * into the brass-rimmed slot with elastic bounce and shimmering impact ripples.
 */
export function ContinuousClayBankAnimation({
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
      xDrift: ((i % 3) - 1) * (compact ? 6 : 11),
      size: compact ? 18 : i % 2 === 0 ? 28 : 23,
      rotateStart: i % 2 === 0 ? -24 : 22,
    }));
  }, [speed, compact]);

  const bounceDur = speed === 'rain' ? 0.56 : speed === 'steady' ? 0.76 : 1.28;

  return (
    <div
      className={`relative flex items-center justify-center select-none overflow-hidden ${
        compact ? 'h-32 w-full' : 'h-[310px] sm:h-[345px] w-full'
      }`}
    >
      {/* Warm Ambient Terracotta + Gold Glow */}
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.09, 1], opacity: [0.34, 0.56, 0.34] }}
        transition={{ duration: 4.2, repeat: Infinity, ease: 'easeInOut' }}
        className={`pointer-events-none absolute rounded-full blur-3xl ${
          compact ? 'h-24 w-24' : 'h-64 w-64'
        }`}
        style={{
          background:
            'radial-gradient(circle, rgba(245,181,46,0.4) 0%, rgba(210,105,58,0.28) 52%, transparent 74%)',
        }}
      />

      {/* Subtle Floating Shimmer Motes */}
      {!compact &&
        [
          { left: '20%', top: '26%', delay: 0, s: 4 },
          { left: '78%', top: '22%', delay: 0.9, s: 5 },
          { left: '15%', top: '62%', delay: 1.5, s: 3.5 },
          { left: '84%', top: '56%', delay: 2.1, s: 4 },
        ].map((m, idx) => (
          <motion.span
            key={idx}
            aria-hidden="true"
            animate={{ y: [-6, -22, -6], opacity: [0.22, 0.78, 0.22] }}
            transition={{ duration: 3.5, delay: m.delay, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute rounded-full bg-amber-300"
            style={{ left: m.left, top: m.top, width: m.s, height: m.s }}
          />
        ))}

      {/* Infinite Falling Gold Coins */}
      <div
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-10 ${
          compact ? 'top-0 h-[55%] w-16' : 'top-0 h-[53%] w-28'
        }`}
      >
        {coins.map((c) => (
          <motion.div
            key={`${speed}-${c.id}`}
            initial={{ y: -26, x: c.xDrift, opacity: 0, rotate: c.rotateStart, scale: 0.92 }}
            animate={{
              y: compact ? [-22, 52, 60] : [-30, 128, 148],
              x: [c.xDrift, c.xDrift * 0.14, 0],
              opacity: [0, 1, 1, 0],
              rotate: [c.rotateStart, 0, 10],
              scale: [0.92, 1, 0.82],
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
            <svg viewBox="0 0 36 36" className="w-full h-full drop-shadow-[0_4px_8px_rgba(245,158,11,0.52)]">
              <defs>
                <radialGradient id={`clayCoin-${compact ? 'c' : 'f'}-${c.id}`} cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#FFF7C2" />
                  <stop offset="45%" stopColor="#FBBF24" />
                  <stop offset="85%" stopColor="#D97706" />
                  <stop offset="100%" stopColor="#92400E" />
                </radialGradient>
              </defs>
              <circle
                cx="18"
                cy="18"
                r="16"
                fill={`url(#clayCoin-${compact ? 'c' : 'f'}-${c.id})`}
                stroke="#FEF08A"
                strokeWidth="1.5"
              />
              <circle
                cx="18"
                cy="18"
                r="11.5"
                fill="none"
                stroke="#B45309"
                strokeWidth="1"
                strokeDasharray="2 1.5"
                opacity="0.65"
              />
              {/* Crisp Geometric 8-Point Star Crest (no figures) */}
              <polygon
                points="18,11 19.8,15.2 24.4,15.4 20.9,18.2 22.1,22.6 18,20.1 13.9,22.6 15.1,18.2 11.6,15.4 16.2,15.2"
                fill="#78350F"
                opacity="0.72"
              />
            </svg>
          </motion.div>
        ))}

        {/* Celebratory Burst Coins on Manual Deposit */}
        {burstKey > 0 &&
          [0, 1, 2, 3, 4].map((b) => (
            <motion.div
              key={`burst-${burstKey}-${b}`}
              initial={{ y: -22, x: (b - 2) * (compact ? 9 : 20), opacity: 1, scale: 0.72, rotate: (b - 2) * 18 }}
              animate={{
                y: compact ? 62 : 154,
                x: 0,
                opacity: [1, 1, 0],
                scale: [0.85, 1.08, 0.68],
                rotate: (b - 2) * -14,
              }}
              transition={{ duration: 0.85, delay: b * 0.08, ease: [0.35, 0, 0.85, 0.55] }}
              className="absolute left-1/2 -translate-x-1/2"
              style={{ width: compact ? 15 : 23, height: compact ? 15 : 23 }}
            >
              <svg viewBox="0 0 36 36" className="w-full h-full drop-shadow-[0_0_10px_rgba(251,191,36,0.85)]">
                <circle cx="18" cy="18" r="16" fill="#FBBF24" stroke="#FEF9C3" strokeWidth="2" />
                <polygon
                  points="18,10 20.5,15.5 26,18 20.5,20.5 18,26 15.5,20.5 10,18 15.5,15.5"
                  fill="#78350F"
                />
              </svg>
            </motion.div>
          ))}
      </div>

      {/* Golden Impact Ripple Ring over the Clay Vessel Slot */}
      <motion.div
        aria-hidden="true"
        animate={{ scale: [0.4, 1.85], opacity: [0.85, 0] }}
        transition={{ duration: bounceDur, repeat: Infinity, ease: 'easeOut' }}
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 z-20 rounded-full border-2 border-amber-300 ${
          compact ? 'top-[46%] h-2.5 w-7' : 'top-[46%] h-4 w-14'
        }`}
      />

      {/* Elastic Handcrafted Terracotta Clay Bank ("Matir Bank") SVG */}
      <motion.div
        animate={{
          y: [0, compact ? 2.5 : 4.5, 0],
          scaleX: [1, 1.028, 0.992, 1],
          scaleY: [1, 0.962, 1.018, 1],
        }}
        transition={{
          duration: bounceDur,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className={`relative z-20 origin-bottom ${
          compact ? 'mt-12 w-24 h-20' : 'mt-28 w-56 sm:w-64 h-48 sm:h-52'
        }`}
      >
        <svg viewBox="0 0 240 205" className="w-full h-full drop-shadow-[0_24px_34px_rgba(68,26,10,0.42)]">
          <defs>
            {/* Rich kiln-fired terracotta pottery body gradient */}
            <radialGradient id={`clayBody-${compact ? 'c' : 'f'}`} cx="34%" cy="32%" r="72%">
              <stop offset="0%" stopColor="#EC9662" />
              <stop offset="32%" stopColor="#CE6333" />
              <stop offset="68%" stopColor="#9E3F1B" />
              <stop offset="100%" stopColor="#5C200B" />
            </radialGradient>

            {/* Crown dome top cap gradient */}
            <linearGradient id={`clayTop-${compact ? 'c' : 'f'}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F4B284" />
              <stop offset="55%" stopColor="#C95E2E" />
              <stop offset="100%" stopColor="#7C2D12" />
            </linearGradient>

            {/* Base pottery ring */}
            <linearGradient id={`clayBase-${compact ? 'c' : 'f'}`} x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#853416" />
              <stop offset="100%" stopColor="#431607" />
            </linearGradient>

            {/* Cream & Gold ornamental frieze band */}
            <linearGradient id={`goldBand-${compact ? 'c' : 'f'}`} x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#7C2D12" />
              <stop offset="28%" stopColor="#FCD34D" />
              <stop offset="50%" stopColor="#FEF3C7" />
              <stop offset="72%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#7C2D12" />
            </linearGradient>

            <clipPath id={`vesselClip-${compact ? 'c' : 'f'}`}>
              <path d="M 88 46 C 50 56, 30 92, 34 130 C 37 162, 68 182, 120 182 C 172 182, 203 162, 206 130 C 210 92, 190 56, 152 46 Z" />
            </clipPath>
          </defs>

          {/* Ground Contact Shadow */}
          <ellipse cx="120" cy="190" rx="70" ry="10" fill="rgba(0,0,0,0.3)" />

          {/* Hand-Thrown Terracotta Foot Ring */}
          <path
            d="M 78 175 L 86 186 C 98 190, 142 190, 154 186 L 162 175 Z"
            fill={`url(#clayBase-${compact ? 'c' : 'f'})`}
          />
          <ellipse cx="120" cy="186" rx="34" ry="4" fill="#321005" opacity="0.55" />

          {/* Main Rounded Matir Bank Pottery Body */}
          <path
            d="M 88 46 C 50 56, 30 92, 34 130 C 37 162, 68 182, 120 182 C 172 182, 203 162, 206 130 C 210 92, 190 56, 152 46 Z"
            fill={`url(#clayBody-${compact ? 'c' : 'f'})`}
          />

          {/* Subtle Lathe Pottery Rings & Ornamental Geometric Band (Clipped to Body) */}
          <g clipPath={`url(#vesselClip-${compact ? 'c' : 'f'})`}>
            {/* Subtle horizontal wheel-thrown ridges */}
            <path d="M 28 76 Q 120 92 212 76" fill="none" stroke="rgba(255,232,205,0.16)" strokeWidth="2.5" />
            <path d="M 26 146 Q 120 164 214 146" fill="none" stroke="rgba(68,24,8,0.28)" strokeWidth="3" />

            {/* Decorative Cream & Burnished-Gold Geometric Band (Zero figures) */}
            <path
              d="M 22 104 Q 120 124 218 104 L 218 128 Q 120 148 22 128 Z"
              fill="rgba(85,29,10,0.46)"
            />
            <path
              d="M 22 104 Q 120 124 218 104"
              fill="none"
              stroke={`url(#goldBand-${compact ? 'c' : 'f'})`}
              strokeWidth="2.2"
            />
            <path
              d="M 22 128 Q 120 148 218 128"
              fill="none"
              stroke={`url(#goldBand-${compact ? 'c' : 'f'})`}
              strokeWidth="2.2"
            />

            {/* Crisp Repeating Islamic-Inspired Diamond Motifs */}
            {[46, 70, 95, 120, 145, 170, 194].map((x) => {
              const norm = (x - 120) / 98;
              const cy = 126 - norm * norm * 11;
              return (
                <g key={x}>
                  <polygon
                    points={`${x},${cy - 8} ${x + 8},${cy} ${x},${cy + 8} ${x - 8},${cy}`}
                    fill="none"
                    stroke="#FDE68A"
                    strokeWidth="1.5"
                    opacity="0.92"
                  />
                  <circle cx={x} cy={cy} r="2.2" fill="#FEF3C7" opacity="0.9" />
                </g>
              );
            })}

            {/* Kiln-fired ceramic glossy sheen on left curve */}
            <ellipse
              cx="74"
              cy="94"
              rx="18"
              ry="42"
              fill="rgba(255,244,230,0.16)"
              transform="rotate(-14 74 94)"
            />
            <ellipse
              cx="69"
              cy="86"
              rx="7"
              ry="20"
              fill="rgba(255,255,255,0.22)"
              transform="rotate(-14 69 86)"
            />

            {/* Deep warm bottom rim occlusion */}
            <ellipse cx="120" cy="178" rx="88" ry="20" fill="rgba(45,14,5,0.34)" />
          </g>

          {/* Upper Rolled Ceramic Shoulder Collar */}
          <ellipse cx="120" cy="49" rx="46" ry="13" fill="#6F260E" />
          <ellipse cx="120" cy="46" rx="44" ry="12" fill={`url(#clayTop-${compact ? 'c' : 'f'})`} />
          <ellipse cx="120" cy="45" rx="37" ry="9" fill="none" stroke="#FDE68A" strokeWidth="1.2" opacity="0.6" />

          {/* Carved Brass-Rimmed Coin Slot */}
          <rect
            x="96"
            y="40.5"
            width="48"
            height="9.5"
            rx="4.75"
            fill="#270C04"
            stroke="#FCD34D"
            strokeWidth="1.7"
          />
          <line x1="102" y1="45" x2="138" y2="45" stroke="#0C0301" strokeWidth="3.2" strokeLinecap="round" />

          {/* Subtle Speckled Clay Grain Dots */}
          {[
            [92, 68], [148, 72], [80, 152], [160, 156], [116, 162], [134, 64],
          ].map(([cx, cy], idx) => (
            <circle key={idx} cx={cx} cy={cy} r="1.4" fill="rgba(68,20,7,0.35)" />
          ))}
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
      .filter(
        (t) =>
          (savId && (t.toAccountId === savId || (t.accountId === savId && t.type === 'income'))) ||
          t.category === 'Savings'
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
      .slice(0, 8);
  }, [store.transactions, savingsAccount?.id]);

  const handleDropIntoClayBank = () => {
    if (!Number.isFinite(dropAmount) || dropAmount <= 0) {
      onNotify('Slide or enter a positive amount to drop into your Clay Bank.');
      return;
    }
    const targetAcc = savingsAccount ?? store.accounts[0];
    const fromAcc = store.accounts.find((a) => a.id === sourceAccId);
    const isTransfer = targetAcc && fromAcc && fromAcc.id !== targetAcc.id;

    const tx: FinanceTransaction = {
      id: `tx-clay-${Date.now()}`,
      date: new Date().toISOString().slice(0, 10),
      description: dropNote.trim() || `Clay Bank Deposit → ${targetAcc?.name ?? 'Savings'}`,
      amount: dropAmount,
      type: isTransfer ? 'transfer' : 'income',
      category: isTransfer ? 'Transfer' : 'Savings',
      accountId: isTransfer ? fromAcc.id : targetAcc?.id ?? 'acc-savings',
      toAccountId: isTransfer ? targetAcc.id : undefined,
      status: 'cleared',
      source: 'manual',
      createdAt: Date.now(),
    };

    onUpdateStore({
      ...store,
      transactions: [tx, ...store.transactions],
    });
    setBurstKey((k) => k + 1);
    setDropNote('');
    onNotify(`Dropped ${formatMoney(dropAmount, sym)} into ${targetAcc?.name ?? 'Clay Savings Bank'}!`);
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
      {/* Hero Split: Terracotta Clay Bank Stage + Instant Coin-Drop Composer */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_1fr] gap-5 items-stretch">
        <InteractiveTiltCard
          maxTilt={2.5}
          spotlightColor="rgba(217,119,6,0.18)"
          className="rounded-[26px] border border-black/8 dark:border-white/[0.08] bg-gradient-to-br from-orange-50/90 via-white/85 to-amber-50/75 dark:from-[#211510]/90 dark:via-[#141720]/88 dark:to-[#1F1A12]/82 backdrop-blur-md p-6 flex flex-col justify-between"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B84E24] dark:text-amber-300">
                <Coins className="h-3.5 w-3.5" />
                <span>Terracotta Clay Savings Bank</span>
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

            {/* Coin Drop Rhythm Selector */}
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
                      ? 'bg-[#C35428] text-white shadow-xs'
                      : 'text-[#525866] dark:text-[#9BA3B0] hover:text-[#14161A] dark:hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <ContinuousClayBankAnimation speed={speed} burstKey={burstKey} />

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
                <Landmark className="h-4 w-4 text-[#C35428] dark:text-amber-400" />
                <span>Drop Coins Into Clay Bank</span>
              </h2>
              <span className="text-[11px] text-[#6B7280] dark:text-[#9BA3B0]">Instant burst</span>
            </div>

            <DraggableAmountSlider
              label="Deposit Amount"
              value={dropAmount}
              min={100}
              max={100000}
              step={100}
              color="#D97706"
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
              onClick={handleDropIntoClayBank}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#C35428] via-[#D97706] to-[#10B981] text-white font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-amber-600/20 cursor-pointer"
            >
              <Coins className="h-4 w-4" />
              <span>Drop {formatMoney(dropAmount, sym)} into Clay Bank</span>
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
            <span>Recent Clay Bank Deposits</span>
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
                    <span className="h-8 w-8 rounded-xl bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0">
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
