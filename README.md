# DailyHub

**An always-on-top desktop widget that runs your Daily Scrum on top of Microsoft Teams.**

DailyHub sits in a small floating window next to your Teams call. It keeps the speaking order, times each person, tracks who is present or absent, and produces a ready-to-paste summary when the daily ends. On macOS it can read the participants of the meeting you have open in the Teams desktop app and turn them into a squad with one click.

Built with **Tauri v2** (Rust), **React 18**, **TypeScript**, **Tailwind CSS v4** and **Zustand**.

---

## Features

### Floating meeting widget
- Native macOS window that stays **always on top** of the Teams call.
- **Compact mode**: shows only the current speaker, a countdown timer, a "Next" button and how many people are left (e.g. *3/6 remaining*).
- **Expanded mode**: the full squad list, time spent per person, manual presence controls and access to the report.

### Running the daily
- Each participant moves through four states: 🟡 **Waiting**, 🟢 **Speaking**, ⚪ **Done** (with the exact time used) and 🔴 **Absent / Skipped**.
- Per-speaker countdown of **60, 90 or 120 seconds**, with synthesized sound alerts (Web Audio) at 10 s left and at 0 s.
- Press **Space** or **Enter** to move to the next speaker.
- **Roulette**: draw a fair random speaking order, with confetti.
- Mark someone absent with one click.

### Post-daily report
- Total duration, who spoke and for how long, and who was absent, with **mandatory** members highlighted.
- **Copy to Teams**: one click copies the summary as Markdown, formatted for a Teams chat.

### Squads
- Keep several squads (teams), each with its own members, roles, avatar colours and mandatory flag.
- Create, **rename** and switch squads; add and remove members.
- Everything is saved locally (Zustand + `localStorage`).

### Native Microsoft Teams reader (macOS)
- Reads the people in the meeting you have open in the **Teams desktop app** through the macOS **Accessibility API**, using a small native Swift helper.
- Picks up names, mute state and who is speaking from the meeting's video tiles, or from the **People** panel when it is open.
- Only reads meeting windows, so names from chats and profile cards are ignored.
- Import the detected people into the current squad, or **create a new squad** from the call.
- Optional auto-sync every 10 seconds.

### Teams event bridge
- `useTeamsBridge.ts` / `teamsBridge.ts` define a decoupled event layer (`SPEAKER_DETECTED`, `CALL_STARTED`, `CALL_ENDED`, `MUTE_TOGGLED`) over WebSocket / BroadcastChannel, ready for future integrations.
- Includes a built-in simulator panel to test automatic speaker switching during development.

---

## Requirements

- **Node.js** 18 or newer
- **Rust** and Cargo, for the desktop app: `curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh`
- **macOS with Xcode Command Line Tools** (`xcode-select --install`), to build the Teams reader
- The **new Microsoft Teams** desktop app (`com.microsoft.teams2`), for the Teams reader

## Getting started

```bash
npm install
```

### Desktop app (recommended)

```bash
npm run tauri:dev
```

This starts Vite on `http://localhost:1420` and opens the DailyHub window.

### Browser only

```bash
npm run dev
```

Then open <http://localhost:1420>. Everything works except the native Teams reader, which falls back to sample participants in the browser.

### Production build

```bash
npm run tauri:build
```

Produces an installable bundle (`.dmg` / `.app` on macOS, `.msi` / `.exe` on Windows, `.deb` / `.AppImage` on Linux).

---

## Teams reader setup (macOS)

1. **Build the native helper** (needed after any change to the Swift source):

   ```bash
   swiftc -O src-tauri/native/teams_reader.swift -o src-tauri/bin/teams-reader
   ```

2. **Grant Accessibility permission.** In *System Settings → Privacy & Security → Accessibility*, enable the app that launches DailyHub: your terminal (Terminal, iTerm, VS Code…) in development, or DailyHub itself once installed. Without it, the reader returns a clear "no Accessibility permission" message.

3. **Test it from the command line** while you are in a Teams meeting:

   ```bash
   ./src-tauri/bin/teams-reader
   ```

   It prints JSON with the meeting title and the participants it found.

4. In DailyHub, click the **Teams sync** icon (📡) in the header (expanded mode), then **Refresh**.

**Tips**
- In large meetings the video grid only shows some people. Open the **People** panel in Teams to get the full list.
- Every read is logged to the `tauri dev` terminal as `[teams-reader] … stdout=…`, which helps when debugging.

### How it works

The new Teams renders the meeting inside an embedded WebView, so participants sit deep in the accessibility tree (around 20–30 levels down). The helper:

1. finds the main Teams process and turns on its accessibility tree (`AXManualAccessibility`);
2. keeps only windows that contain the call's **Leave** button (`hangup-button`);
3. walks the tree looking for participant tiles and roster rows, whose accessibility labels look like `Name, video is on, muted, Context menu is available`;
4. takes the clean name from the tile's text, reads mute and speaking state from the label, and turns names written as `Surname, First names` into natural order;
5. prints a JSON result that the Rust command `scan_teams_participants` passes to the React UI.

---

## Project structure

```
├── src/
│   ├── components/
│   │   ├── Header.tsx                 # Draggable header, squad selector, controls
│   │   ├── CompactWidget.tsx          # Compact mode: current speaker + timer
│   │   ├── ExpandedManager.tsx        # Expanded mode: full list and stats
│   │   ├── ParticipantCard.tsx        # Participant card with its state
│   │   ├── RouletteModal.tsx          # Random speaking order with confetti
│   │   ├── PostDailyModal.tsx         # Post-daily report + Teams Markdown export
│   │   ├── SquadManagerModal.tsx      # Create / rename squads, manage members
│   │   ├── TeamsSyncModal.tsx         # Native Teams reader UI (import / new squad)
│   │   └── TeamsBridgeIndicator.tsx   # Teams bridge indicator and simulator
│   ├── data/mockSquads.ts             # Sample squads
│   ├── hooks/
│   │   ├── useTeamsBridge.ts          # React hook for Teams bridge events
│   │   └── useTeamsNativeReader.ts    # React hook for the native Teams reader
│   ├── services/teamsBridge.ts        # Decoupled event service (WebSocket / BroadcastChannel)
│   ├── store/useDailyStore.ts         # Zustand store with persistence
│   ├── types/index.ts                 # TypeScript types
│   ├── utils/
│   │   ├── audio.ts                   # Web Audio alerts
│   │   └── formatters.ts              # Time and Teams Markdown formatters
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── src-tauri/
│   ├── native/teams_reader.swift      # Native Teams reader (Accessibility API)
│   ├── bin/teams-reader               # Compiled reader binary
│   ├── src/main.rs                    # Tauri entry point + scan_teams_participants command
│   ├── capabilities/default.json      # Tauri v2 permissions
│   ├── tauri.conf.json                # Window config (always on top, native title bar)
│   └── Cargo.toml
├── package.json
└── vite.config.ts
```

---

## Known limitations

- The Teams reader works on **macOS only** and has been tested with the new Teams (WebView-based) in English and Portuguese.
- Teams may change its interface labels at any time. If names stop being detected, check the marker list in `teams_reader.swift`.
- The Rust command finds `teams-reader` by a path relative to the working directory, which works in `tauri dev`. To use it in a production bundle, ship the helper as a Tauri [sidecar](https://v2.tauri.app/develop/sidecar/).
- In the npm package and the Rust crate, Tauri must be on the same major.minor version (for example `@tauri-apps/api` 2.13 with `tauri` 2.13), or `tauri dev` will refuse to start.
