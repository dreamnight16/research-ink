**語言 / Language:** [English](README.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-Hant.md) | [日本語](README.ja.md)

# 研墨 / ResearchInk

[![Backend tests](https://img.shields.io/badge/backend%20tests-100%20passed-green)](https://github.com/dreamnight16/research-ink/actions)
[![Python](https://img.shields.io/badge/python-3.11+-blue)](https://www.python.org/)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux%20%7C%20Android%20%7C%20iOS-lightgrey)]()

**一個跑在你電腦上、資料不出門的科研助手。**

跟通用 AI 聊天不一樣。研墨是專門給做科研的人用的：能拆解指導教授給的模糊方向、跨來源追蹤最新論文、交叉驗證公式推導、客觀評估專案方案、輔助論文寫作。六個工具各有各的介面，不是塞進一個聊天框裡將就。

核心就三條：**資料不出本機、公式不允許出錯、支援裝自己的外掛程式。** 附帶 AI 去重、AI 找思路、去 AI 味。

## 介面

![研墨追新論文：1440×900 下的論文庫與專注閱讀器](docs/screenshots/dndl/library-reader-1440.png)

*本機後端已載入 8 篇論文。桌面寬度下左側 84px 工具導軌負責切換工具，論文庫和閱讀器在同一頁並排；截圖為目前建置在 1440×900 的實際執行畫面。*

| 手機論文列表（390×844） | 手機閱讀器（390×844） |
| --- | --- |
| <img src="docs/screenshots/dndl/library-390.png" alt="390 像素寬下的論文庫" width="300"> | <img src="docs/screenshots/dndl/reader-390.png" alt="390 像素寬下的專注閱讀器" width="300"> |
| 單列清單，底部是工具導軌。 | 點選論文後閱讀器覆蓋工作區；返回按鈕或 Escape 關閉。 |

| 空搜尋結果（390×844） | 後端無法連線（1440×900） |
| --- | --- |
| <img src="docs/screenshots/dndl/empty-390.png" alt="390 像素寬下的空搜尋結果" width="300"> | <img src="docs/screenshots/dndl/failure-1440.png" alt="1440 像素寬下的後端無法連線狀態" width="620"> |
| 沒有符合結果時顯示明確空狀態，不產生佔位論文。 | 後端停止時頁面直接說明讀取失敗，不顯示成「沒有論文」。 |

| 行動端配對（390×844） | 已連線（390×844） | 配對失敗（390×844） |
| --- | --- | --- |
| <img src="docs/screenshots/dndl/mobile-pair-390.png" alt="390 像素寬下的行動端配對頁" width="240"> | <img src="docs/screenshots/dndl/mobile-connected-390.png" alt="390 像素寬下的已連線行動殼" width="240"> | <img src="docs/screenshots/dndl/mobile-error-390.png" alt="390 像素寬下的配對失敗" width="240"> |
| Capacitor 行動殼自動探索桌面端，失敗時可手動填寫 IP，再輸入 6 位配對碼。 | 用本機後端真實產生的一次性配對碼換取 token；頁面顯示已連線位址和憑據儲存位置。 | 錯誤或過期的配對碼顯示為配對失敗，不偽裝成連線成功。 |

Web 工作台依 DNDL 2.0 實作：84px 工具導軌、62px 頂欄、1.5px 邊線、實色硬偏移，以及共用的運動 token。Capacitor 行動殼在獨立的單列構圖中沿用同一套 token 角色與材質規則。物件表、token 角色、完整截圖清單和驗證指令見 [docs/dndl-2.0.md](docs/dndl-2.0.md)。

---

## 為什麼是研墨？

| | 研墨 | 通用 AI 聊天 | Research Rabbit | Zotero |
|---|---|---|---|---|
| **資料留在本機** | 是（Ollama） | 否 | 否 | 部分 |
| **公式驗證** | 雙通道（SymPy + 基礎檢查） | 否 | 否 | 否 |
| **多來源論文搜尋** | ArXiv + Semantic Scholar + DBLP | 否 | 是 | 否 |
| **三重去重** | 標題 + arxiv_id + DOI | 不適用 | 部分 | 部分 |
| **AI 文字潤飾** | 內建（中英） | 否 | 否 | 否 |
| **外掛擴充** | 是 | 否 | 否 | 是 |
| **指導方向拆解** | 是 | 依賴提示詞 | 否 | 否 |

---

## 誰適合用？

- 同時被指導教授回饋、論文追蹤和論文寫作壓著的研究生
- 需要公式安全保證、不能把專有工作送到雲端 API 的研發工程師
- 想用一套工具完成工作、不想在 5 個應用之間來回切換的獨立研究者

---

## 安裝與執行

需要 Python 3.11+、Node.js 18+ 和 Ollama。

**一鍵安裝：**
```bash
# Linux / macOS
curl -fsSL https://raw.githubusercontent.com/dreamnight16/research-ink/master/scripts/install.sh | bash

# Windows (PowerShell)
Invoke-WebRequest https://raw.githubusercontent.com/dreamnight16/research-ink/master/scripts/install.ps1 | Invoke-Expression
```

**手動安裝：**
```bash
pip install -e ".[dev]"
python -m backend.main
```

後端執行在 `127.0.0.1:8000`。然後啟動前端：

```bash
cd frontend
npm install
npm run dev
```

瀏覽器開啟 `http://localhost:5173`。

**後端測試：**
```bash
python -m pytest -q
```

預期 `100 passed`（僅後端；前端有獨立的 Vitest 測試）。

**Docker：**
```bash
docker compose up
```

### 桌面應用程式

從 [Releases](https://github.com/dreamnight16/research-ink/releases) 下載安裝包：

| 平台 | 格式 | 大小 |
|------|------|------|
| Windows 10/11 | `.exe`（NSIS 安裝器） | ~50MB |
| macOS 12+（Apple Silicon） | `.dmg` | ~50MB |
| Linux (x86_64) | `.AppImage` / `.deb` | ~50MB |

桌面應用程式使用 Tauri 殼打包 React 前端，不內建也不啟動 Python 後端，需另行啟動後端。需 Python 3.11+ 和 Ollama。

### 行動端（配套應用）

行動殼是 Capacitor WebView 工程，透過局域網連接桌面後端。目前只實作配對與連線狀態，桌面六個工具尚未映射為行動端操作。

倉庫不包含預先建置的 `.apk` 或 `.ipa`，需從原始碼建置。目標平台為 Android 8+ 與 iOS 16+，但本次沒有執行任何原生容器。

1. 桌面端打開 **設定 → 行動端配對**，生成配對碼
2. 行動端輸入桌面 IP 和配對碼完成連接
3. 配對成功後顯示已連線位址與憑據儲存位置

```
cd mobile
npm ci
npm run build
npm run preview -- --port 5174
```

### Qt 桌面（已廢棄）

> Qt 前端 (`frontend_qt/`) 已廢棄，請使用 Tauri 桌面應用程式或 React Web 前端。

---

## 功能

左側 84px 工具導軌中的六個工具（對話按需開啟）：讀懂導師、追新論文、審專案、驗公式、寫論文、專案實驗室。

### 讀懂導師

貼上導師的話。自動拆解為可執行任務，含排序和時間估算。每項任務可展開顯示子步驟和建議資源。導師資料屬機密等級，強制使用本地模型。

### 追新論文

設定研究關鍵字。並行抓取 ArXiv、Semantic Scholar 和 DBLP。論文以資訊流展示，一鍵取得中文摘要。後台每小時自動更新。

三重去重（標題相似度 + arxiv_id + DOI）確保無預印本重複出現。點選「找思路」從 10+ 維度（理論性、效率、穩健性、公平性等）分析目前論文列表，按可信度排序標註研究空白。

### 審專案

提交專案名稱和描述。從三個維度評分 — 創新性、嚴謹性、方法論 — 並給出具體弱點和改進建議。

### 驗公式

左右分欄 LaTeX 原始碼與渲染預覽。提交後雙通道驗證：基礎檢查（括號匹配、除零、定義域）+ SymPy 符號計算。兩通道均通過才亮綠燈。不涉及任何 LLM — 純本地符號計算。

### 寫論文

產生結構化大綱，含估算字數。支援 BibTeX 貼上解析。底部面板有「去 AI 味」工具，偵測 AI 寫作痕跡並自動清理。

### 專案實驗室

用 SQLite 結構化記錄專案 → 實驗。每次儲存自動寫入版本快照，可為專案和實驗建立檢查點並回復到較早狀態。刪除專案會同時刪除其版本歷史。

---

## 外掛程式系統

外掛程式存放於 `~/.research-ink/plugins/`。透過設定 → 外掛程式管理器載入。最低要求：`plugin.toml` + `plugin.py`。開發指南見 `plugin_schema/API.md`。支援生命週期管理、熱載入/卸載和事件匯流排。

---

## 架構

| 元件 | 說明 |
|---|---|
| 外掛程式引擎 | 生命週期管理、熱載入/卸載、事件匯流排 |
| 任務排程器 | 每小時自動抓取論文 |
| WebSocket | 即時推送論文更新到前端 |
| 安全層 | 三級資料分類 + 雲端操作攔截 + 稽核日誌 |
| 儲存 | SQLite（結構化資料）+ ChromaDB（向量）+ 本地檔案（設定、外掛程式） |

## 資料安全

預設：所有操作使用本地 Ollama。雲端 API 金鑰為可選 — 不填就不會有任何資料離開你的機器。

- 機密資料強制本地；雲端操作自動攔截
- 雲端出站流量有稽核日誌
- 資料儲存在 `~/.research-ink/`。沒有內建備份/還原：停止應用程式後複製整個目錄（若存在 `research.db-wal` / `-shm` 一併複製）即為備份

## 限制

- 追新論文僅即時抓取中繼資料與摘要，抓到的論文不會落庫；生產程式碼沒有任何路徑把文件寫入 ChromaDB，因此預設安裝下 `/api/knowledge/search` 回傳空結果。
- 檢索與摘要只使用標題和摘要。
- 沒有內建備份/還原；唯一受支援的備份方式是在停止應用程式後手動複製資料目錄。
- Tauri 桌面殼只打包 React 前端，不內建也不啟動 Python 後端；Ollama 同樣需要另外安裝。

## 技術棧

| 層 | 技術 |
|---|---|
| 後端 | Python, FastAPI, SQLite, ChromaDB, SymPy, SciPy |
| 前端 | React 18, TypeScript, Vite, KaTeX |
| 桌面殼 | Tauri (Rust) |
| 字型 | DNDL 2.0 內建：Dela Gothic One、M PLUS Rounded 1c、Noto Sans SC/JP、Zen Maru Gothic、等寬字型 |

## 相關專案

- [myBlog](https://github.com/dreamnight16/myBlog) — 作者部落格，更多科研相關文章

## License

MIT

---

<div align="center">

**Language / 语言 / 言語**

[**English**](README.md) | [**简体中文**](README.zh-CN.md) | [**繁體中文**](README.zh-Hant.md) | [**日本語**](README.ja.md)

</div>
