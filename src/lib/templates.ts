import type { NoteColorKey, NoteFontKey } from '../types';

export interface NoteTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  color: NoteColorKey;
  font: NoteFontKey;
  tags: string[];
  folderHint?: string;
  coverId?: string;
  iconKey?: string;
  wordGoal?: number;
  buildTitle: (vars?: TemplateVariables) => string;
  buildContent: (vars?: TemplateVariables) => string;
}

export interface TemplateVariables {
  date: string;
  isoDate: string;
  weekday: string;
  time: string;
  hijriDate: string;
  folder: string;
  author: string;
}

export function getHijriDateLabel(now = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-TN-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(now);
  } catch {
    return 'Hijri date unavailable';
  }
}

export function buildTemplateVariables(
  overrides?: Partial<TemplateVariables>
): TemplateVariables {
  const now = new Date();
  return {
    date: now.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }),
    isoDate: now.toISOString().slice(0, 10),
    weekday: now.toLocaleDateString(undefined, { weekday: 'long' }),
    time: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    hijriDate: getHijriDateLabel(now),
    folder: overrides?.folder || 'Personal',
    author: overrides?.author || 'Me',
    ...overrides,
  };
}

export function resolveTemplateVariables(
  raw: string,
  vars: TemplateVariables
): string {
  return raw
    .replace(/\{\{\s*date\s*\}\}/gi, vars.date)
    .replace(/\{\{\s*isoDate\s*\}\}/gi, vars.isoDate)
    .replace(/\{\{\s*weekday\s*\}\}/gi, vars.weekday)
    .replace(/\{\{\s*time\s*\}\}/gi, vars.time)
    .replace(/\{\{\s*hijriDate\s*\}\}/gi, vars.hijriDate)
    .replace(/\{\{\s*folder\s*\}\}/gi, vars.folder)
    .replace(/\{\{\s*author\s*\}\}/gi, vars.author);
}

export const NOTE_TEMPLATES: NoteTemplate[] = [
  {
    id: 'tpl-meeting',
    name: 'Meeting Minutes',
    description: 'Agenda, attendees, decisions, and actionable owner table with date & Hijri stamp.',
    category: 'Meetings',
    color: 'teal',
    font: 'sans',
    tags: ['meeting', 'agenda'],
    folderHint: 'Work',
    coverId: 'dawn-silk',
    iconKey: 'briefcase',
    buildTitle: (v) => {
      const vars = v ?? buildTemplateVariables({ folder: 'Work' });
      return `Meeting Minutes — ${vars.isoDate}`;
    },
    buildContent: (v) => {
      const vars = v ?? buildTemplateVariables({ folder: 'Work' });
      return `## Overview
- **Date:** {{weekday}}, {{date}} · {{time}}
- **Hijri Date:** {{hijriDate}}
- **Folder:** {{folder}} · **Recorded by:** {{author}}
- **Attendees:** 
- **Goal:** 

> [!INFO] Context
> Link related notes using \`[[Note Title]]\`.

## Agenda
1. Quick status check-in
2. Key blockers & trade-offs
3. Decisions required today

## Discussion Notes
- 

## Action Items

| Task | Owner | Due Date | Status |
| :--- | :--- | :--- | :--- |
| Follow up on proposal | {{author}} | Next Tue | In progress |
| Share summary with team | Team | Tomorrow | Pending |

:::toggle Raw scratch notes
Add unedited notes or copied messages here to keep the top clean.
:::`.replace(/\{\{.+?\}\}/g, (m) => resolveTemplateVariables(m, vars));
    },
  },
  {
    id: 'tpl-cornell',
    name: 'Cornell Lecture Notes',
    description: 'Structured cues, formula slot, diagram map, and bottom-line summary for students.',
    category: 'Study',
    color: 'violet',
    font: 'serif',
    tags: ['study', 'cornell', 'lecture'],
    folderHint: 'Study',
    coverId: 'starlight-indigo',
    iconKey: 'study',
    wordGoal: 400,
    buildTitle: (v) => {
      const vars = v ?? buildTemplateVariables({ folder: 'Study' });
      return `Cornell Lecture — ${vars.date}`;
    },
    buildContent: (v) => {
      const vars = v ?? buildTemplateVariables({ folder: 'Study' });
      return `> [!NOTE] Lecture Metadata
> **Date:** {{weekday}}, {{date}} · **Hijri:** {{hijriDate}}
> **Course / Instructor:** Add course name · **Folder:** {{folder}}

## Cues & Key Questions

| Cue / Exam Question | Detailed Explanation |
| :--- | :--- |
| What is the core principle? | Write concise explanation in your own words. |
| How does it connect to earlier topics? | Add real example or \`[[Related Note]]\`. |
| What could appear on the exam? | Turn into a flashcard using \`Q::A\`. |

## Formula / Theorem
$$E = mc^2$$

## Concept Map
\`\`\`mermaid
flowchart LR
  A[Core Principle] --> B[Evidence / Proof]
  A --> C[Common Pitfall]
  B --> D[Exam Takeaway]
\`\`\`

## Quick Flashcards
Core definition of today's topic::Write your 1-line active recall answer here.

## Bottom-Line Summary
Summarize the entire lecture in 2–3 sentences without looking above.`.replace(/\{\{.+?\}\}/g, (m) => resolveTemplateVariables(m, vars));
    },
  },
  {
    id: 'tpl-lab-report',
    name: 'Lab Report',
    description: 'Hypothesis, apparatus, observation table, error analysis, and conclusion.',
    category: 'Study',
    color: 'cobalt',
    font: 'sans',
    tags: ['lab', 'science', 'report'],
    folderHint: 'Study',
    coverId: 'editorial-blueprint',
    iconKey: 'lab',
    wordGoal: 450,
    buildTitle: (v) => {
      const vars = v ?? buildTemplateVariables({ folder: 'Study' });
      return `Lab Report — ${vars.isoDate}`;
    },
    buildContent: (v) => {
      const vars = v ?? buildTemplateVariables({ folder: 'Study' });
      return `## Experiment Details
- **Date:** {{date}} ({{hijriDate}})
- **Author:** {{author}} · **Folder:** {{folder}}
- **Experiment No.:** 

## Objective & Hypothesis
State the clear hypothesis and expected measurable outcome.

## Apparatus & Reagents
- Item 1
- Item 2

## Observations & Readings

| Trial | Independent Var | Measured Value | Unit | Notes |
| :---: | :---: | :---: | :---: | :--- |
| 1 | 0.0 | 0.0 | — | Baseline |
| 2 | 1.0 | 0.0 | — | — |
| 3 | 2.0 | 0.0 | — | — |

## Calculations & Error Analysis
$$\\text{Percent Error} = \\left|\\frac{\\text{Observed} - \\text{Expected}}{\\text{Expected}}\\right| \\times 100\\%$$

## Conclusion
Summarize findings and what you would improve next run.`.replace(/\{\{.+?\}\}/g, (m) => resolveTemplateVariables(m, vars));
    },
  },
  {
    id: 'tpl-book-summary',
    name: 'Book Summary',
    description: 'Capture key ideas, favorite quotes, chapter highlights, and personal takeaways.',
    category: 'Reading',
    color: 'amber',
    font: 'serif',
    tags: ['book', 'summary', 'reading'],
    folderHint: 'Ideas',
    coverId: 'amber-dusk',
    iconKey: 'book',
    wordGoal: 350,
    buildTitle: () => `Book Summary — Title`,
    buildContent: (v) => {
      const vars = v ?? buildTemplateVariables({ folder: 'Ideas' });
      return `## Book Snapshot
- **Author:** 
- **Finished:** {{date}} · **Hijri:** {{hijriDate}}
- **Rating:** ⭐⭐⭐⭐ / 5 · **Folder:** {{folder}}

## Core Thesis (In 3 Sentences)
What is the single most unforgettable argument in this book?

## Top 3 Takeaways
1. **Idea 1:** 
2. **Idea 2:** 
3. **Idea 3:** 

## Favorite Quotes
> “Paste a passage worth remembering for years.” — p. 

## How I Will Apply This
- [ ] One concrete action this week
- [ ] Link to related note: \`[[ ]]\``.replace(/\{\{.+?\}\}/g, (m) => resolveTemplateVariables(m, vars));
    },
  },
  {
    id: 'tpl-journal',
    name: 'Daily Journal & Gratitude',
    description: 'Morning intentions, Hijri date stamp, gratitude trio, mood, and evening wind-down.',
    category: 'Journal',
    color: 'sage',
    font: 'caveat',
    tags: ['journal', 'daily', 'gratitude'],
    folderHint: 'Personal',
    coverId: 'emerald-canopy',
    iconKey: 'feather',
    wordGoal: 300,
    buildTitle: (v) => {
      const vars = v ?? buildTemplateVariables({ folder: 'Personal' });
      return `Journal · ${vars.date}`;
    },
    buildContent: (v) => {
      const vars = v ?? buildTemplateVariables({ folder: 'Personal' });
      return `> **{{weekday}}, {{date}}** · {{hijriDate}} · {{time}}

## Morning Intentions
One thing that would make today feel peaceful and meaningful:
- 

### Three Gratitudes
1. 
2. 
3. 

## Focus Priorities
- [ ] Primary deep work block
- [ ] Pray & hydrate calmly
- [ ] Reach out to someone I care about

## Evening Reflection
What energized me today?

What can I let go of before tomorrow?`.replace(/\{\{.+?\}\}/g, (m) => resolveTemplateVariables(m, vars));
    },
  },
  {
    id: 'tpl-project-brief',
    name: 'Project Brief',
    description: 'Problem statement, success metrics, milestone table, and key risk callout.',
    category: 'Work',
    color: 'cobalt',
    font: 'sans',
    tags: ['project', 'brief'],
    folderHint: 'Work',
    coverId: 'ocean-tide',
    iconKey: 'rocket',
    wordGoal: 500,
    buildTitle: (v) => {
      const vars = v ?? buildTemplateVariables({ folder: 'Work' });
      return `Project Brief — ${vars.isoDate}`;
    },
    buildContent: (v) => {
      const vars = v ?? buildTemplateVariables({ folder: 'Work' });
      return `## Overview
- **Started:** {{date}} ({{hijriDate}}) · **Lead:** {{author}} · **Folder:** {{folder}}

## Problem Statement
What user or business pain are we solving, and why now?

## Success Metrics
- Metric 1: 
- Metric 2: 

## Milestones

| Phase | Deliverable | Target | Owner |
| :--- | :--- | :--- | :--- |
| Discovery | Research & spec | Week 1 | {{author}} |
| Build | Functional MVP | Week 3 | Eng |
| Launch | Release & retro | Week 4 | All |

> [!WARNING] Key Risks
> Outline assumptions, dependencies, and mitigation steps.`.replace(/\{\{.+?\}\}/g, (m) => resolveTemplateVariables(m, vars));
    },
  },
  {
    id: 'tpl-weekly-review',
    name: 'Weekly Review',
    description: 'Celebrate wins, clear open loops, and set next week’s theme.',
    category: 'Daily',
    color: 'sand',
    font: 'sans',
    tags: ['weekly', 'review'],
    folderHint: 'Personal',
    coverId: 'paper-archival',
    iconKey: 'calendar',
    buildTitle: (v) => {
      const vars = v ?? buildTemplateVariables({ folder: 'Personal' });
      return `Weekly Review — ${vars.isoDate}`;
    },
    buildContent: (v) => {
      const vars = v ?? buildTemplateVariables({ folder: 'Personal' });
      return `> Week ending **{{date}}** · {{hijriDate}}

## Wins & Highlights
- 
- 
- 

## What Slowed Me Down
- 

## Open Loops Cleanup
- [ ] Review [[Drafts]] and publish or archive stale items
- [ ] Clear inbox & desktop screenshots
- [ ] Check upcoming reminders & exam countdowns

## Next Week's Top 3 Outcomes
1. 
2. 
3. `.replace(/\{\{.+?\}\}/g, (m) => resolveTemplateVariables(m, vars));
    },
  },
  {
    id: 'tpl-habit-tracker',
    name: 'Weekly Habit Grid',
    description: 'Clean 7-day check-in grid for building consistent routines.',
    category: 'Daily',
    color: 'amber',
    font: 'patrick',
    tags: ['habits', 'tracker'],
    folderHint: 'Personal',
    coverId: 'botanical-gold',
    iconKey: 'flame',
    buildTitle: (v) => {
      const vars = v ?? buildTemplateVariables({ folder: 'Personal' });
      return `Weekly Habits — ${vars.isoDate}`;
    },
    buildContent: (v) => {
      const vars = v ?? buildTemplateVariables({ folder: 'Personal' });
      return `> [!TIP] Week of {{date}} · {{hijriDate}}
> Never miss twice. Keep each habit small enough to finish on low-energy days.

| Habit | Mon | Tue | Wed | Thu | Fri | Sat | Sun |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Write 250 words | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Study / Read 20m | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Exercise / Walk | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Sleep before 11pm | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

## Weekly Score & Notes
- Total completed: \`0 / 28\`
- Adjustment for next week: `.replace(/\{\{.+?\}\}/g, (m) => resolveTemplateVariables(m, vars));
    },
  },
];
