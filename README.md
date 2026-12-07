**Language:** [English](README.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-Hant.md) | [日本語](README.ja.md)

# 研墨 (ResearchInk)

[![Backend tests](https://img.shields.io/badge/backend%20tests-100%20passed-green)](https://github.com/dreamnight16/research-ink/actions)
[![Python](https://img.shields.io/badge/python-3.11+-blue)](https://www.python.org/)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux%20%7C%20Android%20%7C%20iOS-lightgrey)]()

**A research assistant that runs on your own machine. Your data stays put.**

Unlike general-purpose AI chat, ResearchInk is purpose-built for researchers: deconstruct vague advisor directions, track papers across multiple sources, cross-validate formula derivations, evaluate project proposals objectively, and assist with thesis writing. Six purpose-built tools, each with its own interface — not crammed into a single chat box.

Three core principles: **data stays local, formulas must not be wrong, plugin system for extensibility.** Plus AI-powered dedup, research gap finder, and AI-text humanizer.

Ships as a Tauri desktop app and a local web UI. Windows, Linux, and macOS are the target desktop platforms.

## Interface

![ResearchInk Paper Tracker at 1440×900: paper library and focused reading pane](docs/screenshots/dndl/library-reader-1440.png)

*Paper Tracker with eight papers loaded from the local backend. At desktop width the 84px tool rail switches tools, and the library and reader share one page. Captured from this build at 1440×900.*

| Mobile paper list (390×844) | Mobile reader (390×844) |
| --- | --- |
| <img src="docs/screenshots/dndl/library-390.png" alt="Paper Tracker library at 390px wide" width="300"> | <img src="docs/screenshots/dndl/reader-390.png" alt="Focused reader at 390px wide" width="300"> |
| One column, with the tool rail along the bottom. | Selecting a paper opens the reader over the workspace; Back or Escape closes it. |

| Empty search result (390×844) | Backend unreachable (1440×900) |
| --- | --- |
| <img src="docs/screenshots/dndl/empty-390.png" alt="Empty search result at 390px wide" width="300"> | <img src="docs/screenshots/dndl/failure-1440.png" alt="Backend unreachable state at 1440px wide" width="620"> |
| A query with no matches gets an explicit empty state, not placeholder papers. | With the backend stopped, the page names the read failure instead of showing an empty library. |

| Mobile pairing (390×844) | Connected (390×844) | Pairing error (390×844) |
| --- | --- | --- |
| <img src="docs/screenshots/dndl/mobile-pair-390.png" alt="Mobile pairing screen at 390px wide" width="240"> | <img src="docs/screenshots/dndl/mobile-connected-390.png" alt="Connected mobile shell at 390px wide" width="240"> | <img src="docs/screenshots/dndl/mobile-error-390.png" alt="Pairing error at 390px wide" width="240"> |
| The Capacitor shell finds the desktop or accepts a manual IP, then asks for a 6-digit code. | A real one-time code from the local backend is exchanged for a token; the address and credential location are shown. | A wrong or expired code is reported as a pairing failure, not as a connection. |

The Web workbench follows DNDL 2.0: an 84px tool rail, a 62px top bar, 1.5px edges, solid hard shadows, and transitions built on the shared motion tokens. The Capacitor mobile shell reuses the same token roles and material rules in its own single-column composition. The object table, token roles, full screenshot set, and verification commands are in [docs/dndl-2.0.md](docs/dndl-2.0.md).

---

## Why ResearchInk?

| | ResearchInk | General AI Chat | Research Rabbit | Zotero |
|---|---|---|---|---|
| **Data stays local** | Yes (Ollama) | No | No | Partial |
| **Formula verification** | Dual-channel (SymPy + basic) | No | No | No |
| **Multi-source paper search** | ArXiv + Semantic Scholar + DBLP | No | Yes | No |
| **Triple dedup** | Title + arxiv_id + DOI | N/A | Partial | Partial |
| **AI-text humanizer** | Built-in (Chinese + English) | No | No | No |
| **Plugin extensibility** | Yes | No | No | Yes |
| **Advisor direction decoder** | Yes | Prompt engineering | No | No |

---

## Who is This For?

- **Graduate students** drowning in advisor feedback, paper tracking, and thesis writing
- **Research engineers** who need formula safety guarantees and can't send proprietary work to cloud APIs
- **Independent researchers** who want a unified toolchain without switching between 5 different apps

---

## Quick Start

Requires Python 3.11+, Node.js 18+, and Ollama.

**One-shot install:**
```bash
# Linux / macOS
curl -fsSL https://raw.githubusercontent.com/dreamnight16/research-ink/master/scripts/install.sh | bash

# Windows (PowerShell)
Invoke-WebRequest https://raw.githubusercontent.com/dreamnight16/research-ink/master/scripts/install.ps1 | Invoke-Expression
```

**Manual install:**
```bash
pip install -e ".[dev]"
python -m backend.main
```

Backend runs at `127.0.0.1:8000`. Then start the frontend:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

**Backend tests:**
```bash
python -m pytest -q
```

Expect `100 passed` (backend only; the frontend has separate Vitest tests).

**Docker:**
```bash
docker compose up
```

### Desktop App

Download the installer for your platform from [Releases](https://github.com/dreamnight16/research-ink/releases):

| Platform | Format | Size |
|----------|--------|------|
| Windows 10/11 | `.exe`（NSIS 安装器） | ~50MB |
| macOS 12+ (Apple Silicon) | `.dmg` | ~50MB |
| Linux (x86_64) | `.AppImage` / `.deb` | ~50MB |

> **Note:** The desktop app bundles the React frontend with a Tauri shell. Python 3.11+ and Ollama are required as runtime dependencies (not bundled).

### Mobile App (Companion)

The mobile shell is a Capacitor WebView target. It connects to the desktop backend over the same WiFi network and currently implements pairing and connection status; the six desktop tools are not mapped to mobile actions.

The repository contains no prebuilt `.apk` or `.ipa`; build the shell from source. Android 8+ and iOS 16+ are the target platforms, but no native container was run in this change.

1. On desktop: go to **Settings → 移动端配对**, generate a pairing code
2. On mobile: enter the desktop IP and pairing code to connect
3. After pairing, the shell shows the connected address and where the token is stored

```
cd mobile
npm ci
npm run build
npm run preview -- --port 5174
```

### Desktop App (Legacy / Qt)

> **Note:** The Qt frontend (`frontend_qt/`) is deprecated. Use the Tauri desktop app or the React Web app instead.

---

## Features

Six tools in the 84px left rail (+ a chat panel on demand): Advisor Decoder, Paper Tracker, Project Reviewer, Formula Validator, Thesis Writer, Project Lab.

### Advisor Decoder

Paste your advisor's words. Auto-decomposes into executable tasks with ordering and time estimates. Each task expands to show sub-steps and suggested resources. Advisor data is classified as confidential, forced to local model only.

### Paper Tracker

Set research keywords. Parallel fetches from ArXiv, Semantic Scholar, and DBLP. Papers displayed in a feed with one-click Chinese summaries. Auto-updates every hour in the background.

Triple dedup (title similarity + arxiv_id + DOI) ensures no preprint appears twice. Click "Find Ideas" to analyze the current paper list across 10+ dimensions (theory, efficiency, robustness, fairness, etc.), flagging research gaps sorted by confidence.

### Project Reviewer

Submit a project name and description. Scores on three dimensions — novelty, soundness, methodology — with specific weaknesses and improvement suggestions.

### Formula Validator

Split-pane LaTeX source and rendered preview. Submit for dual-channel validation: basic checks (bracket matching, division by zero, domain) + SymPy symbolic computation. Both channels must pass for a green light. No LLM involved — pure local symbolic computation.

### Thesis Writer

Generates structured outlines with estimated word counts. Supports BibTeX paste-and-parse. Bottom panel has an "AI-text humanizer" tool that detects AI writing traces and auto-cleans.

### Project Lab

Structured project → experiment records backed by SQLite. Every save writes a version snapshot, so projects and experiments can be checkpointed and rolled back to an earlier state. Deleting a project also deletes its version history.

---

## Plugin System

Plugins live in `~/.research-ink/plugins/`. Load them via Settings → Plugin Manager. Minimum requirement: `plugin.toml` + `plugin.py`. See `plugin_schema/API.md` for the development guide. Supports lifecycle management, hot-load/unload, and event bus.

---

## Architecture

| Component | Description |
|---|---|
| Plugin Engine | Lifecycle management, hot-load/unload, event bus |
| Task Scheduler | Auto-fetch papers hourly |
| WebSocket | Real-time push of paper updates to frontend |
| Security Layer | 3-tier data classification + cloud operation interception + audit logs |
| Storage | SQLite (structured data) + ChromaDB (vectors) + local files (config, plugins) |

## Data Security

Default: all operations use local Ollama. Cloud API keys are optional — if you don't fill them in, nothing leaves your machine.

- Confidential data is forced local; cloud operations are auto-blocked
- Cloud outbound traffic has audit logs
- Data is stored in `~/.research-ink/`. There is no built-in backup/restore: stop the app, then copy the whole directory (including `research.db-wal` / `-shm` if present) to back it up

## Limitations

- The paper tracker fetches metadata and abstracts live; fetched papers are not persisted, and no production code path writes documents into ChromaDB. `/api/knowledge/search` therefore returns empty results on a default install.
- Retrieval and summaries use titles and abstracts only.
- There is no built-in backup/restore; copying the data directory manually (while stopped) is the only supported backup.
- The Tauri desktop shell packages the React frontend only. It does not bundle or start the Python backend; Ollama is not bundled either.

## Tech Stack

| Layer | Stack |
|---|---|
| Backend | Python, FastAPI, SQLite, ChromaDB, SymPy, SciPy |
| Frontend | React 18, TypeScript, Vite, KaTeX |
| Desktop Shell | Tauri (Rust) |
| Fonts | DNDL 2.0 bundled: Dela Gothic One, M PLUS Rounded 1c, Noto Sans SC/JP, Zen Maru Gothic, mono |

## Related

- [myBlog](https://github.com/dreamnight16/myBlog) — Author's blog, more research-related articles

## License

MIT

---

<div align="center">

**Language / 语言 / 言語**

[**English**](README.md) | [**简体中文**](README.zh-CN.md) | [**繁體中文**](README.zh-Hant.md) | [**日本語**](README.ja.md)

</div>
