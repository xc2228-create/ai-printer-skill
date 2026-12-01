# Hacker News · Show HN 文案（English）

> Show HN 的隐含要求：**有东西可以真跑**、作者亲自回帖、标题不吹。
> 受众会立刻问「为什么 Windows-only」「和 CUPS 什么关系」「为什么需要 MCP」——
> 提前把答案放进正文/首评，效果比被追问好。

## 一、标题（3 选 1，直接复制；都以 Show HN: 开头）

1. `Show HN: printer-skill - Windows printing CLI and MCP server for AI agents`
2. `Show HN: A stdio MCP server that prints files on Windows printers`
3. `Show HN: Silent printing for AI agents on Windows (CLI + MCP server)`

> 保持 ≤80 字符、不用感叹号、不写「fastest」。HN 标题里不要放 emoji。

## 二、提交方式（两个选项）

### 选项 A（推荐）：链接帖 = GitHub 仓库 + 立刻发首评

- **URL 字段**：`https://github.com/xc2228-create/ai-printer-skill`
- **Title 字段**：上面选 1 条
- **Text 字段**：留空
- 提交后 **立刻**在楼下发「三」的首评（补上下文，不是拉票）

### 选项 B：文本帖（当你想先讲背景）

- **URL 字段**：留空
- **Text 字段**：粘贴「四」的正文

> 二选一，不要又贴 URL 又写长篇正文。Show HN 更偏好「能直接点进去看」的链接帖。

## 三、首评（选项 A 用，直接粘贴）

```text
Author here. Some context on what this is and why it looks the way it does.

What: a Windows-only MCP server (stdio) plus a matching CLI command for printing -
files (.txt/.md/.png/.jpg/.pdf/.docx/.xlsx), raw text, and URLs - from an AI agent without
opening a print dialog. Five tools: list_printers, print_file, print_text, print_url,
printer_status. MIT, no telemetry, no API keys, zero npm runtime dependencies.

Why: "print this" is one of the few agent requests with a physical, irreversible side effect,
and there was no standard tool for it. The agent either drives a GUI dialog (and stalls) or
guesses, and you get wrong page counts or duplicate jobs. This turns printing into a command
with a result line and standard exit codes, so the agent can tell success from failure.

How: the MCP server spawns the CLI; the CLI formats the input (text layout, image scaling,
pymupdf for PDFs, Edge headless for URLs) and submits through the Windows print subsystem
(.NET PrintDocument via PowerShell). The design constraint was zero runtime npm dependencies.

Safety choices, because paper is irreversible: printers must be on an allow-list (default is
only the PDF printer), the system default printer is never used implicitly, executables and
fax printers are refused, >5 copies needs an explicit flag, >50 pages is refused, and
identical content within 60 seconds is rejected. Exit codes: 0/2/3/4/5/6/7.

Honest limits: Windows 10/11 only (it is the Windows print subsystem; no macOS/Linux, no
container); Node.js >= 18; Python 3 + pymupdf optional for URL/PDF; Microsoft Office optional
for layout-preserving DOCX/XLSX. No PPTX, no OCR, no background/scheduled printing. Early
project - I am mostly interested in whether the safety model and exit codes match how people
actually let agents act on the physical world.

Happy to answer anything about MCP stdio, PrintDocument, or why it is not called "print".
```

## 四、文本帖正文（选项 B 用，直接粘贴）

```text
I built a Windows-only MCP server + CLI for printing, because letting an agent print turned
out to be a surprisingly awkward problem.

The request "print this for me" has a physical, irreversible side effect, and there is no
standard tool for it. The agent either drives a print dialog (and stalls) or guesses, and you
get the wrong page count, the wrong printer, or five duplicate copies because the tool call
timed out and got retried.

What I did: one command, one result line, standard exit codes. Plus a stdio MCP server with
five tools (list_printers, print_file, print_text, print_url, printer_status) so MCP clients
can call it directly. Inputs: .txt/.md/.png/.jpg/.jpeg/.pdf/.docx/.xlsx, raw text, http(s)
URLs. MIT, zero npm runtime dependencies, no telemetry, no API keys.

The part I spent the most time on is the failure policy, not the printing:

- printers must be on an allow-list, default allow-list is only the PDF printer
- the system default printer is never selected implicitly
- executables and fax printers are refused; >5 copies needs a flag; >50 pages refused
- identical jobs within 60 seconds are rejected (agents retry)
- exit codes are stable: 0 success, 2 argument/goal not met, 3 printer, 4 render, 5 submit,
  6 safety refusal, 7 duplicate

Limits, stated plainly: Windows 10/11 only (Windows print subsystem; not macOS, not Linux,
not a container), Node.js >= 18, optional Python 3 + pymupdf for URL/PDF input, optional
Office for layout-preserving DOCX/XLSX. No PPTX, no OCR, no unattended/background printing.

Repo: https://github.com/xc2228-create/ai-printer-skill

What I would like to hear: is an allow-list + exit-code model the right interface for agents
that act on the physical world, or do people prefer explicit user confirmation per job? And
if you have wired printing into an agent before, what failed for you?

I'm the author, happy to answer anything.
```

## 五、发布 / 提交步骤

```text
1. 用已注册一段时间的 HN 账号（新号发 Show HN 容易被限流）
2. 打开 https://news.ycombinator.com/submit
3. 按「二」选 A 或 B：
   A → Title 填标题、URL 填 GitHub 仓库
   B → Title 填标题、Text 粘「四」
4. 提交后立刻在帖子下用「三」发首评（选项 B 的帖子可省略首评）
5. 发布时间建议：美东工作日 08:00–10:00（北京时间 20:00–22:00 左右），避免周末
6. 前 2 小时盯评论、逐条回复；被质疑时给事实，不辩护
7. 不要在任何地方请人 upvote（HN 会惩罚），不要在标题/正文里写「please upvote」
8. 24 小时内不要重复提交同一链接；也不要换个标题重发
```

## 六、HN 上最可能被问到的 5 个问题（提前备答案）

| 问题 | 回答要点 |
|---|---|
| Why Windows only? | 打印走 .NET PrintDocument；跨平台要换 CUPS 后端，是另一个项目，不做伪装 |
| Why not just use CUPS / lpr? | Windows 上 CUPS 不是原生路径；而且需要驱动级控制（纸张/边距/缩放） |
| Why MCP and not a library? | 目标用户是 agent 宿主；MCP 是现成的 stdio 协议，不需要每个宿主各写一层 |
| Why does it need Python/Office? | 只有 URL/PDF/保版面才需要；缺依赖时明确降级并给退出码 4，不静默失败 |
| Is this just an LLM wrapper? | 没有任何模型调用；它是一条打印命令 + 一个协议适配层 |

## 七、发布前自检

- [ ] 标题以 `Show HN:` 开头、无 emoji、无夸张词
- [ ] 正文/首评里写清了 Windows-only、Node ≥18、可选依赖
- [ ] 没有任何「upvote / share」请求
- [ ] 仓库 README 能独立看懂（HN 读者会直接点进去）
- [ ] 准备好 2 小时内回复评论
