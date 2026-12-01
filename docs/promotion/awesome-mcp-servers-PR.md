# awesome-mcp-servers · 列表条目 + PR 文案

> 目标仓库两个，**各提一个独立 PR**，不要合并成一个 PR。
> 列表格式会变，提交前先打开目标仓库 README 对照一次当前格式，再粘贴。

---

## 一、punkpeye/awesome-mcp-servers

仓库：https://github.com/punkpeye/awesome-mcp-servers

### 1.1 条目文本（直接粘贴到 README 对应分类下）

分类建议：**🖥️ Command Line**（若维护者另有归类，按维护者说的放）。
理由：本项目对外暴露的是一个 CLI 命令 `printer` + 一个本地 stdio MCP 服务。

```markdown
- [printer-skill](https://github.com/xc2228-create/ai-printer-skill) 📇 🏠 🪟 - Windows-only printing MCP server + CLI: print files, raw text, URLs, images, PDF, DOCX and XLSX through the Windows print subsystem with no dialogs. Printer allow-list (default: PDF printer only), executable/fax refusal, 60 s duplicate guard, exit codes for automation; zero npm runtime dependencies, Node.js >= 18.
```

徽章说明（提交前确认当前图例与本仓库一致）：

| 徽章 | 含义 | 为什么选它 |
|---|---|---|
| 📇 | TypeScript / JavaScript | 实现是 Node.js（CLI + MCP 服务） |
| 🏠 | Local | 本地 stdio 服务，不依赖云 |
| 🪟 | Windows | 只支持 Windows 10/11 |

> 不要加 ☁️：它不是云服务。
> 不要加 🍎/🐧：它就是 Windows-only，加了会被抓。

### 1.2 PR 标题（3 选 1）

1. `Add printer-skill (Windows printing CLI + MCP server)`
2. `Add printer-skill to Command Line: Windows-only printing MCP server`
3. `Add printer-skill - print files, text and URLs from Windows printers`

### 1.3 PR 正文（直接粘贴）

```markdown
## What this adds

`printer-skill` — a Windows-only MCP server (stdio) and matching CLI command for
AI agents that need to actually print something.

- Repo: https://github.com/xc2228-create/ai-printer-skill
- License: MIT
- Language: Node.js (JavaScript), zero npm runtime dependencies
- Requires: Windows 10/11, Node.js >= 18
- MCP tools: `list_printers`, `print_file`, `print_text`, `print_url`, `printer_status`
- Inputs: .txt, .md, .png, .jpg, .jpeg, .pdf, .docx, .xlsx, raw text, http(s) URLs

Why it exists: an AI agent asked to "print this" has no standard tool for it. This
server does one job — submit a print job — and returns a result line plus standard
exit codes so the agent can tell success from failure. It never uses the system
default printer implicitly, keeps a printer allow-list (defaulting to only the PDF
printer), refuses executables and fax printers, and deduplicates identical jobs
within 60 s.

I self-tested the stdio handshake locally on Windows 11 (`initialize` +
`tools/list` returns the 5 tools above). It is Windows-only by design, so it will
not run on macOS or Linux — that is documented in the README rather than worked
around.

## Checklist

- [x] Entry follows the list format (language, runtime and OS badges)
- [x] Entry added in alphabetical order within the chosen category
- [x] Repo is public and has a README describing features and limits
- [x] Project is an MCP server (stdio, JSON-RPC 2.0)
- [x] License included (MIT)
- [x] No cloud dependency, no telemetry, no API keys required
```

### 1.4 提交步骤

```text
1. 打开 https://github.com/punkpeye/awesome-mcp-servers ，确认 CONTRIBUTING / README
   当前的条目格式与徽章图例（列表格式变化较频繁，以页面为准）。
2. Fork 仓库 → 在默认分支上新建分支：add-printer-skill
3. 编辑 README.md，在「🖥️ Command Line」分类内按字母序插入上面那行条目
   （p 字母位置：跳过已存在的 p... 条目，插到合适位置；不要插在分类末尾）
4. 提交信息：Add printer-skill (Windows printing CLI + MCP server)
5. 发起 PR 到 main 分支，标题用 1.2 里的选一个，正文粘贴 1.3
6. PR 模板要求勾的项全勾（只勾真实做过的）
7. 发出后：24–72 小时内如无回应，可在 PR 里礼貌追加一句「happy to adjust format
   or category」；不要重复开 PR、不要 @ 维护者催。
```

### 1.5 常见打回原因（提前避坑）

- 分类放错（打印不是 Cloud、不是 Browser）→ 放 Command Line，或按维护者要求
- 徽章加多了（加了 🍎/🐧/☁️）→ 只留 📇 🏠 🪟
- 描述写成营销句（"the best/fastest"）→ 改成功能陈述
- 没写平台限制 → 一定写 Windows-only

---

## 二、wong2/awesome-mcp-servers

仓库：https://github.com/wong2/awesome-mcp-servers

### 2.1 条目文本

分类建议：**Other Tools and Integrations**（该列表里没有 Printing 分类；
若维护者指定 Productivity / File Systems，按其指定）。

```markdown
- [printer-skill](https://github.com/xc2228-create/ai-printer-skill) - Windows-only MCP server and CLI to print files, raw text, URLs, images, PDF, DOCX and XLSX via the Windows print subsystem; printer allow-list, executable refusal and a 60 s duplicate guard, with zero npm runtime dependencies (Node.js >= 18).
```

### 2.2 PR 标题（3 选 1）

1. `Add printer-skill to Other Tools and Integrations`
2. `Add printer-skill (Windows printing MCP server)`
3. `Add printer-skill - print from Windows printers via MCP`

### 2.3 PR 正文（直接粘贴）

```markdown
Adds `printer-skill` to **Other Tools and Integrations**.

- Repo: https://github.com/xc2228-create/ai-printer-skill
- What it does: exposes printing to MCP clients on Windows — list printers, print a
  file, print raw text, print a URL. Five stdio tools; result line + exit codes.
- Requirements: Windows 10/11, Node.js >= 18. Optional Python 3 + pymupdf for URL
  and PDF input; optional Microsoft Office for layout-preserving DOCX/XLSX printing.
- Safety defaults: printer allow-list (PDF printer only by default), system default
  printer is never used implicitly, executables and fax printers refused, 50-page
  and 5-copy guards, 60 s duplicate guard.
- License: MIT. No telemetry, no API keys, no network calls.

Windows-only is a deliberate constraint: the implementation submits jobs through
the Windows print subsystem, and the README says so instead of pretending to be
cross-platform.

I checked that the list has no dedicated printing category and placed the entry
under Other Tools and Integrations; happy to move it if you prefer another section.
```

### 2.4 提交步骤

```text
1. 打开 https://github.com/wong2/awesome-mcp-servers ，确认当前分类名与条目格式。
2. Fork → 新建分支 add-printer-skill
3. 在 Other Tools and Integrations 分类下按字母序插入条目（p 位置）
4. 提交信息：Add printer-skill (Windows printing MCP server)
5. 发起 PR，标题/正文用上面两份，正文里已包含「分类可调整」的说明
6. 同步跟踪：这个列表维护频率比 punkpeye 低，2 周无回应可礼貌 ping 一次
```

---

## 三、两个 PR 的共同注意事项

| 注意点 | 说明 |
|---|---|
| 不要一个 PR 改两个仓库 | 每个仓库独立 fork/branch/PR |
| 不要顺手改 README 其他内容 | 只加一行，diff 越干净越快合 |
| 不要写「已收录到 X」还去提 Y | 每个 PR 只描述本仓库的事实 |
| 不要伪造 star/下载量 | 一律不写数字指标 |
| 如果被拒 | 记录原因，按原因改描述/分类后再提；不要换马甲重复提 |
