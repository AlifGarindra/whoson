# CLAUDE.md — whoson

## Project overview

`whoson` is a CLI tool that gives developers early warning when teammates are working on the same files, preventing merge conflicts before they happen. It uses **git notes** as a transport layer — no external server, no database, just git itself.

Built with Node.js + TypeScript, published to npm.

---

## Tech stack

| Layer | Library | Why |
|---|---|---|
| CLI framework | `commander` | Parsing commands, flags, help text |
| Git integration | `simple-git` | Read/write git notes, get current branch/remote |
| Terminal output | `chalk` | Colored, readable CLI output |
| Local config | `conf` | Store username and user preferences |
| Runtime | Node.js 18+ | Cross-platform, all devs already have it |
| Language | TypeScript | Type safety, better DX |
| Test | `vitest` | Fast unit tests |

---

## Repo structure

```
whoson/
├── src/
│   ├── commands/
│   │   ├── start.ts       # whoson start <file>
│   │   ├── done.ts        # whoson done [file]
│   │   ├── status.ts      # whoson status
│   │   └── log.ts         # whoson log
│   ├── core/
│   │   ├── notes.ts       # read/write/parse git notes
│   │   ├── repo.ts        # get current branch, user, remote info
│   │   ├── store.ts       # serialize/deserialize whoson state
│   │   └── config.ts      # load & merge project + user config
│   ├── utils/
│   │   ├── output.ts      # chalk formatting helpers
│   │   └── time.ts        # parseDuration(), formatRelative()
│   └── index.ts           # CLI entrypoint, registers commands
├── tests/
│   ├── notes.test.ts
│   ├── store.test.ts
│   ├── config.test.ts
│   ├── time.test.ts
│   └── commands.test.ts
├── whoson.config.json     # project-level config (committed)
├── CLAUDE.md
├── README.md
├── package.json
└── tsconfig.json
```

---

## Core concept: git notes as transport

`whoson` stores active session data inside **git notes** on the latest commit, under the namespace `refs/notes/whoson`. This means:

- No external server needed
- Data travels with `git push / git fetch`
- Doesn't affect commit history or diffs
- Works with any git remote (GitHub, GitLab, Bitbucket)

### Data shape stored in git notes

```json
{
  "sessions": [
    {
      "user": "age",
      "email": "age@company.com",
      "file": "src/screens/PaymentScreen.tsx",
      "branch": "feature/payment-v2",
      "startedAt": "2025-04-22T08:00:00Z"
    }
  ],
  "history": [
    {
      "user": "age",
      "email": "age@company.com",
      "file": "src/screens/PaymentScreen.tsx",
      "branch": "feature/payment-v2",
      "startedAt": "2025-04-21T08:00:00Z",
      "endedAt": "2025-04-21T10:00:00Z",
      "action": "done"
    }
  ]
}
```

`sessions` = currently active (filtered by `sessionExpiry` when displaying).
`history` = completed/expired sessions, used by `whoson log`, filtered by `--since` / `logWindow`.

---

## Configuration

`whoson` supports two levels of config:

### 1. Project-level — `whoson.config.json` (committed to repo)

Shared across the whole team. Put this in the root of the repo.

```json
{
  "sessionExpiry": "8h",
  "logWindow": "2d",
  "warnIfOlderThan": "4h"
}
```

| Key | Default | Description |
|---|---|---|
| `sessionExpiry` | `"8h"` | Auto-expire sessions older than this. After this duration, a session is treated as stale and hidden from `status`. |
| `logWindow` | `"7d"` | Default time window for `whoson log`. How far back history is shown. |
| `warnIfOlderThan` | `"4h"` | If someone's session is older than this, show a softer warning ("might be stale") instead of a hard conflict warning. |

### 2. User-level — `~/.config/whoson/config.json` (local only, not committed)

Personal preferences that override project config.

```json
{
  "name": "age",
  "email": "age@company.com"
}
```

### Config resolution order

1. CLI flag (highest priority) — e.g. `--since 2d`
2. User-level config
3. Project-level `whoson.config.json`
4. Built-in defaults (lowest priority)

### Time format

All duration values use a simple string format:

| Format | Meaning |
|---|---|
| `"1h"` | 1 hour |
| `"4h"` | 4 hours |
| `"1d"` | 1 day |
| `"2d"` | 2 days |
| `"1w"` | 1 week |

Parsing logic lives in `utils/time.ts` — `parseDuration(str): number` returns milliseconds.

```ts
parseDuration("2d")  // → 172800000
parseDuration("4h")  // → 14400000
parseDuration("1w")  // → 604800000
```

---

## Commands

### `whoson init`
One-time setup. Saves username to local config.
```bash
whoson init
# → What's your name? age
# → Config saved to ~/.config/whoson/config.json
```

### `whoson start <file>`
Mark that you're starting work on a file. Warns if someone else is already on it.
```bash
whoson start src/screens/PaymentScreen.tsx

# If clear:
# ✓ Marked as working on PaymentScreen.tsx

# If conflict:
# ⚠ Heads up! budi is already working on this file
#   Started: 2 hours ago
#   Branch: feature/payment-v2
# Continue anyway? (y/n)
```

### `whoson done [file]`
Mark a file (or all your files) as done.
```bash
whoson done src/screens/PaymentScreen.tsx
whoson done --all
```

### `whoson status`
Show who's currently working on what. By default only shows sessions within `sessionExpiry` window.
```bash
whoson status
whoson status --max-age 4h   # only show sessions started within last 4h
whoson status --max-age 1d   # show sessions from last 1 day

# Output:
# Active sessions:
# age       src/screens/PaymentScreen.tsx   (feature/payment-v2)  — 1 hour ago
# budi      src/components/Button.tsx        (fix/button-style)    — 30 min ago

# Stale sessions (older than warnIfOlderThan):
# raka      src/utils/format.ts              (fix/formatting)      — 6 hours ago  ⚠ might be stale
```

### `whoson log`
Show recent activity history. Default window from `logWindow` config.
```bash
whoson log                          # use logWindow from config (default 7d)
whoson log --since 2d               # last 2 days
whoson log --since 6h               # last 6 hours
whoson log --since 1w               # last 1 week
whoson log --file src/screens/PaymentScreen.tsx   # filter by file

# Output:
# Activity (last 2 days):
# age     started  src/screens/PaymentScreen.tsx     2 hours ago
# budi    done     src/components/Button.tsx          5 hours ago
# age     done     src/screens/PaymentScreen.tsx      1 day ago
```

### `whoson sync`
Manually push/pull notes to/from remote. Normally called automatically by start/done.
```bash
whoson sync
```

---

## Implementation notes

### notes.ts — core logic
- Use `simple-git` to run `git notes --ref=whoson add` and `git notes --ref=whoson show`
- Always fetch latest notes before reading (`git fetch origin refs/notes/whoson`)
- Always push after writing (`git push origin refs/notes/whoson`)
- Handle merge conflicts in notes by taking union of both session lists (last-write-wins per user+file combo)

### store.ts
- Parse raw git notes string → `WhosonState` object
- Serialize back to JSON string for storage
- Prune stale sessions based on `sessionExpiry` from config (not hardcoded 24h)
- Keep pruned sessions in a separate `history` array (for `whoson log`), don't delete them entirely

### config.ts (new)
- Load and merge config from three sources: defaults → `whoson.config.json` → `~/.config/whoson/config.json`
- Export a single `getConfig()` function that returns the resolved config object
- CLI flags passed per-command override the resolved config at call site, not in this module

### time.ts
- `parseDuration(str: string): number` — parse "2d", "4h", "1w" → milliseconds
- `formatRelative(date: Date): string` — format date as "2 hours ago", "1 day ago"
- Throw a clear error if format is unrecognized: `Invalid duration format: "2days". Use formats like "2d", "4h", "1w".`

### repo.ts
- Get current git user: `git config user.name`
- Get current branch: `git rev-parse --abbrev-ref HEAD`
- Get latest commit hash: `git rev-parse HEAD`
- Check if inside a git repo, throw friendly error if not

### output.ts
- All user-facing output goes through this module, never raw `console.log`
- Exports: `info()`, `warn()`, `success()`, `error()`, `table()`

---

## package.json scripts

```json
{
  "scripts": {
    "build": "tsc",
    "dev": "tsx src/index.ts",
    "test": "vitest",
    "lint": "eslint src",
    "prepublishOnly": "npm run build && npm test"
  },
  "bin": {
    "whoson": "./dist/index.js"
  }
}
```

---

## Error handling conventions

- Always catch git errors and show friendly messages (e.g. "Not inside a git repository")
- Never throw uncaught errors to the user — wrap all command handlers in try/catch
- Exit with code 1 on error, 0 on success
- Warn (don't error) if remote sync fails — local state still works offline

---

## What NOT to build (scope boundary)

- No UI, no web dashboard
- No authentication — trust git config `user.name` as identity
- No real-time push notifications — pull-based only (sync on start/done)
- No support for non-git projects
- No AI features

---

## Definition of done for v1.0

- [ ] `whoson init` saves user config
- [ ] `whoson start` reads + writes git notes, warns on conflict
- [ ] `whoson done` clears session, moves to history
- [ ] `whoson status` shows active sessions, respects `--max-age` flag
- [ ] `whoson log` shows history, respects `--since` flag and `logWindow` config
- [ ] `whoson sync` push/pull notes manually
- [ ] `whoson.config.json` project-level config works (sessionExpiry, logWindow, warnIfOlderThan)
- [ ] `parseDuration()` supports `h`, `d`, `w` formats with clear error on invalid input
- [ ] Stale sessions show softer warning based on `warnIfOlderThan`
- [ ] Works on macOS, Linux, Windows
- [ ] Published to npm as `whoson`
- [ ] README with install + usage instructions