# DNDL 3.0 迁移决策记录

本文件记录 research-ink（桌面前端与移动 WebView）迁移到 DNDL 3.0（Precision Paper）时
偏离固定层的决定。固定层三文件与字体逐字节复制自 dreamnight-design main `3c4937b`，未手改。

| 文件 | SHA256 |
| --- | --- |
| `tokens.css` | `4EF3408F9D963FAD079021F6390D08DB88DDE42802431A79C843B1D48679C087` |
| `dndl.css` | `0313E4BCD9BFA0AACF10AB3C6A98B552AA882D76197F404E6A707D3C534DEA70` |
| `js/dndl.js` | `8005C6BC55CF3697045D6C6D3EBCF8331351B33C98412F987BC7B9C6D48C76A6` |

字体为 `noto-serif-sc-sub.woff2`、`noto-sans-sc-sub.woff2`、`oswald.woff2`、`plex-mono.woff2`；`frontend/public/vendor/dndl3` 与 `mobile/public/vendor/dndl3` 两份副本哈希一致。

| 条款 | 决定 | 原因 | 影响 |
| --- | --- | --- | --- |
| 外壳 / rail | 桌面 84px 工具轨改为 \`.d3-rail\` 56px，序号与名称保留 | 3.0 外壳几何；工具入口不减少 | 6 个工具与设置入口全部可点 |
| 外壳 / topbar | 新增 \`.d3-topbar\`，品牌、工具导航、问候、后端状态、对话/设置、主题切换 | 3.0 顶部条承载导航与状态 | 后端检查中/已连接/未连接用文字 + 状态色 |
| 导航 | 保留 button + \`aria-current\`，不新增 URL 状态 | 迁移不得改动 URL 与路由行为 | 工具切换与滚动位置记忆逻辑不变 |
| 页面层 | \`.ink-*\` 类保留为产品前缀，只改属性值为 \`var(--d3-*)\` | 避免重写 6 个工具面板的结构 | 文献库、阅读器、公式等业务 DOM 不动 |
| 设置层 | \`.ink-drawer\` 继续作为对话框容器，阴影只表达层级 | 3.0 允许覆盖层阴影 | Esc 关闭与焦点归还沿用 \`useDetailLayer\` |
| 动效 | 删除 \`ink-pulse\` 无限动画；骨架屏静态呈现 | 3.0 禁止无限循环 | 加载文案仍可见 |
| 移动端 | Capacitor WebView 改单列：\`.m-top\` + \`.m-hero\` + \`.d3-panel\` | 3.0 390px 单列构图 | 配对、已连接、失败三态保留原文案与 IPC |
| 字体 | 四角色 token，标题宋体、序号窄体、技术信息等宽 | 3.0 硬规则 | 无第二套字族 |
| 旧资产 | 删除 \`public/vendor/dndl\` 与 \`public/vendor/assets/fonts\` 旧字体 | 契约要求旧 vendor 引用为 0 | 两个入口只引 \`vendor/dndl3\` |

## 未验证边界（环境受限）

- 沙箱禁止 esbuild 子进程（\`spawn EPERM\`），\`vite build\` / dev server 无法启动，真实渲染截图未能重拍。
- 已通过 \`tsc --noEmit\`（frontend、mobile 均 exit 0）和 100 项 pytest 之外的后端测试待回填；
  截图与打包产物标记为未验证。
