import type { Note, NoteFolder } from '../types';

const now = Date.now();
const hour = 3_600_000;
const day = 86_400_000;

export const DEFAULT_FOLDERS: NoteFolder[] = [
  { id: 'folder-work', name: 'Work', color: 'cobalt', createdAt: now - 14 * day },
  { id: 'folder-journal', name: 'Journal', color: 'sage', createdAt: now - 14 * day },
  { id: 'folder-ideas', name: 'Ideas', color: 'amber', createdAt: now - 14 * day },
  { id: 'folder-writing', name: 'Writing', color: 'rose', createdAt: now - 14 * day },
  { id: 'folder-research', name: 'Research', color: 'violet', createdAt: now - 14 * day },
  { id: 'folder-meetings', name: 'Meetings', color: 'teal', createdAt: now - 14 * day },
  { id: 'folder-daily', name: 'Daily', color: 'sand', createdAt: now - 14 * day },
];

export const STARTER_NOTES: Note[] = [
  {
    id: 'note-welcome-echoflow',
    title: 'Windows Studio Architecture & Principles',
    category: 'Work',
    tags: ['architecture', 'windows', 'design'],
    color: 'cobalt',
    font: 'sans',
    fontSize: 16,
    lineHeight: 1.7,
    pinned: true,
    archived: false,
    isEncrypted: false,
    attachments: [
      {
        id: 'att-desk-1',
        name: 'studio_desk_rain.jpg',
        type: 'image',
        mimeType: 'image/jpeg',
        url: '/src/assets/images/note_desk_architecture_1796675938439.jpg',
        addedAt: now - 2 * hour,
      },
    ],
    createdAt: now - 5 * day,
    updatedAt: now - 2 * hour,
    content: `# Designing Calm Software

A great note-taking studio should stay **out of your way** when thoughts move quickly, yet hold deep structure when projects mature.

> Simplicity is not the absence of capability—it is the quiet ordering of every tool until only the page remains.

## Core Pillars
- [x] Offline-first **IndexedDB** storage with instant auto-sync on reconnect
- [x] Real **AES-GCM-256** Web Crypto encryption for sensitive notes
- [x] Nine expressive **handwriting fonts** alongside editorial serif & mono
- [x] Procedural **ambient soundscapes** synthesized with zero network latency
- [ ] Export final quarterly monograph to **ePub 3.0** and **PDF**

## Sync Benchmark Targets
| Operation | Target | Storage Layer |
| :--- | :--- | :--- |
| Keystroke autosave | < 12ms | IndexedDB local buffer |
| Offline delta merge | < 120ms | Server sync endpoint |
| AES-GCM unlock | < 60ms | SubtleCrypto PBKDF2 |

\`\`\`ts
// Every note persists locally first, then queues for instant cloud merge
await echoDB.saveNote({ ...draft, updatedAt: Date.now(), dirty: true });
\`\`\``,
  },
  {
    id: 'note-sprint-review',
    title: 'Q4 Release Checklist & Packaging',
    category: 'Work',
    tags: ['release', 'windows', 'checklist'],
    color: 'cobalt',
    font: 'mono',
    fontSize: 14,
    lineHeight: 1.65,
    pinned: false,
    archived: false,
    isEncrypted: false,
    attachments: [],
    createdAt: now - 4 * day,
    updatedAt: now - 9 * hour,
    content: `## Desktop Packaging Checklist

- [x] Verify keyboard shortcuts (\`Ctrl+K\` search, \`Ctrl+N\` new note, \`Esc\` close modal)
- [x] Confirm dark/light dual-theme optical contrast across all 8 palettes
- [x] Test offline toggle -> edit 3 notes -> reconnect auto-sync flush
- [ ] Code-sign installer manifest for Octesy distribution
- [ ] Publish changelog thread to X and LinkedIn`,
  },
  {
    id: 'note-api-notes',
    title: 'Sync Protocol Conflict Resolution',
    category: 'Work',
    tags: ['sync', 'engineering'],
    color: 'teal',
    font: 'sans',
    fontSize: 15,
    lineHeight: 1.68,
    pinned: false,
    archived: false,
    isEncrypted: false,
    attachments: [],
    createdAt: now - 6 * day,
    updatedAt: now - 1 * day,
    content: `## Last-Write-Wins with Tombstones

Each note carries a monotonic \`updatedAt\` timestamp. Deletions write a lightweight tombstone record so a reconnecting offline laptop never resurrects a deleted note.

### Reconnection Flow
1. Browser emits \`online\` event (or user exits Offline Mode).
2. Read pending IDs from \`sync_queue\`.
3. POST delta batch to \`/api/sync/push\`.
4. Merge newer remote records into local IndexedDB and clear acknowledged queue items.`,
  },
  {
    id: 'note-morning-botanical',
    title: 'Quiet Sunday Morning Reflections',
    category: 'Journal',
    tags: ['mindfulness', 'gratitude', 'morning'],
    color: 'sage',
    font: 'kalam',
    fontSize: 19,
    lineHeight: 1.75,
    pinned: true,
    archived: false,
    isEncrypted: false,
    attachments: [
      {
        id: 'att-botanical-1',
        name: 'botanical_morning.jpg',
        type: 'image',
        mimeType: 'image/jpeg',
        url: '/src/assets/images/note_botanical_journal_1796675940023.jpg',
        addedAt: now - 14 * hour,
      },
    ],
    createdAt: now - 3 * day,
    updatedAt: now - 14 * hour,
    content: `Steeped a pot of roasted oolong while the fog lingered over the garden. Writing by hand—or even in a warm handwritten script—slows the mind down to the actual speed of honesty.

### Three Small Things Worth Keeping
- The sound of gentle rain tapping on the east window
- Finishing a whole chapter without glancing at a single notification
- Pressing two fresh eucalyptus sprigs inside the linen notebook

*Note to self:* Turn on the **Rain + Fireplace** soundscape mix and run a 25-minute focus timer before opening email tomorrow.`,
  },
  {
    id: 'note-gratitude-sketch',
    title: 'Evening Walk Notes & Snippets',
    category: 'Journal',
    tags: ['walking', 'journal'],
    color: 'sage',
    font: 'caveat',
    fontSize: 23,
    lineHeight: 1.55,
    pinned: false,
    archived: false,
    isEncrypted: false,
    attachments: [],
    createdAt: now - 7 * day,
    updatedAt: now - 2 * day,
    content: `Cold crisp air after sunset. Streetlights turned the wet cedar needles pure gold.

Remember: the best ideas almost always arrive **after** stepping away from the screen for twenty minutes. Dictate them with voice-to-text before they dissolve.`,
  },
  {
    id: 'note-alpine-essay',
    title: 'Notes on Altitude & Silence',
    category: 'Ideas',
    tags: ['essay', 'travel', 'inspiration'],
    color: 'amber',
    font: 'serif',
    fontSize: 17,
    lineHeight: 1.8,
    pinned: false,
    archived: false,
    isEncrypted: false,
    attachments: [
      {
        id: 'att-mountain-1',
        name: 'alpine_blue_hour.jpg',
        type: 'image',
        mimeType: 'image/jpeg',
        url: '/src/assets/images/note_mountain_mist_1796675940149.jpg',
        addedAt: now - 28 * hour,
      },
    ],
    createdAt: now - 8 * day,
    updatedAt: now - 28 * hour,
    content: `Above two thousand meters, the horizon rearranges your sense of urgency. Emails that felt volcanic at sea level shrink to footnotes in the mist.

## Essay Outline Ideas
1. **The Acoustic Weight of Fog** — why soft landscapes sharpen inner dialogue.
2. **Blue Hour Geometry** — that brief fifteen-minute seam between indigo cloud and amber sun.
3. **Carrying Less** — translating ultralight backpacking rules to digital workspaces.`,
  },
  {
    id: 'note-product-sparks',
    title: 'Wild Product Ideas for Octesy',
    category: 'Ideas',
    tags: ['brainstorm', 'octesy', 'future'],
    color: 'amber',
    font: 'architects',
    fontSize: 17,
    lineHeight: 1.7,
    pinned: false,
    archived: false,
    isEncrypted: false,
    attachments: [],
    createdAt: now - 9 * day,
    updatedAt: now - 3 * day,
    content: `## Unfiltered Sparks

- **Stacked Color Decks**: Group loose notes like physical index cards on a drafting desk.
- **Zero-Cloud Option**: One-click AES-GCM encrypted \`.echoflow.json\` snapshot you can drop into OneDrive, Dropbox, or a USB drive.
- **Deep Think Partner**: Ask complex cross-note synthesis questions when stuck on an essay or architecture doc.
- **Instant ePub Publisher**: Turn a long-form note directly into an e-reader book.`,
  },
  {
    id: 'note-poem-draft',
    title: 'Ink & Copper — Short Story Fragment',
    category: 'Writing',
    tags: ['fiction', 'draft', 'creative'],
    color: 'rose',
    font: 'dancing',
    fontSize: 22,
    lineHeight: 1.65,
    pinned: false,
    archived: false,
    isEncrypted: false,
    attachments: [],
    createdAt: now - 10 * day,
    updatedAt: now - 2 * day - 4 * hour,
    content: `She kept every unfinished letter inside a tin marked *Tea, 1998*. Whenever thunder rolled across the harbor, she would open the lid, pick a page at random, and add exactly one sentence—never reading the ones before it.`,
  },
  {
    id: 'note-letter-style',
    title: 'Book Quotes to Revisit',
    category: 'Writing',
    tags: ['quotes', 'reading'],
    color: 'rose',
    font: 'patrick',
    fontSize: 19,
    lineHeight: 1.65,
    pinned: false,
    archived: false,
    isEncrypted: false,
    attachments: [],
    createdAt: now - 11 * day,
    updatedAt: now - 4 * day,
    content: `> "How we spend our days is, of course, how we spend our lives." — Annie Dillard

> "Writing is thinking on paper." — William Zinsser

> "Good design is as little design as possible." — Dieter Rams`,
  },
  {
    id: 'note-crypto-research',
    title: 'PBKDF2 & AES-GCM Key Derivation Notes',
    category: 'Research',
    tags: ['security', 'encryption', 'webcrypto'],
    color: 'violet',
    font: 'serif',
    fontSize: 16,
    lineHeight: 1.72,
    pinned: false,
    archived: false,
    isEncrypted: false,
    attachments: [],
    createdAt: now - 12 * day,
    updatedAt: now - 5 * day,
    content: `## Why Client-Side AES-GCM-256?

- **Authenticated Encryption**: GCM detects any single-bit tampering before returning plaintext.
- **Unique 96-bit IV + 128-bit Salt**: Generated fresh via \`crypto.getRandomValues\` on every save so identical notes produce completely distinct ciphertexts.
- **Zero-Knowledge Sync**: When a note is locked, only \`ciphertext\`, \`iv\`, and \`salt\` are stored in IndexedDB and synced to the server.

Click the **Lock / Encrypt** button on any note in EchoFlow to protect it with your own passphrase.`,
  },
  {
    id: 'note-standup-octesy',
    title: 'Weekly Design Sync — Soundscapes & Type',
    category: 'Meetings',
    tags: ['meetings', 'team', 'audio'],
    color: 'teal',
    font: 'indie',
    fontSize: 19,
    lineHeight: 1.65,
    pinned: false,
    archived: false,
    isEncrypted: false,
    attachments: [],
    createdAt: now - 2 * day,
    updatedAt: now - 18 * hour,
    content: `## Decisions Made
- Synthesize all ambient audio locally via **Web Audio API** so soundscapes work 100% offline on flights.
- Support layered mixing (e.g. Rain at 45% + Warm Fireplace at 30%).
- Keep the card metadata clean and unboxed—no cluttered pill clouds.`,
  },
  {
    id: 'note-daily-groceries',
    title: 'Desk & Studio Errands',
    category: 'Daily',
    tags: ['errands', 'todo'],
    color: 'sand',
    font: 'shadows',
    fontSize: 20,
    lineHeight: 1.65,
    pinned: false,
    archived: false,
    isEncrypted: false,
    attachments: [],
    createdAt: now - 1 * day,
    updatedAt: now - 5 * hour,
    content: `- [x] Pick up A5 dot-grid refills
- [x] Replace brass lamp bulb (2700K warm LED)
- [ ] Order dark teal fountain pen ink
- [ ] Backup encrypted EchoFlow vault to external SSD
- [ ] Brew cold-drip coffee before bed`,
  },
  {
    id: 'note-draft-launch-post',
    title: 'Launch Announcement Thread (Draft)',
    category: 'Writing',
    tags: ['launch', 'octesy', 'draft'],
    color: 'rose',
    font: 'sans',
    fontSize: 16,
    lineHeight: 1.72,
    pinned: false,
    archived: false,
    isDraft: true,
    isEncrypted: false,
    attachments: [],
    createdAt: now - 6 * hour,
    updatedAt: now - 1 * hour,
    content: `## Working Hook Ideas

1. *What if your note app felt like a stack of colorful linen index cards on a quiet desk?*
2. *Offline-first. AES-GCM encrypted. Nine handwriting fonts. Meet EchoFlow.*

- [ ] Add screenshot of Stacked Deck mode
- [ ] Mention ePub 3.0 & PDF export
- [ ] Polish closing CTA before publishing to Notes`,
  },
  {
    id: 'note-draft-roadmap',
    title: 'Q1 Roadmap Rough Thoughts',
    category: 'Work',
    tags: ['roadmap', 'planning'],
    color: 'cobalt',
    font: 'patrick',
    fontSize: 19,
    lineHeight: 1.65,
    pinned: false,
    archived: false,
    isDraft: true,
    isEncrypted: false,
    attachments: [],
    createdAt: now - 1 * day,
    updatedAt: now - 3 * hour,
    content: `Unfinished ideas to revisit before Friday's planning call:

| Initiative | Priority | Notes |
| :--- | :--- | :--- |
| Freehand stylus canvas | High | Great for Surface tablets |
| Wiki-links & backlinks | Medium | Connect research folders |`,
  },
];
