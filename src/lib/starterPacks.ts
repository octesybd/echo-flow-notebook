import type { BuiltInColorKey, NoteFontKey } from '../types';

export interface StarterPackNote {
  title: string;
  content: string;
  color: BuiltInColorKey;
  font?: NoteFontKey;
  tags: string[];
  boardStatus?: 'todo' | 'in_progress' | 'done';
  wordGoal?: number;
}

export interface StarterVaultPack {
  id: string;
  name: string;
  folderName: string;
  audience: string;
  badge: string;
  swatch: string;
  description: string;
  priceHint: string;
  notes: StarterPackNote[];
}

export const STARTER_VAULT_PACKS: StarterVaultPack[] = [
  {
    id: 'bcs-university',
    name: 'BCS & University Exam Prep',
    folderName: 'BCS Prep',
    audience: 'Bangladesh students & job candidates',
    badge: 'Study Pack',
    swatch: '#4F86E8',
    description:
      'Syllabus tracker, daily revision log, Bangla & English essay outlines, and pre-formatted #flashcard decks ready for SM-2 active recall.',
    priceHint: 'Free Starter · Great for ৳99–৳299 Pro packs',
    notes: [
      {
        title: 'BCS Preliminary Master Syllabus',
        color: 'cobalt',
        tags: ['bcs', 'syllabus', 'study'],
        boardStatus: 'in_progress',
        content: `# BCS Preliminary Master Syllabus (200 Marks)

- [ ] **Bangla Language & Literature (35)** — ব্যাকরণ, প্রাচীন/মধ্য/আধুনিক যুগ
- [ ] **English Language & Literature (35)** — Grammar, Vocabulary, Elizabethan → Modern
- [ ] **Bangladesh Affairs (30)** — Liberation War 1971, Constitution, Economy
- [ ] **International Affairs (20)** — Geopolitics, UN, Treaties, Climate
- [ ] **Geography & Disaster Management (10)**
- [ ] **General Science (15)** & **Computer/IT (15)**
- [ ] **Math (15)** & **Mental Ability (15)**
- [ ] **Ethics & Good Governance (10)**

Link daily notes back here using [[Daily BCS Revision Log]] and [[High-Yield BCS Flashcards]].`,
      },
      {
        title: 'High-Yield BCS Flashcards',
        color: 'sage',
        tags: ['bcs', 'flashcard', 'study'],
        content: `# High-Yield BCS Flashcards #flashcard

Q: In which year was the Constitution of Bangladesh adopted by the Constituent Assembly?
A: 4 November 1972 (effective from 16 December 1972).

Q: {{c1::Article 27}} of the Constitution guarantees equality before the law.
A: Article 27 — All citizens are equal before law and entitled to equal protection of law.

Q: Who wrote *Bidrohi* (বিদ্রোহী)?
A: Kazi Nazrul Islam (first published in *Bijli*, January 1922).

Q: What is the SI unit of electric potential difference?
A: Volt (Joule per Coulomb).`,
      },
      {
        title: 'Daily BCS Revision Log',
        color: 'amber',
        tags: ['bcs', 'routine'],
        wordGoal: 250,
        content: `# Daily BCS Revision Log

## Today's Focus Block (2h)
- Morning: Read 1 chapter from [[BCS Preliminary Master Syllabus]]
- Afternoon: 30 minutes of [[High-Yield BCS Flashcards]]
- Evening: Solve 1 full previous-year MCQ set & log weak topics below.

## Mistakes to Review Tomorrow
- `,
      },
    ],
  },
  {
    id: 'mbbs-study',
    name: 'MBBS Clinical & Ward Vault',
    folderName: 'MBBS Vault',
    audience: 'Medical students & interns',
    badge: 'Medical Pack',
    swatch: '#E06C75',
    description:
      'Structured ward case clerkship template, pharmacology drug cards (#flashcard), and viva high-yield summary sheets.',
    priceHint: 'Free Starter · Great for ৳199–৳499 clinical packs',
    notes: [
      {
        title: 'Ward Case Clerkship Template',
        color: 'rose',
        tags: ['mbbs', 'ward', 'template'],
        content: `# Ward Case Sheet — [Patient Initials / Age / Sex]

## Presenting Complaints (PC)
- 

## History of Presenting Illness (HOPI)
- Onset, duration, progression, aggravating/relieving factors

## Examination Findings
- **General:** Pulse, BP, Temp, RR, Anemia/Jaundice/Cyanosis/Clubbing/Edema
- **Systemic:** CVS / RS / Abdomen / CNS

## Provisional & Differential Diagnosis
1. 
2. 

## Investigations & Management Plan
- [ ] Link relevant drug notes from [[High-Yield Pharmacology Cards]]`,
      },
      {
        title: 'High-Yield Pharmacology Cards',
        color: 'teal',
        tags: ['mbbs', 'pharmacology', 'flashcard'],
        content: `# High-Yield Pharmacology Cards #flashcard

Q: Drug of choice for acute anaphylaxis?
A: Intramuscular **Adrenaline (Epinephrine)** 1:1000 (0.5 mg in adults) into anterolateral thigh.

Q: First-line antidote for Paracetamol (Acetaminophen) toxicity?
A: {{c1::N-acetylcysteine (NAC)}} — replenishes hepatic glutathione stores.

Q: Mechanism of action of Loop Diuretics (e.g., Furosemide)?
A: Inhibits Na⁺-K⁺-2Cl⁻ cotransporter in the thick ascending limb of the Loop of Henle.`,
      },
      {
        title: 'Final Prof Viva Checklist',
        color: 'violet',
        tags: ['mbbs', 'viva', 'exam'],
        boardStatus: 'todo',
        content: `# Final Prof Viva Checklist

- [ ] Practice 5 short cases aloud using [[Ward Case Clerkship Template]]
- [ ] Revise emergency drug doses from [[High-Yield Pharmacology Cards]]
- [ ] Review ECG basics & chest X-ray systematic approach`,
      },
    ],
  },
  {
    id: 'freelancer-os',
    name: 'Freelancer Client OS',
    folderName: 'Clients',
    audience: 'Designers, developers & agencies',
    badge: 'Business Pack',
    swatch: '#5EA37A',
    description:
      'Client proposal brief, scope-creep guardrails, invoice/payment tracker (bKash/Payoneer/Wise), and handoff checklist.',
    priceHint: 'Free Starter · Great for $9–$19 creator packs',
    notes: [
      {
        title: 'Client Discovery & Proposal Brief',
        color: 'sage',
        tags: ['freelance', 'client', 'proposal'],
        boardStatus: 'in_progress',
        content: `# Client Discovery — [Client Name]

## Core Goal & Success Metric
- What problem costs them time or money right now?

## Deliverables & Timeline
| Milestone | Deliverable | Due | Fee |
| --- | --- | --- | --- |
| M1 | Wireframes / Strategy | Week 1 | 40% |
| M2 | Final Build & QA | Week 3 | 60% |

## Scope Boundaries (Prevent Creep)
- Includes 2 revision rounds. Extra features quoted separately.
- Track invoices in [[Payment & Invoice Ledger]].`,
      },
      {
        title: 'Payment & Invoice Ledger',
        color: 'amber',
        tags: ['freelance', 'finance', 'invoices'],
        content: `# Payment & Invoice Ledger

| Client | Invoice # | Amount | Method (bKash/Wise/Bank) | Status |
| --- | --- | --- | --- | --- |
| Sample Co | INV-001 | $450 | Wise | Paid |

- [ ] Follow up on unpaid invoices every Friday
- [ ] Archive completed projects & request a short testimonial`,
      },
      {
        title: 'Project Handoff Checklist',
        color: 'cobalt',
        tags: ['freelance', 'handoff'],
        boardStatus: 'todo',
        content: `# Project Handoff Checklist

- [ ] Final files exported & organized
- [ ] Client walkthrough video (2–3 min) recorded
- [ ] Final payment confirmed in [[Payment & Invoice Ledger]]
- [ ] Ask for referral / LinkedIn recommendation`,
      },
    ],
  },
  {
    id: 'indie-founder',
    name: 'Indie Founder Launch Kit',
    folderName: 'Founder OS',
    audience: 'Solo SaaS & software makers',
    badge: 'Startup Pack',
    swatch: '#E5A235',
    description:
      'Product positioning memo, launch day marketing playbook, user feedback inbox, and release changelog template.',
    priceHint: 'Free Starter · Great for indie makers',
    notes: [
      {
        title: 'Product Positioning One-Pager',
        color: 'amber',
        tags: ['founder', 'strategy'],
        content: `# Product Positioning One-Pager

- **Who is it for?** 
- **Painful status quo:** 
- **Our sharp edge:** 
- **One-line pitch:** 
- **Pricing tier:** Free Starter + One-Time Pro License (Ed25519 offline key)

Connect launch tasks to [[Launch Week Playbook]].`,
      },
      {
        title: 'Launch Week Playbook',
        color: 'cobalt',
        tags: ['founder', 'marketing', 'launch'],
        boardStatus: 'in_progress',
        content: `# Launch Week Playbook

- [ ] Record 60–110s demo video (16:9 YouTube/FB + 9:16 Reels)
- [ ] Publish clean release notes & downloadable installer
- [ ] Post founder story in 3 relevant communities (LinkedIn, FB groups, Reddit)
- [ ] Offer early-bird Pro code to the first 25 supporters
- [ ] Log every comment & feature request inside [[User Feedback Inbox]]`,
      },
      {
        title: 'User Feedback Inbox',
        color: 'violet',
        tags: ['founder', 'feedback'],
        content: `# User Feedback Inbox

## Pain Points Mentioned 3+ Times
- 

## Quick Wins (< 1 hour)
- [ ] 

## Ideas Parked for Next Major Release
- `,
      },
    ],
  },
];

export function buildEchoVaultPackJson(pack: StarterVaultPack): string {
  const now = Date.now();
  return JSON.stringify(
    {
      format: 'echoflow-vault-pack',
      version: '3.5.0',
      packId: pack.id,
      name: pack.name,
      exportedAt: new Date(now).toISOString(),
      folder: pack.folderName,
      notes: pack.notes.map((n, idx) => ({
        id: `pack-${pack.id}-${idx}-${now}`,
        title: n.title,
        content: n.content,
        category: pack.folderName,
        tags: n.tags,
        color: n.color,
        font: n.font ?? 'sans',
        fontSize: 16,
        lineHeight: 1.65,
        pinned: idx === 0,
        archived: false,
        boardStatus: n.boardStatus,
        wordGoal: n.wordGoal,
        isEncrypted: false,
        attachments: [],
        createdAt: now - (pack.notes.length - idx) * 1000,
        updatedAt: now - (pack.notes.length - idx) * 1000,
      })),
    },
    null,
    2
  );
}
