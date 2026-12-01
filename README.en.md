# printer-skill · Let your AI print in one command

<p><img alt="platform" src="https://img.shields.io/badge/platform-Windows%2010%2F11-0078D4"> <img alt="node" src="https://img.shields.io/badge/node-%E2%89%A518-339933"> <img alt="deps" src="https://img.shields.io/badge/runtime%20deps-0-brightgreen"> <img alt="license" src="https://img.shields.io/badge/license-MIT-blue"> <img alt="version" src="https://img.shields.io/badge/version-1.4.0-2ea043"> <img alt="npm" src="https://img.shields.io/npm/v/ai-printer-skill?style=flat&label=npm"> <img alt="stars" src="https://img.shields.io/github/stars/xc2228-create/ai-printer-skill?style=flat"> <img alt="downloads" src="https://img.shields.io/github/downloads/xc2228-create/ai-printer-skill/total"> <img alt="mcp" src="https://img.shields.io/badge/MCP-stdio-8A2BE2"></p>

**A printing interface for AI agents on Windows.** Say "print this", the agent runs one command, paper comes out —
no print dialog, no parameter guessing, no implicit system default printer. Files, raw text, URLs, images, PDF, DOCX, XLSX.

```cmd
printer "C:\Users\me\Desktop\quote.docx" --printer "Your Printer Name"
:: OK 2p 2.4s -> Your Printer Name          <- one result line + exit code 0, agent decides success/failure
```

**Install** (Windows 10/11 + Node >= 18, no admin rights): one command, or grab the [latest release](https://github.com/xc2228-create/ai-printer-skill/releases/latest) zip and run `install.cmd`.

```powershell
$z = "$env:TEMP\p.zip"; irm https://github.com/xc2228-create/ai-printer-skill/archive/refs/heads/main.zip -OutFile $z
Expand-Archive $z "$env:TEMP\p" -Force; & "$env:TEMP\p\ai-printer-skill-main\ai-install.ps1" -Source "$env:TEMP\p\ai-printer-skill-main"
```

![Terminal demo: one command, paper out](docs/demo.svg)

---

## Contents

- [What it is](#what-it-is)
- [Quickstart](#quickstart) · [docs/quickstart.md](docs/quickstart.md)
- [Why](#why)
- [Features](#features)
- [Usage](#usage)
- [Integrations: CLI / MCP / skill](#integrations-cli--mcp--skill) · [MCP setup for 4 hosts](docs/mcp-setup.md)
- [MCP ecosystem](#mcp-ecosystem)
- [Security](#security)
- [Install](#install)
- [Requirements](#requirements)
- [Performance](#performance)
- [FAQ](docs/faq.md)
- [Project layout](#project-layout)
- [Development](#development)
- [Keywords](#keywords)
- [中文 README](README.md)
- [License](#license)

---

## What it is

**A print API that AI can call.** Not a printer driver, not a GUI app. It has three shapes:

| Part | Role |
|---|---|
| `printer` CLI | The agent executes it (or you do) |
| `mcp/printer-mcp.mjs` | Zero-dependency stdio **MCP server** exposing 5 tools |
| `SKILL.md` | Skill description so DSH / WorkBuddy / Claude Skills know when to call it |

Before: the AI opens a file, hunts for File > Print, waits for a dialog, picks a printer, and you still have to check whether paper came out.
After: one command returns `OK 2p 2.4s -> <printer>`. Exit code tells the agent if it worked.

---

## Quickstart

```powershell
# 1) install (no admin needed)
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1 -AddToPath

# 2) open a NEW cmd window (PATH is re-read)

# 3) see printers
printer printers

# 4) print without wasting paper (outputs a PDF)
printer "README.md" --printer "Microsoft Print to PDF"
```

Real paper:

```cmd
printer "C:\Users\me\Desktop\quote.txt" --printer "Your Printer Name"
```

> Step-by-step (allow-list, 3 checks, first sheet) in [docs/quickstart.md](docs/quickstart.md).

---

## Why

| Pain | What happens today | What this does |
|---|---|---|
| Uncontrollable | AI opens a print dialog and stalls | Command submits and returns; no interaction |
| Unverifiable | AI cannot tell if it printed | One result line + standard exit codes |
| Unsafe | Wrong printer, 200 pages, printed 5 times | Allow-list + page/copy caps + 60s duplicate guard |
| Slow | Office launch, rendering, retries | 2.4s cold start, no dependencies, no GUI |

---

## Features

| Input | Command | Extra dependency | Notes |
|---|---|---|---|
| Text `.txt` | `printer a.txt --printer "..."` | none | 10.5pt, 1.5 line height, auto pagination |
| Markdown `.md` | `printer a.md --printer "..."` | none | Heading levels 16/14/12.5pt, list bullets |
| Raw text | `printer text "..."` | none | No temp file needed |
| URL | `printer url https://...` | Python + pymupdf | Headless Edge render, then image per page |
| Image | `printer a.jpg` | none | Scale to fit, centered, never upscales |
| PDF | `printer a.pdf` | Python + pymupdf | 200dpi per page, order preserved |
| Word | `printer a.docx` | Office (optional) | Keeps layout with Office, falls back to text |
| Excel | `printer a.xlsx` | Office (optional) | First sheet only; landscape and scaling options |

Extras:

- **Fit to N pages**: `--fit-pages 1` shrinks font/line-height to fit a page budget
- **Batch**: multiple inputs in one call; one failure does not stop the rest
- **Quiet**: `-q` returns a single line, ideal for agents
- **JSON**: `--json` for automation, stable field names
- **Duplicate guard**: same content within 60s is rejected
- **PDF output**: printing to `Microsoft Print to PDF` drops a PDF file you can inspect

---

## Usage

```cmd
printer "D:\docs\report.md" --printer "Your Printer Name"
printer text "Meeting at 9am tomorrow" --printer "Microsoft Print to PDF"
printer url https://example.com --printer "Microsoft Print to PDF"
printer "C:\Users\me\Pictures\shot.png" --printer "Your Printer Name"
printer invoice.pdf --printer "..."                  :: 200dpi pages, order kept
printer quote.docx --printer "..."                    :: keep layout (~9s)
printer quote.docx --printer "..." --fast             :: plain-text reflow (~3s)
printer table.xlsx --printer "..." --landscape        :: no clipped columns
printer table.xlsx --printer "..." --xlsx-scale 130   :: enlarge 30%, may split
printer long.md --printer "..." --fit-pages 1         :: "put it on one sheet"
printer a.txt b.docx text:note "C:\img.png" --printer "..."   :: batch
printer a.txt --printer "..." -q                      :: OK 1p 2.1s -> printer
printer a.txt --printer "..." --json                  :: machine-readable envelope
```

Common flags:

| Flag | Meaning | Default |
|---|---|---|
| `--printer <name>` | Target printer (required unless config default) | config `default` |
| `--copies <n>` | Copies (>5 needs `--force`, hard cap 50) | 1 |
| `--paper A4\|A5\|Letter` | Paper size | A4 |
| `--landscape` | Landscape | portrait |
| `--fit-pages <n>` | Shrink to fit n pages | off |
| `--font-size <pt>` | Body font size | 10.5 |
| `--margin <mm>` | Page margin | 20 |
| `--xlsx-scale <n>` | Excel export scale (80/100/130/actual) | auto |
| `--fast` | Word/Excel without Office | off |
| `--dedupe <sec>` | Duplicate window, 0 disables | 60 |
| `--force` | Bypass copy/page/duplicate caps | off |
| `--dry-run` | Validate only | off |
| `-q\|--quiet` | One line output | off |
| `--json` | JSON output | off |
| `--out <dir>` | PDF output directory | `<install dir>\test-out` |

### Exit codes (for agents)

| Code | Meaning |
|---|---|
| 0 | Success |
| 2 | Bad argument / goal not met (missing file, copy or page cap, `--fit-pages` not reached) |
| 3 | Printer problem (unknown name, not allowed) |
| 4 | Render failure (missing Python/pymupdf, Office conversion failed) |
| 5 | Submit failed (offline, queue error) |
| 6 | Refused for safety (executable, fax) |
| 7 | Duplicate print within 60s |

---

## Integrations: CLI / MCP / skill

### A. CLI (works everywhere)

Any agent that can run a shell:

```text
1. Run `printer printers` first and use the exact printer name
2. Print one item per call: printer "<file>" --printer "<name>"
3. Check the exit code: 0 means success, see the table above otherwise
```

### B. MCP server

`mcp/printer-mcp.mjs` is a zero-dependency stdio MCP server with 5 tools:

| Tool | Purpose |
|---|---|
| `list_printers` | List printers and allow-list state |
| `print_file` | Print a local file (`fit_pages`, `force`) |
| `print_text` | Print a string (`fit_pages`) |
| `print_url` | Print a web page |
| `printer_status` | CLI version, config path, log dir |

Claude Desktop / Cursor style config:

```json
{
  "mcpServers": {
    "printer": {
      "command": "node",
      "args": ["C:\\Users\\me\\.ai-skills\\printer\\mcp\\printer-mcp.mjs"]
    }
  }
}
```

Copy-paste configs for **Claude Desktop / Cursor / DSH / WorkBuddy**: [docs/mcp-setup.md](docs/mcp-setup.md).
You can also let the script write them: `mcp\register-mcp.ps1 -Agent all`.

### C. Skill file

`SKILL.md` is for hosts with a skill directory (DSH, WorkBuddy, Claude Skills). Install with:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1 -WithDsh -DshHome "C:\Users\me\.dsh\home"
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1 -WithWorkBuddy
```

---

## MCP ecosystem

> **Status: placeholder (not submitted yet).** These are where MCP users look for servers; submissions are planned.

| Registry | Type | Status |
|---|---|---|
| [modelcontextprotocol/servers](https://github.com/modelcontextprotocol/servers) | Official reference list | planned (PR) |
| [punkpeye/awesome-mcp-servers](https://github.com/punkpeye/awesome-mcp-servers) | Community list | planned |
| [wong2/awesome-mcp-servers](https://github.com/wong2/awesome-mcp-servers) | Community list | planned |
| [mcp.so](https://mcp.so/) | Directory | planned |
| [Smithery](https://smithery.ai/) | Hosted / directory | planned |
| [Glama](https://glama.ai/mcp/servers) | Directory | planned |

The MCP server already ships in this repo, so no registry approval is needed to use it: [docs/mcp-setup.md](docs/mcp-setup.md).

---

## Security

Printing costs paper, makes noise and cannot be undone, so defaults are conservative:

| Guard | Behavior |
|---|---|
| Printer allow-list | Only printers in `printers.allow`; the system default printer is never used implicitly |
| Executables refused | `.exe .bat .cmd .ps1 .msi .vbs .scr` rejected (exit 6) |
| Page cap | Documents over 50 pages refused unless `--force` |
| Copy cap | Over 5 copies needs `--force`, hard cap 50 |
| Duplicate guard | Same content within 60s rejected (exit 7) |
| Fax machines | Names containing `Fax` rejected |
| Real-printer switch | `allowRealPrinter: false` limits everything to virtual printers |

---

## Install

### Install from npm (recommended)

```powershell
npm i -g ai-printer-skill
printer printers

# Or run without installing
npx ai-printer-skill printers
npx ai-printer-skill "C:\Users\me\Desktop\quote.docx" --printer "Your Printer"
```

npm package: <https://www.npmjs.com/package/ai-printer-skill> · MCP server: `npx -p ai-printer-skill printer-mcp`

---


### One command (recommended)

```powershell
$z = "$env:TEMP\ai-printer-skill.zip"
irm https://github.com/xc2228-create/ai-printer-skill/archive/refs/heads/main.zip -OutFile $z
Expand-Archive $z "$env:TEMP\ai-printer-skill" -Force
& "$env:TEMP\ai-printer-skill\ai-printer-skill-main\ai-install.ps1" -Source "$env:TEMP\ai-printer-skill\ai-printer-skill-main"
```

`ai-install.ps1` checks Node, copies files, updates the user PATH (skip with `-NoPath`), runs 4 verification steps and prints `RESULT-JSON`.
`"ok": true` means success.

> Why not `irm .../install.ps1 | iex`? `install.ps1` needs the sibling `src\`, `shim\`, `SKILL.md` files, so a single downloaded script cannot install by itself.

### Release zip (no git, no terminal)

Download `ai-printer-skill-*.zip` from the [latest release](https://github.com/xc2228-create/ai-printer-skill/releases/latest), unzip, double-click `install.cmd`.
The window pauses at the end so you can read the output.

### Let an AI install it

Hand [docs/install-prompt.md](docs/install-prompt.md) to any agent that can run commands; it checks Node, installs, verifies and reports back.

### Manual

```powershell
git clone https://github.com/xc2228-create/ai-printer-skill.git
cd ai-printer-skill
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1 -AddToPath
where printer
printer status
printer "README.md" --printer "Microsoft Print to PDF" --dry-run
```

### Host integration (DSH / WorkBuddy)

```powershell
# DSH: native plugin (4 tools) + skill + registration
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1 -WithDsh -DshHome "C:\Users\me\.dsh\home"
# WorkBuddy: skill + mcp.json entry
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1 -WithWorkBuddy
```

Idempotent; changed config files are backed up as `.bak-<timestamp>`. Restart the host after installing the plugin/MCP.

### Uninstall

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\.ai-skills\printer\uninstall.ps1"
```

It renames the install folder to `printer.removed-<timestamp>` and removes the PATH entry; **nothing is deleted**.

---

## Requirements

| Dependency | Required | Used for |
|---|---|---|
| **Windows 10/11** | yes | Windows printing subsystem |
| **Node.js >= 18** | yes | CLI and MCP server |
| PowerShell 5.1+ | yes | Built in; submits the print job |
| Python 3 + pymupdf | optional | URLs and PDF |
| Microsoft Office | optional | Word/Excel layout-preserving path |

---

## Performance

| Scenario | Time |
|---|---|
| Text, one page (cold) | **2.4-2.6s** |
| Image, one page | 1.8s |
| URL, one page | 5-9s (Edge rendering dominates) |
| Word, layout preserved | ~9s |
| Word, `--fast` | 3.3s |
| Excel, layout preserved | ~10s |
| PDF, 60 pages | 19s |

---

## Project layout

```text
printer-skill/
  src/                      CLI and libraries (zero runtime dependencies)
  src/ps/                   PowerShell print scripts
  shim/printer.cmd          PATH wrapper (command name is printer, never print)
  mcp/printer-mcp.mjs       stdio MCP server (5 tools)
  mcp/register-mcp.ps1      writes host MCP configs
  plugin/@local/printer/    DSH native plugin (4 tools)
  docs/quickstart.md        install -> verify -> first sheet
  docs/faq.md               full FAQ
  docs/mcp-setup.md         MCP configs for 4 hosts
  docs/demo.svg             terminal demo (hand-written SVG, no external assets)
  install.ps1 / install.cmd installer
  ai-install.ps1            one-shot install + verify + JSON result
  uninstall.ps1             rename-only uninstall
  SKILL.md                  skill description for AI hosts
  config.example.json       allow-list / default printer / caps
```

---

## Development

```powershell
node src\print-cli.mjs status
node src\print-cli.mjs "README.md" --printer "Microsoft Print to PDF" --dry-run
```

Rules:

1. **Zero runtime dependencies** - do not add npm packages to the runtime path
2. **All .ps1 must be UTF-8 with BOM** - PowerShell 5.1 reads them as ANSI otherwise (CI checks this)
3. **Tests only print to a PDF printer** - never to a real device
4. **Security changes need negative test cases**

---

## Keywords

**English**: AI printing, print from CLI, silent printing, headless printing, no-dialog printing, MCP server, MCP tools, AI agent tools, LLM tool, Windows printer CLI, print PDF, print DOCX, print XLSX, print URL, fit to one page, print automation, zero-dependency, Node.js, PowerShell

**Chinese**: AI 打印 / 打印机命令行 / 静默打印 / 无弹窗打印 / 打印 PDF / 打印 Word / 打印 Excel / 打印网页 / 一页打印 / MCP 服务 / 智能体工具

**GitHub Topics**: `ai` `printing` `windows` `mcp` `mcp-server` `cli` `agent` `llm` `automation` `printer` `pdf` `docx` `xlsx` `zero-dependency` `nodejs` `powershell` `skill` `ai-tools`

---

## 中文

中文 README（图文更详细）: **[README.md](README.md)**

---

## License

MIT - see [LICENSE](LICENSE).