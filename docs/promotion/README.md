# ai-printer-skill · 推广材料（docs/promotion）

> 本目录只放**待提交/待发布**的文案，不实际提交 PR、不实际发帖。
> 所有内容以「事实卡」为唯一口径；任何平台文案与事实卡冲突，改文案，不改事实。
>
> **写稿时点（2026-12-01）**：同期还有 README / CHANGELOG / test / package.json 的整理任务在并行改动，
> 所以「仓库现状」可能比本文档更新。文案里的事实一律以**事实卡**为准；涉及仓库文件现状的
> （npm 打包清单、测试套件、版本号），**发布前按对应文件里的「复核」小节再对一次**。

## 0. 事实卡（所有文案必须与这里一致）

| 项 | 值 |
|---|---|
| 项目名 | printer-skill（仓库名 `ai-printer-skill`） |
| 仓库 | https://github.com/xc2228-create/ai-printer-skill |
| 许可 | MIT |
| 当前版本 | v1.4.0（`printer status` 实测输出 `print-cli 1.4.0`） |
| 平台 | **Windows 10/11 only**（依赖 Windows 打印子系统 / .NET PrintDocument） |
| 运行时 | **Node.js ≥ 18**（CLI + MCP 服务）；PowerShell 5.1+（系统自带） |
| 运行时依赖 | **0 个 npm 依赖** |
| 可选依赖 | Python 3 + pymupdf（打网页 / 打 PDF）；Microsoft Office（Word/Excel「保版面」路径） |
| 形态 | ① CLI 命令 `printer` ② MCP stdio 服务 `mcp/printer-mcp.mjs`（5 个工具）③ 技能说明 `SKILL.md` |
| MCP 工具 | `list_printers` / `print_file` / `print_text` / `print_url` / `printer_status` |
| MCP 协议 | stdio + 换行分隔 JSON-RPC 2.0，protocolVersion `2024-11-05`（本机实测 initialize + tools/list 返回 5 个工具） |
| 支持输入 | `.txt` `.md` `.png` `.jpg` `.jpeg` `.pdf` `.docx` `.xlsx`；纯文本；http(s) URL |
| 不支持 | PPTX 直印；OCR；Linux / macOS；后台队列 / 定时 / 无人值守打印 |
| 安全默认 | 白名单默认只有 `Microsoft Print to PDF`；**从不隐式使用系统默认打印机**；拒绝 `.exe/.bat/.cmd/.ps1/.msi/.vbs/.scr` 与 Fax；>5 份需 `--force`（硬上限 50）；文档 >50 页默认拒绝；同内容 60 秒去重 |
| 退出码 | 0 成功 / 2 参数或目标未达成 / 3 打印机 / 4 渲染 / 5 提交打印 / 6 安全拒绝 / 7 重复打印 |
| 安装 | 双击 `install.cmd`，或 `install.ps1 -AddToPath`；AI 自助装 `ai-install.ps1`；宿主接入 `-WithDsh` / `-WithWorkBuddy` |
| 项目阶段 | 早期项目，**没有任何用户量/商业承诺**；说法统一为「早期项目，欢迎反馈」 |

### 口径纪律（写每一句前对照）

1. **Windows-only 必须写出来。** 不写就是夸大。
2. **零依赖**只指「运行时 npm 依赖 0 个」，不能写成「无依赖」——Node 18+、Windows、PowerShell 是硬依赖。
3. 打网页 / 打 PDF **需要额外装 Python 3 + pymupdf**，不能省。
4. 性能数字统一注明「作者本机实测」，不写成普遍保证（文本单页冷启动约 2.4 秒）。
5. 不承诺「跨平台」「支持 PPTX」「OCR」「云端托管」。
6. 不写「最强/第一/秒杀/彻底解决」这类词。
7. 不出现真实打印机型号、内网路径、账号、令牌（本机 `printer printers` 会列出真机名，写示例时一律用「你的打印机名」）。

## 1. 文件清单

| 文件 | 平台 | 语言 | 性质 |
|---|---|---|---|
| `awesome-mcp-servers-PR.md` | punkpeye/awesome-mcp-servers、wong2/awesome-mcp-servers | 英文 | 列表条目 + PR 标题/正文 |
| `modelcontextprotocol-servers-PR.md` | modelcontextprotocol/servers + 官方 MCP Registry | 英文 | 条目 + PR 说明；含「Registry 才是当前主路径」的判断 |
| `smithery-mcp-so-glama-submit.md` | mcp.so / Smithery / Glama | 英文 | 三个平台表单逐项填好（含 Windows-only 的可行性判断） |
| `v2ex.md` | V2EX | 中文 | 标题 3 选 1 + 正文 + 首评 + 节点 |
| `juejin.md` | 掘金 | 中文 | 标题 3 选 1 + 正文 + 首评 + 分类/标签 |
| `reddit-mcp.md` | r/mcp（可 crosspost） | 英文 | 标题 3 选 1 + 正文 + 首评 + flair |
| `hn-show-hn.md` | Hacker News（Show HN） | 英文 | 标题 3 选 1 + 首评 + 提交方式 |
| `npm-publish.md` | npm | 英文（面向操作） | 发布前要改什么、包名建议、命令、白名单文件 |

## 2. 建议提交顺序（有依赖）

```text
1) npm-publish.md          ← 先有 npm 包，官方 Registry 才收
2) modelcontextprotocol-servers-PR.md（路线 A：官方 MCP Registry）
3) awesome-mcp-servers-PR.md（两个列表，可同日提两个 PR）
4) smithery-mcp-so-glama-submit.md（mcp.so 可提；Smithery/Glama 先看可行性判断）
5) 社区帖：v2ex.md / juejin.md / reddit-mcp.md / hn-show-hn.md
   —— 中文站先发（拿到第一批真实反馈），英文站放后面，正文里补一句「已收到 N 条反馈」需真实
```

依赖关系：npm 包 → 官方 Registry → 目录站；目录站收录后再发社区帖，链接能对上「已收录」。

## 3. 每份文案的验收口径（提交前自查）

- [ ] 复制粘贴后**不需要改任何事实**（只允许改个人口吻/时间）
- [ ] 有「提交/发布步骤」小节，步骤可照做
- [ ] Windows-only、Node ≥18、零运行时依赖三个事实都出现（或明确省略但不误导）
- [ ] 没有真实打印机型号、没有令牌、没有内网绝对路径
- [ ] 没有「保证/最强/第一/彻底解决」
- [ ] 同一版本号（v1.4.0）、同一链接（xc2228-create/ai-printer-skill）

## 4. 已知口径差异（发布前最好让仓库侧对齐，文案里不展开）

| 现象 | 影响 | 建议 |
|---|---|---|
| MCP 服务 `serverInfo.version` 仍是 `1.3.1`，CLI 已 `1.4.0` | 客户端里看到的版本号会更旧 | 发布前把 `mcp/printer-mcp.mjs` 里的版本号对齐到 1.4.0（不属本文案任务，归仓库整理） |
| 写稿时仓库没有 `test/` 与 `package.json`；写稿过程中「仓库整理」任务已补上 `test/run-tests.mjs`、`test/mcp-smoke.mjs`、`package.json`（均未提交） | 若对外说「有测试套件/已发 npm」而实际没提交，会被打脸 | 社区文案统一说「docs/test-checklist.md 有 50 条人工测试清单」（已存在）；「回归测试 / npm 包」只用条件句，**提交并发布后再改成事实句** |
| 根目录 `package.json` 是写稿期间新增、尚未 git 提交 | npm 发布材料（npm-publish.md）里写的「现状」会随它变化 | 发布前重读 npm-publish.md 的 A.1 核对表，按当前文件实际内容逐项确认 |
| README 性能表是作者单机实测 | 容易被当成通用指标 | 引用时写明「作者本机实测」 |
