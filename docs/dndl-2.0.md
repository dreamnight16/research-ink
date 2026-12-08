# DNDL 2.0 迁移：研墨文献工作台

> 归档说明：本文记录 task-41 的 DNDL 2.0 迁移，保留作历史依据。DNDL 3.0 迁移（task-5）已删除 2.0 固定层、旧字体和第 4 节列出的 2.0 截图，下文图片链接不再指向现存文件；当前界面与截图见根目录四语 README 的 Interface 段和 `docs/DNDL-DECISIONS.md`。

本文记录 research-ink 的 Web 前端与移动壳在 task-41 中的 DNDL 2.0 迁移范围、对象映射、token 用法和可复核证据。迁移依据是 dreamnight-design 仓库 main 分支的 DNDL 2.0.0（commit `72b8eb4a225e8e2cc59f461e0d6829f18d0e1233`）；随后 vendored 资产同步到 DNDL 2.0.1（commit `e5327c9e7269f5fb16ae675ff42e0a8265836752`），当前来源以 `frontend/public/vendor/dndl/VERSION` 与 `mobile/public/vendor/dndl/VERSION` 为准，两份副本路径与文件一致。

## 1. 范围与约束

- 迁移对象：共享工作台外壳（工具 rail、顶栏、stage）、设置抽屉、对话抽屉、Paper Tracker 的文献库、阅读器、检索、关键词和状态反馈，以及 Capacitor 移动壳的配对页。
- 六个工具仍由 `frontend/src/core/pluginRegistry.ts` 注册，工具对象的 `displayName`、`kicker`、`tagline`、`facts` 保持为唯一内容来源。
- 未改后端 API 契约。文献列表来自 `POST /api/literature/feed`，需要 `Authorization: Bearer <token>`。
- Web 直接加载 `frontend/public/vendor/dndl/dndl.css`、`dndl.js` 和 `frontend/public/vendor/assets/fonts/`，不引入额外的组件运行时。
- 移动壳直接加载同一份上游资产的副本：`mobile/public/vendor/dndl/dndl.css`、`dndl.js` 和 `mobile/public/vendor/assets/fonts/`。`dndl.css` 与 `dndl.js` 的 SHA-256 和 Web 副本一致；1.0 的 `tokens.css`、`materials.css`、`motion.css` 已删除，`mobile.css` 不再出现 `--dn-*`。
- 移动壳保持自己的单列构图：墨色品牌面、配对卡、连接状态与已连接事实表；它不复制 Web 的 84px 工具 rail，也不承担文献库阅读。共享的是语法、token 角色、材质和运动规则。
- 本次没有重排其他五个工具面板内部的表单和表格；DNDL 2.0 合规范围限共享壳层、Paper Tracker 与移动配对壳。这个边界在“未验证与限制”中再次说明。

## 2. 对象表

对象、属性、关系与动作以实际 JSX 和 CSS 为准；空间值来自 `frontend/src/styles/theme.css`。

| 对象 | 属性 | 关系 | 动作 | 空间与材质 |
| --- | --- | --- | --- | --- |
| 工具（Tool） | `name`、`displayName`、`kicker`、`tagline`、`facts[]`、序号 | 在 `pluginRegistry` 中注册；在 rail 中按注册顺序排列；选中工具决定 stage 中的 panel；每个工具通过 `data-tool` 给出 `--tool-accent` | 点击、键盘 Enter/Space 切换；切换后恢复该工具上一次的 `scrollTop` | 桌面 `84px` rail；`≤980px` 为 `68px`；`≤640px` 变为 `64px` 底栏。选中项用 `3px`（移动端 `2px`）实色偏移，不使用发光 |
| 文献库（Paper library） | `papers[]`、`loading`、`actionError`、`selectedKey`、`interests[]`、检索草稿 | 属于 Paper Tracker；列表与阅读器在同一个 `section`；`selectedKey` 决定阅读器内容 | 刷新订阅、按关键词搜索、找研究空白、看引用关系、选择论文 | 宽屏 `minmax(280px,360px) / minmax(0,1fr)`，间距 `30px`；`≤980px` 单列；阅读层 `inset: 54px 0 64px` |
| 论文条目（Paper reference） | 题名、作者、年份/ venue / 发布时间、被引、DOI、摘要；列表序号；是否当前项 | 是列表中的 `listitem`；按钮写入 `selectedKey`；当前项与阅读器联动 | 点击或 Enter 打开；hover 改变表面；选中项保留阅读位置 | 编号列 `23px` + 文本列；题名 `13px`，元信息 `11px`（`--text-label`）等宽；底边 `1px`；选中态用 `inset 4px` 实色 accent，不改变字号 |
| 阅读器（Reader） | 当前论文题名、作者、年份、venue、时间、摘要、本地摘要、动作 | `article` 由 `#paper-reader-title` 标记；宽屏与列表并排，窄屏是覆盖整个工作区的 detail layer | 打开原文、用本地模型摘要、返回列表；窄屏按 Escape 关闭 | 宽屏左侧 `1.5px` 分隔线并 sticky；正文 `16px/1.9`，最大 `68ch`；窄屏 fixed，顶部让出 `54px`，底部让出 `64px` |
| 关键词（Interest） | 关键词文本；是否可移除 | 决定订阅抓取范围；保存到后端后成为 `interests[]` 的一项 | Enter 或“添加”写入；点击标签移除；失败时回滚到旧数组 | 标签最小高度 `27px`、`1px` 边线、petal 形状；输入框最小高度 `40px`、`1.5px` 边线 |
| 检索（Query） | 草稿、是否展开、请求状态 | 展开在文献库动作栏下方；结果替换 `papers[]`；空结果进入空态 | Enter 或“搜索”提交；可收起 | 输入 `40px` + petal 形状；按钮 `40px`、`1.5px` 墨色边线、实色硬偏移 |
| 状态（State） | `loading`、`actionError`、空结果 | 由 `papers.length` 和 `actionError` 派生；失败态优先于普通空态标题 | 失败后点“刷新订阅”重试；恢复连接后重读 | 失败提示为 `1.5px` 边线 + `8px` 左实色条；空态为 `1.5px` 虚线框；加载态使用三段静态骨架，不显示占位论文 |

### 2.1 移动配对壳对象

| 对象 | 属性 | 关系 | 动作 | 空间与材质 |
| --- | --- | --- | --- | --- |
| 品牌面（Brand field） | 产品标记、名称、链接/模式元信息 | 位于配对页首屏；不随配对状态变化 | 无 | 整块 `--sys-ink` 实色，正文反白；标题使用 `--type-display`，元信息使用 `--type-mono` |
| 配对卡（Pairing card） | 桌面端 IP、6 位配对码、错误文本、是否忙碌 | 输入值决定配对请求；成功后切换到已连接对象 | 输入、提交、失败后重试 | `--sys-surface` 卡片，`1.5px` 墨色边线，`--shape-2` 圆角，`--elev-1` 硬偏移；输入高 `46px` |
| 状态（Pairing state） | `searching` / `ready` / `offline` | 由发现与已保存配对派生；`role="status"`、`aria-live="polite"` | 发现、配对、断开；用户不可直接切换 | 形状 + 文本双重编码：搜索为圆形脉冲，已连接为实色薄荷底，离线为空心方点 |
| 已连接事实（Connected facts） | IP、端口、凭据保存位置 | 只在 `ready` 时出现；与断开动作相邻 | 断开并重新配对 | 左侧 `8px` 实色状态条；事实行用 `1px` 次级分隔，不额外套卡片 |

## 3. Token 与材质

- `frontend/src/styles/theme.css` 把产品侧的 `--dn-*` 别名指向 DNDL 的 `--sys-*`、`--ref-*`、`--type-*`、`--motion-*`、`--shape-*` 和 `--edge`，组件只消费这些角色值。
- 别名块定义在 `body` 而不是 `:root`。这是迁移中修掉的一个真实根因：DNDL 的 `:root` 先解析了夜间模式的 `--sys-*`，在 `:root` 上声明的 `--dn-*` 会捕获深色值，`body[data-product="lab"]` 的浅色覆盖无法反向影响已继承的别名，页面因此呈黑底白字。改到 `body` 后，实验室浅色 token 正常生效。
- 移动壳不定义 `--dn-*` 别名，直接消费 `--sys-*`、`--type-*`、`--text-*`、`--space-*`、`--edge`、`--elev-*`、`--shape-*` 与 `--motion-*`。品牌面用 `--sys-ink` 作背景、`--sys-bg` 作前景；配对卡用 `--sys-surface`；成功状态用 `--sys-success` 配 `--ref-ink` 文本。`mobile/src/dndl.d.ts` 只声明壳层实际调用的 `window.DNDL.motion.press`。
- 边线：主结构（rail 右边、顶栏底边、页面框、section 顶边、列表顶边、阅读器左边、阅读器头部底边）统一使用 `var(--edge)`，即 `1.5px`；内部次级分隔用 `--sys-line` 的 `1px`。
- 材质：表面使用 `--sys-bg` / `--sys-surface` / `--sys-surface-2` 实色；按钮和选中项使用实色硬偏移（`3px 3px 0`、`5px 5px 0`、移动端 `2px 2px 0`）；没有渐变、玻璃、模糊或内高光。
- 形状：主按钮和输入使用 `--shape-petal`；页面和卡片使用 `--shape-1`；空态使用 `--shape-2` 虚线框。圆角种类不超过同屏需要。
- 运动：交互过渡引用 `--motion-fast`、`--motion-press`、`--motion-enter`；工具切换调用 `dndlPress`（封装 `window.DNDL.motion.press`）。`prefers-reduced-motion: reduce` 下把过渡压到 `1ms`，stage 的平滑滚动改为 `auto`。
- 字体：`Dela`、`Rounded`、`Maru`、`Sans`、`JP`、`Mono` 来自 DNDL 打包文件；正文 `14px/1.65`，阅读正文 `16px/1.9`，元信息 `9–10px` 等宽。没有回退到 Inter/Roboto 一类通用字体栈。

## 4. 截图

全部截图来自本机真实运行：Web 使用 Vite `http://localhost:5173`，移动壳使用 `npm run preview` 的 `http://localhost:5174`，后端 `http://127.0.0.1:8000`，Microsoft Edge headless，`colorScheme: light`。论文数据来自后端返回的 8 条记录，不是静态占位。移动壳的“已连接”截图走完了真实配对：先用本地 token 调用 `POST /api/auth/pair/generate` 取得一次性 6 位码，再在 390×844 页面填入 IP 和配对码，后端返回 token 后页面切换到已连接；错误态使用错误的 6 位码，由后端返回 403。

| 文件 | 视口 | 场景 |
| --- | --- | --- |
| [overview-1440.png](screenshots/dndl/overview-1440.png) | 1440×900 | 页面顶部：工具 rail、Paper Tracker 标题、研究方向、论文库开头和阅读器 |
| [library-reader-1440.png](screenshots/dndl/library-reader-1440.png) | 1440×900 | 论文库与阅读器，8 条列表，第一篇选中 |
| [library-390.png](screenshots/dndl/library-390.png) | 390×844 | 移动端单列论文库与底部工具栏 |
| [reader-390.png](screenshots/dndl/reader-390.png) | 390×844 | 移动端阅读层：返回、题名、作者、摘要 |
| [loading-1440.png](screenshots/dndl/loading-1440.png) | 1440×900 | Playwright 延迟 `/api/literature/feed` 9 秒时的加载态 |
| [empty-1440.png](screenshots/dndl/empty-1440.png) | 1440×900 | 搜索无匹配关键词后的空态 |
| [empty-390.png](screenshots/dndl/empty-390.png) | 390×844 | 移动端空态 |
| [failure-1440.png](screenshots/dndl/failure-1440.png) | 1440×900 | 停掉后端后的读取失败态 |
| [failure-390.png](screenshots/dndl/failure-390.png) | 390×844 | 移动端读取失败态 |
| [mobile-searching-390.png](screenshots/dndl/mobile-searching-390.png) | 390×844 | 移动配对壳：局域网发现中的 `searching` 状态 |
| [mobile-pair-390.png](screenshots/dndl/mobile-pair-390.png) | 390×844 | 移动配对壳：发现结束后的 `offline` 状态，显示 IP 与配对码输入 |
| [mobile-error-390.png](screenshots/dndl/mobile-error-390.png) | 390×844 | 移动配对壳：错误配对码触发的后端 403，页面显示“配对码无效或已过期” |
| [mobile-connected-390.png](screenshots/dndl/mobile-connected-390.png) | 390×844 | 移动配对壳：真实配对成功后的已连接状态、地址与事实表 |

空态文案：

> 还没有论文
>
> 先添加研究关键词，再点「刷新订阅」；也可以直接用「按关键词搜索」。

失败态文案：

> 这一步没有完成
>
> 无法读取本机后端 127.0.0.1:8000 的论文订阅。下面的空列表是读取失败，不是没有论文。（Failed to fetch）

顶栏同时显示“本地后端未连接 · 各面板会显示为空或错误状态”。失败态与空态使用不同标题和不同说明，不把网络错误伪装成“没有论文”。

## 5. 键盘与可读性

实测环境为上述 Edge headless 会话，页面真实加载 8 篇论文。

- Tab 顺序：skip link → 品牌链接 → 六个工具（rail 的 `button`）→ rail 设置 → 顶栏健康状态 → 对话 → 设置 → 正文表单与文献库动作 → 回到开头。工具 rail 不是 `div` 点击区，六项都可用键盘到达；对话和设置都是原生 `button`。
- 在 rail 上按 Enter 可打开“追新论文”，焦点落点与 `aria-current="page"` 同步。
- Tab 到论文条目后按 Enter，阅读器标题变为 `StereoViT: Stereo Vision Transformer for Robust Robot Manipulation`；`aria-current` 只出现在一个条目上。
- 移动端选中论文后，焦点移到“← 返回论文列表”；按 Escape 关闭阅读层并回到列表。
- 焦点样式为 `outline: 2px solid rgb(18, 16, 31)`、`outline-offset: 3px`，在浅色纸面和深色选中条目上均可辨认。
- 计算得到的正文对比度：body `15.61:1`、说明文字 `4.81:1`、论文题名 `15.61:1`、阅读摘要 `15.61:1`、面包屑 `4.81:1`、选中条目 `16.05:1`。全部不低于 `4.5:1`。
- 移动配对壳的 Tab 顺序：skip link → 桌面端 IP → 6 位配对码 → 连接按钮（输入有效时）→ 回到开头。输入框聚焦时边框转为 `--sys-primary` 并出现 `3px` 实色外环；按钮使用 DNDL 的 `2px` 可见焦点轮廓。390px 视口下 `scrollWidth = innerWidth = 390`，没有横向滚动。
- 移动配对壳的计算对比度：body `15.61:1`、说明/元信息/标签/状态 `4.81:1`、输入文字 `15.61:1`。输入框和按钮的最小高度分别为 `46px`、`48px`，满足触控目标。
- 可访问性修复：论文条目原先在 `button` 上同时写 `role="listitem"`，覆盖了按钮的原生角色。现在由外层 `div role="listitem"` 承担列表语义，`button` 保留原生按钮角色和 `aria-current`；实测 `.ink-paperitem` 无 role 属性，父级为 `listitem`。

## 6. 验证命令与结果

以下命令在 Windows、Python 3.14.3、Node.js 24.14.1、npm 11.11.0 下运行。

```
cd F:\\dev\\repos\\research-ink\\frontend
npx tsc --noEmit
# exit 0，无输出

npm run build
# exit 0
# vite v5.4.21 building for production...
# 52 modules transformed.
# dist/assets/index-*.css  55.80 kB | gzip: 13.73 kB
# dist/assets/index-*.js  471.76 kB | gzip: 144.17 kB
# built in 26.74s
```

```
cd F:\dev\repos\research-ink\mobile
npx tsc --noEmit
# exit 0，无输出

npm run build
# exit 0
# vite v5.4.21 building for production...
# 32 modules transformed.
# dist/assets/index-*.css   7.03 kB | gzip:  1.87 kB
# dist/assets/index-*.js  148.13 kB | gzip: 48.21 kB
# built in 16.13s
```

```
cd F:\\dev\\repos\\research-ink
python -m pytest -q
# exit 0
# 100 passed, 1 warning in 8.29s
# warning: chromadb 的 asyncio.iscoroutinefunction DeprecationWarning
```

后端健康检查在重启后返回：

```
GET http://127.0.0.1:8000/api/health
200 {"status":"degraded","checks":{"ollama":"unreachable","sqlite":"ok","chromadb":"error"}}
```

`ollama` 和 `chromadb` 在本机不可用，不影响文献 feed；本次截图只使用文献接口返回的数据，没有触发摘要或向量检索。

## 7. 未验证与限制

- 移动壳只在 Edge 的 390×844 Web 预览中运行并截图；没有启动 Capacitor 的 Android/iOS 原生容器，也没有真机验证安全区、WebView 存储和各厂商 WebView 差异。`env(safe-area-inset-*)` 在桌面浏览器中计算为 `0px`，刘海屏效果未实测。
- 未运行 Tauri 桌面壳与 Qt 前端；Web 截图覆盖 Chromium/Edge 1440×900 与 390×844，移动壳截图覆盖 390×844。
- 未验证 Safari、Firefox、真实触屏设备和屏幕阅读器（NVDA/VoiceOver）。
- 未进行 zh-Hant 和 ja 的母语审校；图注为人工翻译，技术事实与英文版本一致。
- 本机 Ollama 不可达，没有验证“用本地模型摘要”的真实生成结果。
- 其他五个工具面板的内部控件没有逐一按 DNDL 2.0 重排；共享壳层、导航和 Paper Tracker 是本次实际迁移与截图验收的范围。
- 未推送远端，GitHub Actions 未在本次会话运行；本地构建和测试是当前证据。
