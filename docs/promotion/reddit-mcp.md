# Reddit r/mcp 发帖文案（English）

> Subreddit: **r/mcp**（主）；可考虑 crosspost 到 r/ClaudeAI（先读该版规则，很多版限制自我推广）。
> Reddit 对自我推广敏感：**必须声明作者身份**、写清限制、不要标题党、不要多版同天连发。

## 一、Flair / 标签

| 项 | 填什么 |
|---|---|
| Flair | 选最接近的：`Server` / `Showcase` / `Promotion`（以该版当前 flair 列表为准，没有合适的就问 mod） |
| Tags/keywords（评论区自然带） | MCP server, Windows, printing, stdio, local, CLI |

## 二、标题（3 选 1，直接复制）

1. `printer-skill: a Windows-only MCP server that prints files, text and URLs from an agent (5 tools, zero runtime deps)`
2. `I built an MCP server for actually printing paper on Windows 10/11 – looking for feedback`
3. `MCP server for printing: list printers, print a file, print text, print a URL (Windows only)`

> 不要全大写、不要 emoji 堆叠、不要 "game changer"。r/mcp 里读者更关心「工具解决了什么」。

## 三、正文（直接粘贴）

````markdown
Hi r/mcp,

I'm the author. I built **printer-skill** because "print this for me" is one of those agent
requests that has no standard tool: the agent either opens a print dialog and gets stuck, or
it guesses and you end up with a paper jam of duplicates.

It's an MCP **stdio** server (plus a matching CLI) for Windows. Tools exposed:

- `list_printers` – list printers and show which ones are allow-listed
- `print_file` – print .txt/.md/.png/.jpg/.jpeg/.pdf/.docx/.xlsx
- `print_text` – print a string without creating a file first
- `print_url` – print a web page
- `printer_status` – version, config path, whitelist, log/output dirs

Repo: https://github.com/xc2228-create/ai-printer-skill (MIT)

**How it works:** the server spawns the CLI, which formats the input and submits the job
through the Windows print subsystem (.NET PrintDocument via PowerShell). No cloud, no
telemetry, no API keys, zero npm runtime dependencies.

**Safety defaults, because printing is physical and irreversible:**

- printers must be on an allow-list; the default allow-list contains only the PDF printer
- the system default printer is *never* selected implicitly – the agent must name the printer
- .exe/.bat/.cmd/.ps1/.msi/.vbs/.scr and fax printers are refused
- more than 5 copies needs an explicit force flag; documents over 50 pages are refused
- identical jobs within 60 s are rejected (agents retry a lot)

Every call returns a single result line plus a standard exit code (0/2/3/4/5/6/7), so the
agent can distinguish "printed" from "printed but wrong page count" from "printer offline".

**Requirements and honest limits:**

- Windows 10/11 only — it relies on the Windows print subsystem. No macOS/Linux, and the
  README says so instead of pretending otherwise.
- Node.js >= 18. Optional Python 3 + pymupdf if you want URL or PDF input; optional Microsoft
  Office for layout-preserving DOCX/XLSX printing.
- No PPTX direct printing, no OCR, no background queue / scheduled / unattended printing.
- Early project. I'm looking for people who actually print from an agent, not for stars.

Claude Desktop / Cursor style config:

```json
{
  "mcpServers": {
    "printer": {
      "command": "node",
      "args": ["C:\\Users\\you\\.ai-skills\\printer\\mcp\\printer-mcp.mjs"]
    }
  }
}
```

Feedback I'd find most useful: your printer model + Windows version and whether output
placement/margins look right; what parameters you'd expect (duplex, tray selection, page
range are all missing today); and whether the allow-list/exit-code model matches how you'd
actually let an agent print.

Thanks for reading.
````

## 四、首评（发布后立刻自己回一条）

```markdown
Author here, a few implementation notes in case others are wiring printing into agents:

1. The MCP tool never uses the system default printer. An agent that "just prints" will hit
   that on purpose – printing is one of the few agent actions that costs money and paper, so
   I made the safe path the default.
2. Duplicate protection is content-hash based (sha256 of the rendered content + printer +
   copies + paper + orientation, 60 s window). Retry loops were producing double prints in my
   own testing, so this is not theoretical.
3. If you're on Windows and writing similar tools: don't name the command "print". Windows
   ships C:\Windows\System32\print.exe and System32 wins the PATH merge; your arguments get
   treated as filenames and it can hit the default printer. That's why this is "printer".
4. Happy to answer questions about the MCP side (stdio, newline-delimited JSON-RPC 2.0,
   protocolVersion 2024-11-05) or the Windows side (.NET PrintDocument, Edge headless for URLs,
   pymupdf for PDFs).
```

## 五、发布 / 提交步骤

```text
1. 先读 r/mcp 的 rules 与 sidebar（自我推广频率、flair 要求、是否允许 GitHub 链接）
2. 确认账号有基本活跃度（新号发推广帖容易被自动折叠）
3. Create Post → 选图片/文本中的「文本」→ 标题用「二」选 1 条
4. 正文粘贴「三」；把配置示例里的 C:\Users\you 路径改成通用占位（原文已是占位）
5. 选 flair（Server / Showcase），确认规则允许再发
6. 发布后立刻用「四」回一条首评（技术补充，不是求 upvote）
7. 24 小时内回复所有评论；被质疑「又一个 AI 包装」时，讲清楚它是 Windows 打印工具，
   只是顺便提供 MCP 接口
8. 不要在 r/mcp 之外同一天重复发同样内容；crosspost 前先看目标版规则
```

## 六、风险与回应口径

| 风险 | 处理 |
|---|---|
| 被当自我推广 | 正文已声明作者身份；不贴 star 数、不写「求 upvote」；认真回答问题 |
| 被问「为什么不做跨平台」 | 底层就是 Windows 打印子系统；跨平台要换 CUPS/其他后端，是另一个项目 |
| 被问「为什么还要 Python」 | 只有 URL/PDF 输入需要；txt/md/图片/Word/Excel 不需要 |
| 被问「和 XX 打印 MCP 有什么区别」 | 如实说没做过系统对比，只讲本项目的设计取舍（白名单、退出码、去重） |
| 被要求加功能 | 引导到 GitHub issue；不承诺时间表 |
