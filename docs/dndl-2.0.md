# DNDL 2.0 迁移：研墨文献工作台

本文记录 research-ink 的 Web 前端在 task-41 中的 DNDL 2.0 迁移范围、对象映射、token 用法和可复核证据。设计依据是 dreamnight-design 仓库 main 分支（commit `72b8eb4a225e8e2cc59f461e0d6829f18d0e1233`，DNDL 2.0.0）。仓库内的 `frontend/public/vendor/dndl/VERSION` 记录了同一来源。

## 1. 范围与约束

- 迁移对象：共享工作台外壳（工具 rail、顶栏、stage）、设置抽屉、对话抽屉、Paper Tracker 的文献库、阅读器、检索、关键词和状态反馈。
- 六个工具仍由 `frontend/src/core/pluginRegistry.ts` 注册，工具对象的 `displayName`、`kicker`、`tagline`、`facts` 保持为唯一内容来源。
- 未改后端 API 契约。文献列表来自 `POST /api/literature/feed`，需要 `Authorization: Bearer <token>`。
- Web 直接加载 `frontend/public/vendor/dndl/dndl.css`、`dndl.js` 和 `frontend/public/vendor/assets/fonts/`，不引入额外的组件运行时。
- 本次没有重排其他五个工具面板内部的表单和表格；DNDL 2.0 合规范围限共享壳层与 Paper Tracker。这个边界在“未验证与限制”中再次说明。

## 2. 对象表

对象、属性、关系与动作以实际 JSX 和 CSS 为准；空间值来自 `frontend/src/styles/theme.css`。

| 对象 | 属性 | 关系 | 动作 | 空间与材质 |
| --- | --- | --- | --- | --- |
| 工具（Tool） | `name`、`displayName`、`kicker`、`tagline`、`facts[]`、序号 | 在 `pluginRegistry` 中注册；在 rail 中按注册顺序排列；选中工具决定 stage 中的 panel；每个工具通过 `data-tool` 给出 `--tool-accent` | 点击、键盘 Enter/Space 切换；切换后恢复该工具上一次的 `scrollTop` | 桌面 `84px` rail；`≤980px` 为 `68px`；`≤640px` 变为 `64px` 底栏。选中项用 `3px`（移动端 `2px`）实色偏移，不使用发光 |
| 文献库（Paper library） | `papers[]`、`loading`、`actionError`、`selectedKey`、`interests[]`、检索草稿 | 属于 Paper Tracker；列表与阅读器在同一个 `section`；`selectedKey` 决定阅读器内容 | 刷新订阅、按关键词搜索、找研究空白、看引用关系、选择论文 | 宽屏 `minmax(280px,360px) / minmax(0,1fr)`，间距 `30px`；`≤980px` 单列；阅读层 `inset: 54px 0 64px` |
| 论文条目（Paper reference） | 题名、作者、年份/ venue / 发布时间、被引、DOI、摘要；列表序号；是否当前项 | 是列表中的 `listitem`；按钮写入 `selectedKey`；当前项与阅读器联动 | 点击或 Enter 打开；hover 改变表面；选中项保留阅读位置 | 编号列 `23px` + 文本列；题名 `13px`，元信息 `9px` 等宽；底边 `1px`；选中态用 `inset 4px` 实色 accent，不改变字号 |
| 阅读器（Reader） | 当前论文题名、作者、年份、venue、时间、摘要、本地摘要、动作 | `article` 由 `#paper-reader-title` 标记；宽屏与列表并排，窄屏是覆盖整个工作区的 detail layer | 打开原文、用本地模型摘要、返回列表；窄屏按 Escape 关闭 | 宽屏左侧 `1.5px` 分隔线并 sticky；正文 `16px/1.9`，最大 `68ch`；窄屏 fixed，顶部让出 `54px`，底部让出 `64px` |
| 关键词（Interest） | 关键词文本；是否可移除 | 决定订阅抓取范围；保存到后端后成为 `interests[]` 的一项 | Enter 或“添加”写入；点击标签移除；失败时回滚到旧数组 | 标签最小高度 `27px`、`1px` 边线、petal 形状；输入框最小高度 `40px`、`1.5px` 边线 |
| 检索（Query） | 草稿、是否展开、请求状态 | 展开在文献库动作栏下方；结果替换 `papers[]`；空结果进入空态 | Enter 或“搜索”提交；可收起 | 输入 `40px` + petal 形状；按钮 `40px`、`1.5px` 墨色边线、实色硬偏移 |
| 状态（State） | `loading`、`actionError`、空结果 | 由 `papers.length` 和 `actionError` 派生；失败态优先于普通空态标题 | 失败后点“刷新订阅”重试；恢复连接后重读 | 失败提示为 `1.5px` 边线 + `8px` 左实色条；空态为 `1.5px` 虚线框；加载态使用三段静态骨架，不显示占位论文 |

## 3. Token 与材质

- `frontend/src/styles/theme.css` 把产品侧的 `--dn-*` 别名指向 DNDL 的 `--sys-*`、`--ref-*`、`--type-*`、`--motion-*`、`--shape-*` 和 `--edge`，组件只消费这些角色值。
- 别名块定义在 `body` 而不是 `:root`。这是迁移中修掉的一个真实根因：DNDL 的 `:root` 先解析了夜间模式的 `--sys-*`，在 `:root` 上声明的 `--dn-*` 会捕获深色值，`body[data-product="lab"]` 的浅色覆盖无法反向影响已继承的别名，页面因此呈黑底白字。改到 `body` 后，实验室浅色 token 正常生效。
- 边线：主结构（rail 右边、顶栏底边、页面框、section 顶边、列表顶边、阅读器左边、阅读器头部底边）统一使用 `var(--edge)`，即 `1.5px`；内部次级分隔用 `--sys-line` 的 `1px`。
- 材质：表面使用 `--sys-bg` / `--sys-surface` / `--sys-surface-2` 实色；按钮和选中项使用实色硬偏移（`3px 3px 0`、`5px 5px 0`、移动端 `2px 2px 0`）；没有渐变、玻璃、模糊或内高光。
- 形状：主按钮和输入使用 `--shape-petal`；页面和卡片使用 `--shape-1`；空态使用 `--shape-2` 虚线框。圆角种类不超过同屏需要。
- 运动：交互过渡引用 `--motion-fast`、`--motion-press`、`--motion-enter`；工具切换调用 `dndlPress`（封装 `window.DNDL.motion.press`）。`prefers-reduced-motion: reduce` 下把过渡压到 `1ms`，stage 的平滑滚动改为 `auto`。
- 字体：`Dela`、`Rounded`、`Maru`、`Sans`、`JP`、`Mono` 来自 DNDL 打包文件；正文 `14px/1.65`，阅读正文 `16px/1.9`，元信息 `9–10px` 等宽。没有回退到 Inter/Roboto 一类通用字体栈。

## 4. 截图

全部截图来自本机真实运行：Vite `http://localhost:5173`，后端 `http://127.0.0.1:8000`，Microsoft Edge headless，`colorScheme: light`。论文数据来自后端返回的 8 条记录，不是静态占位。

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
# 51 modules transformed.
# dist/assets/index-*.css  55.80 kB | gzip: 13.73 kB
# dist/assets/index-*.js  471.76 kB | gzip: 144.17 kB
# built in 27.36s
```

```
cd F:\\dev\\repos\\research-ink
python -m pytest -q
# exit 0
# 100 passed, 1 warning in 5.91s
# warning: chromadb 的 asyncio.iscoroutinefunction DeprecationWarning
```

后端健康检查在重启后返回：

```
GET http://127.0.0.1:8000/api/health
200 {"status":"degraded","checks":{"ollama":"unreachable","sqlite":"ok","chromadb":"error"}}
```

`ollama` 和 `chromadb` 在本机不可用，不影响文献 feed；本次截图只使用文献接口返回的数据，没有触发摘要或向量检索。

## 7. 未验证与限制

- 未运行 Tauri 桌面壳、Qt 前端、移动 WebView；截图只覆盖 Chromium/Edge 桌面与移动模拟视口。
- 未验证 Safari、Firefox、真实触屏设备和屏幕阅读器（NVDA/VoiceOver）。
- 未进行 zh-Hant 和 ja 的母语审校；图注为人工翻译，技术事实与英文版本一致。
- 本机 Ollama 不可达，没有验证“用本地模型摘要”的真实生成结果。
- 其他五个工具面板的内部控件没有逐一按 DNDL 2.0 重排；共享壳层、导航和 Paper Tracker 是本次实际迁移与截图验收的范围。
- 未推送远端，GitHub Actions 未在本次会话运行；本地构建和测试是当前证据。
