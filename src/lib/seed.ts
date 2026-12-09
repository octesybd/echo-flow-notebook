import type { Note, NoteFolder } from '../types';

const now = Date.now();
const hour = 3_600_000;
const day = 86_400_000;

export const DEFAULT_FOLDERS: NoteFolder[] = [
  { id: 'folder-guide', name: 'Guide', color: 'amber', createdAt: now - 7 * day },
  { id: 'folder-ideas', name: 'Ideas', color: 'cobalt', createdAt: now - 7 * day },
  { id: 'folder-journal', name: 'Journal', color: 'sage', createdAt: now - 7 * day },
  { id: 'folder-work', name: 'Work', color: 'teal', createdAt: now - 7 * day },
];

export const STARTER_NOTES: Note[] = [
  {
    id: 'note-welcome-echoflow',
    title: 'EchoFlow App Guide & Shortcuts',
    category: 'Guide',
    tags: ['guide', 'shortcuts', 'welcome'],
    color: 'amber',
    font: 'sans',
    fontSize: 16,
    lineHeight: 1.72,
    pinned: true,
    archived: false,
    isEncrypted: false,
    attachments: [
      {
        id: 'att-desk-guide',
        name: 'studio_desk.jpg',
        type: 'image',
        mimeType: 'image/jpeg',
        url: '/src/assets/images/note_desk_architecture_1796675938439.jpg',
        addedAt: now - 1 * hour,
      },
    ],
    createdAt: now - 2 * day,
    updatedAt: now - 1 * hour,
    content: `# Welcome to EchoFlow

EchoFlow is an **offline-first, encrypted notebook** designed for calm focus. Start writing immediately in **Local Mode**, or sign in anytime from the sidebar if you want account saving & sync.

:::callout INFO Everything at a Glance
Use the top view switcher to flip between **Stacked** decks, **Grid**, **List**, and the interactive **Knowledge Graph**.
:::

## Core Features
- **Live Editable Tables:** Insert a table from the toolbar or \`/\` menu to add/remove rows and columns directly like MS Word.
- **Note Linking & Graph:** Link notes with \`[[Quick Brainstorm & Table Demo]]\` and explore connections in **Graph** view.
- **Freehand Sketch Pad:** Draw diagrams, highlights, or handwritten notes on a dot-grid canvas and embed them inline.
- **Drafts, Archive & 30-Day Trash:** Keep works-in-progress in **Drafts**, organize with custom colored **Folders**, or recover deleted notes within 30 days.
- **AES-GCM-256 Lock:** Click the Lock button inside any note to encrypt it locally with your own passphrase.
- **Focus & Soundscapes:** Open the Headphones drawer for offline ambient rain/fireplace audio and a built-in Pomodoro timer.

## Essential Shortcuts
| Shortcut | Action |
| :--- | :--- |
| \`Ctrl + K\` | Focus the search bar |
| \`Ctrl + Shift + P\` | Open global Command Palette |
| \`Ctrl + Shift + N\` | Toggle floating Quick Scratchpad |
| \`/\` *(in editor)* | Insert blocks, tables, math, callouts, or toggles |
| \`[[\` *(in editor)* | Link directly to another note |`,
  },
  {
    id: 'note-brainstorm-table',
    title: 'Quick Brainstorm & Table Demo',
    category: 'Ideas',
    tags: ['ideas', 'table'],
    color: 'cobalt',
    font: 'sans',
    fontSize: 15,
    lineHeight: 1.7,
    pinned: false,
    archived: false,
    isEncrypted: false,
    attachments: [],
    createdAt: now - 1 * day,
    updatedAt: now - 4 * hour,
    content: `## Project Planning Snapshot

Click **Edit** on this note (or use the \`•••\` menu on any card) to edit cells, add rows, or insert new columns directly in the table below.

| Task | Status | Priority |
| :--- | :--- | :--- |
| Explore [[EchoFlow App Guide & Shortcuts]] | Ready | High |
| Customize name & accent color in Settings | Optional | Medium |
| Try a handwriting font or Sketch Pad | Fun | Low |

- [x] Organize ideas into colored folders
- [ ] Export a finished note to PDF, ePub, or Markdown`,
  },
  {
    id: 'note-morning-reflection',
    title: 'Quiet Morning Reflection',
    category: 'Journal',
    tags: ['journal', 'handwriting'],
    color: 'sage',
    font: 'kalam',
    fontSize: 19,
    lineHeight: 1.75,
    pinned: false,
    archived: false,
    isEncrypted: false,
    attachments: [
      {
        id: 'att-botanical-1',
        name: 'botanical_morning.jpg',
        type: 'image',
        mimeType: 'image/jpeg',
        url: '/src/assets/images/note_botanical_journal_1796675940023.jpg',
        addedAt: now - 8 * hour,
      },
    ],
    createdAt: now - 2 * day,
    updatedAt: now - 8 * hour,
    content: `Writing in a calm handwritten script slows thoughts down to the speed of clarity.

### Today's Intention
- Keep focus simple: one meaningful task before checking messages
- Mix **Rain + Fireplace** in the soundscape drawer for deep work sessions`,
  },
  {
    id: 'note-starter-draft',
    title: 'Weekly Focus Plan (Draft)',
    category: 'Work',
    tags: ['draft', 'planning'],
    color: 'teal',
    font: 'patrick',
    fontSize: 18,
    lineHeight: 1.68,
    pinned: false,
    archived: false,
    isDraft: true,
    isEncrypted: false,
    attachments: [],
    createdAt: now - 12 * hour,
    updatedAt: now - 2 * hour,
    content: `Rough notes sitting safely inside **Drafts** until ready to publish:

- [ ] Outline key milestones for this week
- [ ] Capture quick thoughts anytime with \`Ctrl + Shift + N\` Scratchpad`,
  },
];
