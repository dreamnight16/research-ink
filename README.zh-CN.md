**语言 / Language:** [English](README.md) | [简体中文](README.zh-CN.md) | [繁體中文](README.zh-Hant.md) | [日本語](README.ja.md)

# 研墨 / ResearchInk

[![Backend tests](https://img.shields.io/badge/backend%20tests-100%20passed-green)](https://github.com/dreamnight16/research-ink/actions)
[![Python](https://img.shields.io/badge/python-3.11+-blue)](https://www.python.org/)
[![License](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![Platform](https://img.shields.io/badge/platform-Windows%20%7C%20macOS%20%7C%20Linux%20%7C%20Android%20%7C%20iOS-lightgrey)]()

**一个跑在你电脑上、数据不出门的科研助手。**

跟通用 AI 聊天不一样。研墨是专门给做科研的人用的：能拆解导师给的模糊方向、跨源追踪最新论文、交叉验证公式推导、客观评估项目方案、辅助论文写作。六个工具各有各的界面，不是塞进一个聊天框里将就。

核心就三条：**数据不出本机、公式不允许出错、支持装自己的插件。** 附带 AI 去重、AI 找思路、去 AI 味。

## 界面

![研墨追新论文：1440×900 下的论文库与专注阅读器](docs/screenshots/dndl/library-reader-1440.png)

*本机后端已加载 8 篇论文。桌面宽度下左侧 84px 工具导轨负责切换工具，论文库和阅读器在同一页并排；截图为当前构建在 1440×900 的实际运行画面。*

| 手机论文列表（390×844） | 手机阅读器（390×844） |
| --- | --- |
| <img src="docs/screenshots/dndl/library-390.png" alt="390 像素宽下的论文库" width="300"> | <img src="docs/screenshots/dndl/reader-390.png" alt="390 像素宽下的专注阅读器" width="300"> |
| 单列列表，底部是工具导轨。 | 点选论文后阅读器覆盖工作区；返回按钮或 Escape 关闭。 |

| 空搜索结果（390×844） | 后端不可达（1440×900） |
| --- | --- |
| <img src="docs/screenshots/dndl/empty-390.png" alt="390 像素宽下的空搜索结果" width="300"> | <img src="docs/screenshots/dndl/failure-1440.png" alt="1440 像素宽下的后端不可达状态" width="620"> |
| 没有匹配结果时给出明确空态，不生成占位论文。 | 后端停止时页面直接说明读取失败，不显示成“没有论文”。 |

| 移动端配对（390×844） | 已连接（390×844） | 配对失败（390×844） |
| --- | --- | --- |
| <img src="docs/screenshots/dndl/mobile-pair-390.png" alt="390 像素宽下的移动端配对页" width="240"> | <img src="docs/screenshots/dndl/mobile-connected-390.png" alt="390 像素宽下的已连接移动壳" width="240"> | <img src="docs/screenshots/dndl/mobile-error-390.png" alt="390 像素宽下的配对失败" width="240"> |
| Capacitor 移动壳自动发现桌面端，失败时可手动填写 IP，再输入 6 位配对码。 | 用本机后端真实生成的一次性配对码换取 token；页面显示已连接地址和凭据保存位置。 | 错误或过期的配对码显示为配对失败，不伪装成连接成功。 |

Web 工作台按 DNDL 2.0 实现：84px 工具导轨、62px 顶栏、1.5px 边线、实色硬偏移，以及共享的运动 token。Capacitor 移动壳在独立的单列构图中复用同一套 token 角色与材质规则。对象表、token 角色、完整截图清单和验证命令见 [docs/dndl-2.0.md](docs/dndl-2.0.md)。

---

## 为什么是研墨？

| | 研墨 | 通用 AI 聊天 | Research Rabbit | Zotero |
|---|---|---|---|---|
| **数据留在本机** | 是（Ollama） | 否 | 否 | 部分 |
| **公式验证** | 双通道（SymPy + 基础校验） | 否 | 否 | 否 |
| **多来源论文搜索** | ArXiv + Semantic Scholar + DBLP | 否 | 是 | 否 |
| **三重去重** | 标题 + arxiv_id + DOI | 不适用 | 部分 | 部分 |
| **AI 文本润饰** | 内置（中英） | 否 | 否 | 否 |
| **插件扩展** | 是 | 否 | 否 | 是 |
| **导师方向拆解** | 是 | 依赖提示词 | 否 | 否 |

---

## 谁适合用？

- 被导师反馈、论文追踪和论文写作同时压着的研究生
- 需要公式安全保证、不能把专有工作发给云端 API 的研发工程师
- 想用一套工具完成工作、不想在 5 个应用之间来回切换的独立研究者

---

## 快速开始

需要 Python 3.11+、Node.js 18+ 和 Ollama。

**一键安装：**
```bash
# Linux / macOS
curl -fsSL https://raw.githubusercontent.com/dreamnight16/research-ink/master/scripts/install.sh | bash

# Windows (PowerShell)
Invoke-WebRequest https://raw.githubusercontent.com/dreamnight16/research-ink/master/scripts/install.ps1 | Invoke-Expression
```

**手动安装：**
```bash
pip install -e ".[dev]"
python -m backend.main
```

后端运行在 `127.0.0.1:8000`。然后启动前端：

```bash
cd frontend
npm install
npm run dev
```

浏览器打开 `http://localhost:5173`。

**后端测试：**
```bash
python -m pytest -q
```

预期 `100 passed`（仅后端；前端有独立的 Vitest 测试）。

**Docker：**
```bash
docker compose up
```

### 桌面应用

从 [Releases](https://github.com/dreamnight16/research-ink/releases) 下载安装包：

| 平台 | 格式 | 大小 |
|------|------|------|
| Windows 10/11 | `.exe`（NSIS 安装器） | ~50MB |
| macOS 12+（Apple Silicon） | `.dmg` | ~50MB |
| Linux (x86_64) | `.AppImage` / `.deb` | ~50MB |

桌面应用使用 Tauri 壳打包 React 前端，不内置也不启动 Python 后端，需另行启动后端。需 Python 3.11+ 和 Ollama。

### 移动端（配套应用）

移动壳是 Capacitor WebView 工程，通过局域网连接桌面后端。当前只实现配对与连接状态，桌面六个工具尚未映射为移动端操作。

仓库不包含预构建的 `.apk` 或 `.ipa`，需从源码构建。目标平台为 Android 8+ 与 iOS 16+，但本次没有运行任何原生容器。

1. 桌面端打开 **设置 → 移动端配对**，生成配对码
2. 移动端输入桌面 IP 和配对码完成连接
3. 配对成功后显示已连接地址与凭据保存位置

```
cd mobile
npm ci
npm run build
npm run preview -- --port 5174
```

### Qt 桌面（已废弃）

> Qt 前端 (`frontend_qt/`) 已废弃，请使用 Tauri 桌面应用或 React Web 前端。

---

## 功能

左侧 84px 工具导轨中的六个工具（对话按需打开）：读懂导师、追新论文、审项目、验公式、写论文、项目实验室。

### 读懂导师

粘贴导师的话。自动拆解为可执行任务，含排序和时间估算。每项任务可展开显示子步骤和建议资源。导师数据属机密级别，强制使用本地模型。

### 追新论文

设置研究关键词。并行抓取 ArXiv、Semantic Scholar 和 DBLP。论文以信息流展示，一键获取中文摘要。后台每小时自动更新。

三重去重（标题相似度 + arxiv_id + DOI）确保无预印本重复出现。点击「找思路」从 10+ 维度（理论性、效率、鲁棒性、公平性等）分析当前论文列表，按可信度排序标注研究空白。

### 审项目

提交项目名称和描述。从三个维度评分 — 创新性、严谨性、方法论 — 并给出具体弱点和改进建议。

### 验公式

左右分栏 LaTeX 源码与渲染预览。提交后双通道验证：基础检查（括号匹配、除零、定义域）+ SymPy 符号计算。两通道均通过才亮绿灯。不涉及任何 LLM — 纯本地符号计算。

### 写论文

生成结构化大纲，含估算字数。支持 BibTeX 粘贴解析。底部面板有「去 AI 味」工具，检测 AI 写作痕迹并自动清理。

### 项目实验室

用 SQLite 结构化记录项目 → 实验。每次保存自动写入版本快照，可为项目和实验打检查点并回滚到较早状态。删除项目会同时删除其版本历史。

---

## 插件系统

插件存放于 `~/.research-ink/plugins/`。通过设置 → 插件管理器加载。最低要求：`plugin.toml` + `plugin.py`。开发指南见 `plugin_schema/API.md`。支持生命周期管理、热加载/卸载和事件总线。

---

## 架构

| 组件 | 说明 |
|---|---|
| 插件引擎 | 生命周期管理、热加载/卸载、事件总线 |
| 任务调度器 | 每小时自动抓取论文 |
| WebSocket | 实时推送论文更新到前端 |
| 安全层 | 三级数据分类 + 云端操作拦截 + 审计日志 |
| 存储 | SQLite（结构化数据）+ ChromaDB（向量）+ 本地文件（配置、插件） |

## 数据安全

默认：所有操作使用本地 Ollama。云端 API 密钥为可选 — 不填就不会有任何数据离开你的机器。

- 机密数据强制本地；云端操作自动拦截
- 云端出站流量有审计日志
- 数据存储在 `~/.research-ink/`。没有内置备份/恢复：停止应用后复制整个目录（如存在 `research.db-wal` / `-shm` 一并复制）即为备份

## 限制

- 追新论文为实时抓取元数据与摘要，抓到的论文不会落库；生产代码没有任何路径把文档写入 ChromaDB，因此默认安装下 `/api/knowledge/search` 返回空结果。
- 检索与摘要只使用题名和摘要。
- 没有内置备份/恢复；唯一受支持的备份方式是在停止应用后手动复制数据目录。
- Tauri 桌面壳只打包 React 前端，不内置也不启动 Python 后端；Ollama 同样需要单独安装。

## 技术栈

| 层 | 技术 |
|---|---|
| 后端 | Python, FastAPI, SQLite, ChromaDB, SymPy, SciPy |
| 前端 | React 18, TypeScript, Vite, KaTeX |
| 桌面壳 | Tauri (Rust) |
| 字体 | DNDL 2.0 打包：Dela Gothic One、M PLUS Rounded 1c、Noto Sans SC/JP、Zen Maru Gothic、等宽字体 |

## 相关项目

- [myBlog](https://github.com/dreamnight16/myBlog) — 作者博客，更多科研相关文章

## License

MIT

---

<div align="center">

**Language / 语言 / 言語**

[**English**](README.md) | [**简体中文**](README.zh-CN.md) | [**繁體中文**](README.zh-Hant.md) | [**日本語**](README.ja.md)

</div>
