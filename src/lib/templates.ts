import type { NoteColorKey, NoteFontKey } from '../types';

export interface NoteTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  color: NoteColorKey;
  font: NoteFontKey;
  tags: string[];
  wordGoal?: number;
  buildTitle: () => string;
  buildContent: () => string;
}

function todayFormatted(): string {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function isoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export const NOTE_TEMPLATES: NoteTemplate[] = [
  {
    id: 'tpl-meeting',
    name: 'Meeting Notes',
    description: 'Agenda, attendees, decisions, and an actionable owner table.',
    category: 'Meetings',
    color: 'teal',
    font: 'sans',
    tags: ['meeting', 'agenda'],
    buildTitle: () => `Meeting Notes — ${isoDate()}`,
    buildContent: () => `## Overview
- **Date:** ${todayFormatted()}
- **Attendees:** 
- **Goal:** 

> [!INFO] Context
> Link related notes here using \`[[Note Title]]\`.

## Agenda
1. Quick status check-in
2. Key blockers & trade-offs
3. Decisions required today

## Discussion Notes
- 

## Action Items

| Task | Owner | Due Date | Status |
| :--- | :--- | :--- | :--- |
| Follow up on proposal | Me | Next Tue | In progress |
| Share recording with team | Team | Tomorrow | Pending |

:::toggle Raw scratch notes
Add unedited notes or copied messages here to keep the top clean.
:::`,
  },
  {
    id: 'tpl-journal',
    name: 'Daily Journal',
    description: 'Morning intentions, gratitude, reflections, and evening wind-down.',
    category: 'Journal',
    color: 'sage',
    font: 'caveat',
    tags: ['journal', 'daily'],
    wordGoal: 300,
    buildTitle: () => `Journal · ${todayFormatted()}`,
    buildContent: () => `## Morning Intentions
One thing that would make today feel meaningful:
- 

### Three Gratitudes
1. 
2. 
3. 

## Focus Priorities
- [ ] Primary deep work block
- [ ] Move & hydrate
- [ ] Reach out to someone I care about

## Evening Reflection
What energized me today?

What can I let go of before tomorrow?`,
  },
  {
    id: 'tpl-cornell',
    name: 'Cornell Study Notes',
    description: 'Structured cues, formulas, visual diagram slot, and summary.',
    category: 'Research',
    color: 'violet',
    font: 'serif',
    tags: ['study', 'cornell'],
    wordGoal: 400,
    buildTitle: () => `Study Notes: Topic Title`,
    buildContent: () => `> [!NOTE] Source & Reference
> Course / Book / Paper: **Add citation here**

## Key Concepts & Cues

| Cue / Question | Detailed Explanation |
| :--- | :--- |
| What is the core principle? | Write concise explanation in your own words. |
| Why does it matter? | Connect it to real examples or prior notes. |

## Formula / Equation
$$E = mc^2$$

## Concept Map
\`\`\`mermaid
flowchart LR
  A[Core Concept] --> B[Supporting Evidence]
  A --> C[Counterexample]
  B --> D[Key Takeaway]
\`\`\`

## Bottom-Line Summary
Summarize the entire page in 2–3 sentences without looking above.`,
  },
  {
    id: 'tpl-project-brief',
    name: 'Project Brief',
    description: 'Problem statement, scope, milestones, and risk callout.',
    category: 'Work',
    color: 'cobalt',
    font: 'sans',
    tags: ['project', 'brief'],
    wordGoal: 500,
    buildTitle: () => `Project Brief — Initiative Name`,
    buildContent: () => `## Problem Statement
What user or business pain are we solving, and why now?

## Success Metrics
- Metric 1: 
- Metric 2: 

## Milestones

| Phase | Deliverable | Target | Owner |
| :--- | :--- | :--- | :--- |
| Discovery | Research & spec | Week 1 | Lead |
| Build | Functional MVP | Week 3 | Eng |
| Launch | Release & retro | Week 4 | All |

> [!WARNING] Key Risks
> Outline assumptions, dependencies, and mitigation steps.

:::toggle Out of scope
List features intentionally deferred to v2.
:::`,
  },
  {
    id: 'tpl-weekly-review',
    name: 'Weekly Review',
    description: 'Celebrate wins, clear open loops, and set next week’s theme.',
    category: 'Daily',
    color: 'sand',
    font: 'sans',
    tags: ['weekly', 'review'],
    buildTitle: () => `Weekly Review — ${isoDate()}`,
    buildContent: () => `## Wins & Highlights
- 
- 
- 

## What Slowed Me Down
- 

## Open Loops Cleanup
- [ ] Review [[Drafts]] and publish or archive stale items
- [ ] Clear inbox & desktop screenshots
- [ ] Check upcoming reminders & calendar

## Next Week's Top 3 Outcomes
1. 
2. 
3. `,
  },
  {
    id: 'tpl-habit-tracker',
    name: 'Habit Tracker',
    description: 'Clean 7-day check-in grid for building consistent routines.',
    category: 'Daily',
    color: 'amber',
    font: 'patrick',
    tags: ['habits', 'tracker'],
    buildTitle: () => `Weekly Habits — ${isoDate()}`,
    buildContent: () => `> [!TIP] Rule of thumb
> Never miss twice. Keep each habit small enough to finish on low-energy days.

| Habit | Mon | Tue | Wed | Thu | Fri | Sat | Sun |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Write 250 words | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Read 20 mins | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Exercise / Walk | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |
| Sleep before 11pm | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] | [ ] |

## Weekly Score & Notes
- Total completed: \`0 / 28\`
- Adjustment for next week: `,
  },
];
