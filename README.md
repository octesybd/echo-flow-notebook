<div align="center">
  <img src="./public/echoflow-banner.svg" alt="EchoFlow — Powered by Octesy" width="100%" />

<br /><br />

  <p>
    <img src="https://img.shields.io/badge/React-19-14181F?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
    <img src="https://img.shields.io/badge/Vite-8-14181F?style=for-the-badge&logo=vite&logoColor=E5A235" alt="Vite 8" />
    <img src="https://img.shields.io/badge/TypeScript-Strict-14181F?style=for-the-badge&logo=typescript&logoColor=4F86E8" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-14181F?style=for-the-badge&logo=tailwindcss&logoColor=5EA37A" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/PWA-Installable-14181F?style=for-the-badge&logo=pwa&logoColor=E5A235" alt="Installable PWA" />
  </p>

  <p>
    <a href="#-preview-slideshow">Preview</a> &nbsp;·&nbsp;
    <a href="#-features">Features</a> &nbsp;·&nbsp;
    <a href="#-keyboard-shortcuts">Shortcuts</a> &nbsp;·&nbsp;
    <a href="#-getting-started">Getting Started</a> &nbsp;·&nbsp;
    <a href="#-tech-stack">Tech Stack</a>
  </p>
</div>

---

## ✨ About EchoFlow

**EchoFlow** (_Powered by Octesy_) is a calm, tactile, offline-first note-taking workspace. It blends colorful stacked folio decks, live visual tables, `[[wiki-link]]` knowledge graphs, handwriting sketches, LaTeX math, Mermaid diagrams, ambient focus audio, and **AES-GCM-256** encryption—wrapped in an installable desktop & mobile PWA.

Start writing immediately in **Guest Mode** (zero setup, in-memory session) or sign in to save notes locally per account in **IndexedDB**.

---

## 🎞️ Preview Slideshow

> **How to add your screenshots:** Drop horizontal images named **`1.png`**, **`2.png`**, and **`3.png`** inside the **`public/`** folder.
> _(Using `.jpg` instead? Just change `.png` → `.jpg` in the lines below.)_

<!-- Horizontal scrollable / side-by-side slideshow strip -->
<table>
  <tr>
    <td align="center" width="33%">
      <a href="./public/1.png">
        <img src="./public/1.png" alt="EchoFlow Slide 1 — Workspace & Stacked Decks" width="100%" />
      </a>
      <br />
      <sub><b>01 · Stacked Decks & Workspace</b></sub>
    </td>
    <td align="center" width="33%">
      <a href="./public/2.png">
        <img src="./public/2.png" alt="EchoFlow Slide 2 — Distraction-Free Editor" width="100%" />
      </a>
      <br />
      <sub><b>02 · Rich Editor & Live Tables</b></sub>
    </td>
    <td align="center" width="33%">
      <a href="./public/3.png">
        <img src="./public/3.png" alt="EchoFlow Slide 3 — Knowledge Graph & Sketch Pad" width="100%" />
      </a>
      <br />
      <sub><b>03 · Knowledge Graph & Focus Tools</b></sub>
    </td>
    <td align="center" width="33%">
      <a href="./public/4.png">
        <img src="./public/4.png" alt="EchoFlow Slide 4 — Beautiful Sketch Pad" width="100%" />
      </a>
      <br />
      <sub><b>04 · Notebook Skecthpad</b></sub>
    </td>
  </tr>
</table>

<details>
  <summary><b>Click to expand full-width slide viewer</b></summary>
  <br />
  <p align="center">
    <img src="./public/1.png" alt="Slide 1 Full Width" width="96%" />
    <br /><sub><i>Slide 1 / 3 — Click any slide above to inspect full resolution</i></sub>
  </p>
  <br />
  <p align="center">
    <img src="./public/2.png" alt="Slide 2 Full Width" width="96%" />
    <br /><sub><i>Slide 2 / 3</i></sub>
  </p>
  <br />
  <p align="center">
    <img src="./public/3.png" alt="Slide 3 Full Width" width="96%" />
    <br /><sub><i>Slide 3 / 3</i></sub>
  </p>
  <p align="center">
    <img src="/public/4.png" alt="Slide 4 Full Width" width="96%" />
    <br /><sub><i>Slide 4 / 4</i></sub>
  </p>
</details>

---

## 🚀 Features

<table>
  <tr>
    <td valign="top" width="50%">
      <h3>🗂️ Organization & Views</h3>
      <ul>
        <li><b>Stacked Folio Decks, Grid & List views</b> with visible peeking cards</li>
        <li><b>Custom Colored Folders</b> & dedicated <b>Drafts</b> workspace</li>
        <li><b>Drag-and-Drop</b> cards onto folders to move or reorder in place</li>
        <li><b>Bulk Actions</b> — multi-select to move, recolor, archive, restore, or export</li>
        <li><b>Archive, Reminders</b> (due dates), & <b>30-day Trash</b> with auto-pruning</li>
        <li>Quick 3-dots card menu for direct edit, archive, and delete</li>
      </ul>
    </td>
    <td valign="top" width="50%">
      <h3>✍️ Rich Writing & Canvas</h3>
      <ul>
        <li><b>MS Word-style Interactive Tables</b> — add/remove rows & columns visually</li>
        <li><b>Slash Commands (<code>/</code>)</b> & sticky <b>Callouts</b> + collapsible <b>Toggles</b></li>
        <li><b>LaTeX Math</b> (KaTeX) & <b>Mermaid Diagrams</b> rendered live</li>
        <li><b>Freehand Sketch Pad</b> — pen, highlighter, shapes, dot grid, undo/redo</li>
        <li><b>12 Curated Fonts</b> including 9 authentic handwriting typefaces</li>
        <li><b>Reusable Templates</b> (Meeting, Journal, Cornell, Brief, Review, Habits)</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td valign="top" width="50%">
      <h3>🧠 Thinking & Connections</h3>
      <ul>
        <li><b><code>[[Wiki-Links]]</code>, Backlinks</b> & interactive <b>Knowledge Graph</b></li>
        <li><b>Document Outline</b> (H1–H3 jump navigation)</li>
        <li><b>Split-Note Comparison</b> — reference another note side-by-side</li>
        <li><b>Version History & Snapshots</b> with diff viewer & one-click restore</li>
        <li><b>Quick Scratchpad</b> floating drawer with promote-to-note</li>
        <li><b>AI Deep Think & Audio Transcription</b> (optional via Gemini API)</li>
      </ul>
    </td>
    <td valign="top" width="50%">
      <h3>🔒 Focus, Privacy & Portability</h3>
      <ul>
        <li><b>AES-GCM-256 Encryption</b> for locked notes</li>
        <li><b>Optional Accounts</b> — Guest Mode never writes to disk</li>
        <li><b>Typewriter Scrolling & Focus Dimming</b> for calm drafting</li>
        <li><b>Writing Goals & Daily Streaks</b> + Pomodoro timer & ambient audio</li>
        <li><b>Read-Aloud (TTS)</b> with play/pause/stop & variable speed</li>
        <li><b>Import / Export</b> — Markdown, Obsidian/Notion, PDF, ePub, HTML, ZIP</li>
      </ul>
    </td>
  </tr>
</table>

---

## ⌨️ Keyboard Shortcuts

| Shortcut                   | Action                                               |
| :------------------------- | :--------------------------------------------------- |
| **`Ctrl + Shift + P`**     | Open global Command Palette (search notes & actions) |
| **`Ctrl + Shift + N`**     | Toggle floating Quick Scratchpad                     |
| **`/`** _(inside editor)_  | Open Slash Command block menu                        |
| **`[[`** _(inside editor)_ | Link to another note (`[[Note Title]]`)              |
| **`Esc`**                  | Close active modal, palette, or menu                 |

---

## 🛠️ Getting Started

### Prerequisites

- **Node.js v20+** _(v22 LTS recommended)_

### 1. Install dependencies

```bash
npm install
```

_(If `npm` reports a peer dependency conflict, run `npm install --legacy-peer-deps`.)_

### 2. Configure environment variables _(optional)_

Only needed if you want AI features (**Deep Think** and **Audio Transcription**). Local note-taking works completely offline without this.

Copy `.env.example` to `.env` and add your values:

```env
GEMINI_API_KEY="your_gemini_api_key"
APP_URL="http://localhost:3000"
```

### 3. Run the development server

```bash
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser.

### Available Scripts

| Command         | Description                                            |
| :-------------- | :----------------------------------------------------- |
| `npm run dev`   | Start Express backend + Vite dev server on port `3000` |
| `npm run build` | Build production bundle into `dist/`                   |
| `npm run lint`  | Run TypeScript type check (`tsc --noEmit`)             |
| `npm start`     | Serve production app with Node (`node server.ts`)      |

---

## 🧱 Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion, Lucide Icons
- **Backend:** Express (`server.ts`)
- **Storage & Security:** Per-user IndexedDB, Web Crypto API (AES-GCM-256)
- **Markdown & Media:** `react-markdown`, `remark-gfm`, `katex`, `mermaid`, `jspdf`, `jszip`
- **PWA:** `vite-plugin-pwa` (offline caching + desktop/mobile install prompt)

---

<div align="center">
  <sub>Crafted with care · <b>EchoFlow — Powered by Octesy</b></sub>
</div>
