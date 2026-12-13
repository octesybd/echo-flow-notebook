<div align="center">
  <img src="./public/echoflow-banner.svg" alt="EchoFlow — Powered by Octesy" width="100%" />

<br /><br />

  <p>
    <img src="https://img.shields.io/badge/Version-v1.4.5-E5A235?style=for-the-badge" alt="EchoFlow v1.4.5" />
    <img src="https://img.shields.io/badge/100%25_Free-Forever-5EA37A?style=for-the-badge" alt="100% Free Forever" />
    <img src="https://img.shields.io/badge/Electron-Desktop-14181F?style=for-the-badge&logo=electron&logoColor=4F86E8" alt="Electron Desktop" />
    <img src="https://img.shields.io/badge/React-19-14181F?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React 19" />
    <img src="https://img.shields.io/badge/Vite-8-14181F?style=for-the-badge&logo=vite&logoColor=E5A235" alt="Vite 8" />
    <img src="https://img.shields.io/badge/TypeScript-Strict-14181F?style=for-the-badge&logo=typescript&logoColor=4F86E8" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-v4-14181F?style=for-the-badge&logo=tailwindcss&logoColor=5EA37A" alt="Tailwind CSS v4" />
    <img src="https://img.shields.io/badge/PWA-Installable-14181F?style=for-the-badge&logo=pwa&logoColor=E5A235" alt="Installable PWA" />
  </p>

  <p>
    <a href="../../releases/latest">
      <img src="https://img.shields.io/badge/Download_for_Windows-.EXE_Installer-E5A235?style=for-the-badge&logo=windows&logoColor=0B0D10" alt="Download EchoFlow for Windows" />
    </a>
  </p>

  <p>
    <a href="#-preview-gallery">Preview</a> &nbsp;·&nbsp;
    <a href="#-release-changelog">What's New</a> &nbsp;·&nbsp;
    <a href="#-features">Features</a> &nbsp;·&nbsp;
    <a href="#-keyboard-shortcuts">Shortcuts</a> &nbsp;·&nbsp;
    <a href="#-download--setup">Download &amp; Setup</a> &nbsp;·&nbsp;
    <a href="#-support-the-creator">Support</a> &nbsp;·&nbsp;
    <a href="#-tech-stack">Tech Stack</a>
  </p>
</div>

---

## ✨ About EchoFlow

**EchoFlow** (_Created by Mustaquim Ahmad · Powered by Octesy_) is a calm, tactile, offline-first note-taking and productivity studio for Windows and the web—with **every menu and feature 100% free forever**.

It brings together colorful stacked folio decks, a dedicated **color-coded Reminders & Task Manager** with selectable alert tones, Kanban boards, monthly Calendar & Daily Notes, live visual tables, `[[wiki-link]]` knowledge graphs, freehand sketches, offline voice memos, LaTeX math, Mermaid diagrams, ambient focus audio, a warm startup chime, and **AES-GCM-256** encryption.

Personalize your **name, accent colors, canvas atmosphere, and alert tones** on first launch—no account required. All notes, drafts, folders, Kanban moves, Calendar entries, reminders, and attached media save automatically on your device across restarts, or you can sign in anytime for optional cloud vault sync.

---

## 🆕 Release Changelog

<details open>
  <summary><b>🔔 v1.4.5 (Latest) — Early &amp; On-Time Interactive Popups, Scheduled Notes &amp; Background System Tray</b></summary>
  <br />
  <ul>
    <li><b>Early &amp; On-Time Popup Alerts (<code>5s</code> Precision Scheduler)</b> — Schedule popups <b>5, 10, 15, 30, 60 minutes, or any custom minutes before</b> due time plus at the exact scheduled minute across both <i>Reminders</i> and <i>any Note</i>.</li>
    <li><b>Floating Interactive Reminder Cards</b> — Color-coded top-right popup cards display your reminder or note preview with one-click <b>Open Note</b>, <b>Mark Done</b>, and <b>Snooze (<code>+5m</code> / <code>+10m</code> / <code>+15m</code>)</b> actions, plus a live <b>Test Popup</b> preview in Reminders &amp; Settings.</li>
    <li><b>Full Date &amp; Time Scheduling Inside Any Note</b> — Upgraded the note editor scheduler from date-only to exact date &amp; time (<code>datetime-local</code>) with lead-time timing, recurrence, and Default Early Alert settings.</li>
    <li><b>Background System Tray Mode (Windows Desktop)</b> — Closing the app window minimizes EchoFlow to the Windows System Tray (<code>backgroundThrottling: false</code>) so reminders, scheduled notes, and sound alerts stay active until you right-click → <b>Quit EchoFlow</b>.</li>
    <li><b>Zero-Click Startup Chime Polish</b> — Added Electron autoplay policy support for instant startup chime playback on desktop launch plus clean <i>Tap for chime</i> handling in browser mode without duplicate or delayed chimes.</li>
  </ul>
</details>

<details>
  <summary><b>✨ v1.4.0 — Dedicated Reminders App, Alert &amp; Startup Tones, Reliable Auto-Save &amp; Creator Care</b></summary>
  <br />
  <ul>
    <li><b>Dedicated Reminders &amp; Task Manager</b> — Clicking <i>Reminders</i> opens a purpose-built reminder workspace with quick-add composer, time presets (<code>+15m</code>, <code>+1h</code>, <i>Tonight 7p</i>, <i>Tomorrow 9a</i>), color-code filtering, inline color switching, snooze controls, <i>Overdue / Today / Upcoming / Completed</i> sections, and daily/weekly recurrence.</li>
    <li><b>7 Notification Alert Tones + Startup Studio Chime</b> — Choose and preview synthesized reminder tones (<i>Amber Chime</i>, <i>Crystal Bell</i>, <i>Warm Marimba</i>, <i>Zen Singing Bowl</i>, <i>Gentle Pulse</i>, <i>Soft Aurora</i>, or <i>Silent</i>) plus a warm harmonic studio chime when EchoFlow launches (toggleable in Settings).</li>
    <li><b>Explicit Save Note (<code>Ctrl + S</code>) &amp; Save as Draft</b> — Dedicated header buttons to save/publish immediately or keep in Drafts, paired with synchronous IndexedDB flushing on close/relaunch.</li>
    <li><b>Default-On Local Persistence Across All Menus</b> — Notes, drafts, attachments, voice memos, folders, Kanban column changes, Calendar daily notes, Scratchpad, and reminders persist locally on your device automatically without requiring sign-in; deleted demo notes stay permanently deleted across restarts.</li>
    <li><b>100% Free Forever + Show Care Popup</b> — Added a heartfelt <i>Show Care</i> modal from creator <b>Mustaquim Ahmad</b> with one-click copyable <b>bKash</b> &amp; <b>Nagad</b> support options while keeping every feature completely free.</li>
  </ul>
</details>

<details>
  <summary><b>🚀 v1.3.0 — Board, Calendar, Flashcards, Voice Memos &amp; Vault Security</b></summary>
  <br />
  <ul>
    <li><b>Kanban Board View</b> — Organize and drag notes across <i>To Do</i>, <i>In Progress</i>, and <i>Done</i> columns.</li>
    <li><b>Calendar &amp; Daily Notes View</b> — Monthly calendar displaying due reminders, writing activity, and one-click <i>Today's Note</i> creation.</li>
    <li><b>Nested Sub-Folders &amp; Tag Browser</b> — Expandable parent/child folder trees and clickable sidebar <code>#tag</code> filters.</li>
    <li><b>Flashcard Study Mode</b> — Flip through study decks auto-extracted from <code>Question :: Answer</code> and <code>:::toggle</code> blocks.</li>
    <li><b>Offline Voice Memos &amp; Code Highlighting</b> — Record audio memos inside notes with inline playback and copy syntax-highlighted code blocks in one click.</li>
    <li><b>Vault Security &amp; Local Persistence</b> — Master Vault PIN lock with idle auto-lock timer, encrypted <code>.echoflow</code> backups (AES-GCM-256), native recurring reminder notifications, quick-capture URL (<code>?quick=1</code>), and in-app GitHub release update checker.</li>
    <li><b>UI &amp; Polish</b> — Fixed topbar alignment on wide desktop monitors, clean zero-count sidebar display, and smoother 6.5s startup animation.</li>
  </ul>
</details>

<details>
  <summary><b>📦 v1.2.5 — Welcome Studio, Offline Settings &amp; Windows Installer</b></summary>
  <br />
  <ul>
    <li><b>First-Launch Welcome Studio</b> — Set your display name, choose Dark Studio or Light Paper, pick custom accent colors, canvas atmosphere, and default card colors with a live preview.</li>
    <li><b>Full Offline Settings Menu</b> — Customize Appearance, Display Name, Default View, and Daily Word Goals without needing an account.</li>
    <li><b>Refreshed Top Bar &amp; Sidebar</b> — Personalized greeting &amp; avatar on the left, centered keyword search bar, quick Settings button, and automatic version badge under EchoFlow.</li>
    <li><b>Windows Desktop Installer (<code>.exe</code>)</b> — Released as both an installer (<code>EchoFlow-Setup-1.2.5.exe</code>) and standalone portable app (<code>EchoFlow-Portable-1.2.5.exe</code>) with clean shutdown and automatic cache refresh.</li>
  </ul>
</details>

---

## 🎞️ Preview Gallery

<table>
  <tr>
    <td align="center" width="33%">
      <a href="./public/1.png">
        <img src="./public/1.png" alt="EchoFlow Slide 1 — Workspace & Stacked Decks" width="100%" />
      </a>
      <br />
      <sub><b>01 · Stacked Decks</b></sub>
    </td>
    <td align="center" width="33%">
      <a href="./public/2.png">
        <img src="./public/2.png" alt="EchoFlow Slide 2 — Distraction-Free Editor" width="100%" />
      </a>
      <br />
      <sub><b>02 · Editor &amp; Tables</b></sub>
    </td>
    <td align="center" width="33%">
      <a href="./public/3.png">
        <img src="./public/3.png" alt="EchoFlow Slide 3 — Knowledge Graph & Focus Tools" width="100%" />
      </a>
      <br />
      <sub><b>03 · Graph &amp; Focus</b></sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <a href="./public/4.png">
        <img src="./public/4.png" alt="EchoFlow Slide 4 — Notebook Sketchpad" width="100%" />
      </a>
      <br />
      <sub><b>04 · Sketchpad</b></sub>
    </td>
    <td align="center" width="33%">
      <a href="./public/5.png">
        <img src="./public/5.png" alt="EchoFlow Slide 5 — Calendar & Reminders" width="100%" />
      </a>
      <br />
      <sub><b>05 · Calendar &amp; Reminders</b></sub>
    </td>
    <td align="center" width="33%">
      <a href="./public/6.png">
        <img src="./public/6.png" alt="EchoFlow Slide 6 — Kanban Board View" width="100%" />
      </a>
      <br />
      <sub><b>06 · Kanban Board</b></sub>
    </td>
  </tr>
</table>

<details>
  <summary><b>Click to expand full-width slide viewer (6 screenshots)</b></summary>
  <br />
  <p align="center">
    <img src="./public/1.png" alt="Slide 1 Full Width" width="96%" />
    <br /><sub><i>Slide 1 / 6 — Stacked Decks &amp; Workspace</i></sub>
  </p>
  <br />
  <p align="center">
    <img src="./public/2.png" alt="Slide 2 Full Width" width="96%" />
    <br /><sub><i>Slide 2 / 6 — Rich Editor &amp; Live Tables</i></sub>
  </p>
  <br />
  <p align="center">
    <img src="./public/3.png" alt="Slide 3 Full Width" width="96%" />
    <br /><sub><i>Slide 3 / 6 — Knowledge Graph &amp; Focus Tools</i></sub>
  </p>
  <br />
  <p align="center">
    <img src="./public/4.png" alt="Slide 4 Full Width" width="96%" />
    <br /><sub><i>Slide 4 / 6 — Notebook Sketchpad</i></sub>
  </p>
  <br />
  <p align="center">
    <img src="./public/5.png" alt="Slide 5 Full Width" width="96%" />
    <br /><sub><i>Slide 5 / 6 — Monthly Calendar &amp; Reminders</i></sub>
  </p>
  <br />
  <p align="center">
    <img src="./public/6.png" alt="Slide 6 Full Width" width="96%" />
    <br /><sub><i>Slide 6 / 6 — Kanban Board View</i></sub>
  </p>
</details>

---

## 🚀 Features

<table>
  <tr>
    <td valign="top" width="50%">
      <h3>🗂️ Organization, Tasks &amp; Views</h3>
      <ul>
        <li><b>6 Workspace Views</b> — Stacked Decks, Grid, List, Kanban Board, Calendar &amp; Knowledge Graph</li>
        <li><b>Dedicated Color-Coded Reminders</b> — Overdue/Today/Upcoming/Done groups, early &amp; on-time popups, snooze presets &amp; 7 selectable alert tones</li>
        <li><b>Nested Sub-Folders &amp; Tag Browser</b> — collapsible folder trees + clickable <code>#tag</code> filters</li>
        <li><b>Drag-and-Drop</b> cards onto folders, between Kanban columns, or reorder in place</li>
        <li><b>Bulk Actions</b> — multi-select to move, recolor, archive, restore, or export</li>
        <li><b>Clean Sidebar</b> hiding zero counts, quick 3-dots card menu, &amp; 30-day Trash recovery</li>
      </ul>
    </td>
    <td valign="top" width="50%">
      <h3>✍️ Rich Writing &amp; Canvas</h3>
      <ul>
        <li><b>Explicit Save Note (<code>Ctrl + S</code>) &amp; Save as Draft</b> with instant auto-flush on close</li>
        <li><b>MS Word-style Interactive Tables</b> — add/remove rows &amp; columns visually</li>
        <li><b>Syntax-Highlighted Code Blocks</b> with language badges &amp; 1-click Copy button</li>
        <li><b>Offline Voice Memos &amp; Media</b> — record audio clips &amp; attach images/videos offline</li>
        <li><b>Slash Commands (<code>/</code>)</b>, Callouts, Toggles, <b>LaTeX Math</b> &amp; <b>Mermaid Diagrams</b></li>
        <li><b>Freehand Sketch Pad</b>, 12 Curated Fonts, &amp; reusable note templates</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td valign="top" width="50%">
      <h3>🧠 Thinking &amp; Study</h3>
      <ul>
        <li><b>Flashcard Study Mode</b> — flip cards auto-parsed from <code>::</code> and <code>:::toggle</code> blocks</li>
        <li><b><code>[[Wiki-Links]]</code>, Backlinks</b> &amp; interactive <b>Knowledge Graph</b></li>
        <li><b>Document Outline</b> &amp; <b>Split-Note Comparison</b> side-by-side</li>
        <li><b>Version History &amp; Snapshots</b> with diff viewer &amp; one-click restore</li>
        <li><b>Quick Scratchpad &amp; Deep Link (<code>?quick=1</code>)</b> floating drawer</li>
        <li><b>AI Deep Think &amp; Audio Transcription</b> (optional via Gemini API)</li>
      </ul>
    </td>
    <td valign="top" width="50%">
      <h3>🔒 Focus, Audio, Privacy &amp; Portability</h3>
      <ul>
        <li><b>Automatic Local Persistence</b> — all menus, drafts, folders &amp; media persist in IndexedDB without sign-in</li>
        <li><b>Startup Studio Chime</b> &amp; 6-channel ambient soundscape mixer with Pomodoro timer</li>
        <li><b>Master Vault PIN Lock</b> + configurable idle auto-lock timer</li>
        <li><b>AES-GCM-256 Encryption</b> for individual notes &amp; portable <code>.echoflow</code> backups</li>
        <li><b>Read-Aloud (TTS)</b> &amp; persistent <b>Desktop System Tray Alerts</b> running in background</li>
        <li><b>Import / Export</b> — Markdown, Obsidian/Notion, PDF, ePub, HTML, ZIP &amp; <code>.echoflow</code></li>
      </ul>
    </td>
  </tr>
</table>

---

## ⌨️ Keyboard Shortcuts

| Shortcut                   | Action                                               |
| :------------------------- | :--------------------------------------------------- |
| **`Ctrl + S`**             | Save current note or draft immediately               |
| **`Ctrl + N`**             | Create a new note                                    |
| **`Ctrl + K`**             | Focus centered search bar                            |
| **`Ctrl + Shift + P`**     | Open global Command Palette (search notes & actions) |
| **`Ctrl + Shift + N`**     | Toggle floating Quick Scratchpad                     |
| **`/`** _(inside editor)_  | Open Slash Command block menu                        |
| **`[[`** _(inside editor)_ | Link to another note (`[[Note Title]]`)              |
| **`Esc`**                  | Close active modal, palette, or menu                 |

---

## 💻 Download & Setup

### For Windows Users

1. Go to the **[Latest Release](../../releases/latest)**.
2. Download **`EchoFlow-Setup-1.4.5.exe`** _(standard installer — upgrades existing installs cleanly while keeping your local notes)_ or **`EchoFlow-Portable-1.4.5.exe`** _(run directly without installing)_.
3. _(If Windows SmartScreen appears on first launch, click **More info → Run anyway**.)_

---

## 🧱 Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Motion, Lucide Icons
- **Desktop & Backend:** Electron, Express (`server.ts`)
- **Audio & Visualization:** Web Audio API (synthesized startup chime, alert tones & ambient soundscapes), Mermaid, KaTeX
- **Storage & Security:** Per-user IndexedDB, Local Profile Storage, Web Crypto API (AES-GCM-256 & SHA-256 Vault PIN)
- **Markdown & Media:** `react-markdown`, `remark-gfm`, `jspdf`, `jszip`
- **PWA:** `vite-plugin-pwa` (offline caching + desktop/mobile install prompt)

---

<div align="center">
  <sub>Crafted with care by <b>Mustaquim Ahmad</b> · <b>EchoFlow — Powered by Octesy</b></sub>
</div>
