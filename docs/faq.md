# 常见问题（FAQ）

> 这份是完整版。README 里只放了最高频的几条，更细的安装步骤见 [quickstart.md](quickstart.md)，
> MCP / 宿主接入见 [mcp-setup.md](mcp-setup.md)。返回 [README](../README.md)。

---

## 安装与 PATH

### `printer` 提示「不是内部或外部命令」/ `where printer` 为空？

PATH 改动对**已经打开**的窗口不生效。新开一个 cmd / PowerShell 窗口再试。

仍然不行就重跑一次安装器：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1 -AddToPath
```

再不行用全路径验证一圈，能跑通说明只是 PATH 问题：

```cmd
"%USERPROFILE%\.ai-skills\printer\shim\printer.cmd" printers
```

### 安装需要管理员权限吗？会改系统设置吗？

不需要管理员。安装器只做三件事：把文件复制到 `%USERPROFILE%\.ai-skills\printer`；把 `shim` 目录追加到**用户级** PATH（HKCU）；
可选地把技能/插件注册到 DSH / WorkBuddy 的用户目录。不装驱动、不改系统默认打印机、不写 HKLM。

### 安装要多久？

纯解压 + 复制，通常 5 秒内。`ai-install.ps1` 会多跑 4 项验证（各一次 `printer printers` / dry-run），总计 10 秒内。

### 装完要重启吗？

| 目标 | 要不要重启 |
|---|---|
| 命令行 `printer` | 不用重启系统，**新开一个窗口**即可 |
| DSH 技能（`skills\printer`） | 一般热加载，不用重启 |
| DSH 插件 `@local/printer` | **要重启 DSH**（工具注册在启动时） |
| WorkBuddy 技能 / `mcp.json` | **要重启 WorkBuddy** |
| Claude Desktop / Cursor 的 MCP | **要重启客户端**（见 [mcp-setup.md](mcp-setup.md)） |

### 怎么卸载？会不会删文件？

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\.ai-skills\printer\uninstall.ps1"
```

只把安装目录改名成 `printer.removed-<时间戳>` 并从 PATH 摘掉，**不删除任何文件**，随时能改回来。
宿主里的注册条目（技能目录、`cordis.patch.yml` 注册段、`mcp.json` 条目）要手工清。

### 能装到别的目录吗？

能：`install.ps1 -Target "D:\tools\printer" -AddToPath`。配置在安装目录的 `config.json`。

---

## 命令与命名

### 为什么命令名是 printer 而不是 print？

`print` 是 Windows 自带程序 `C:\Windows\System32\print.exe`，而 `System32` 在 PATH 上**永远排在用户 PATH 前面**，
所以叫 `print.cmd` 的包装器永远抢不到这个名字。更糟的是：`print x.txt --printer "..."` 真的会被系统命令执行，
它把 `--printer`、`--dry-run` 当成文件名，**可能直接打到默认打印机**。所以本项目从 v1.0.1 起入口命令固定为 `printer`。

### 子命令能省略吗？

能。`printer a.txt --printer "..."` 与 `printer print a.txt --printer "..."` 等价。

### 有哪些子命令？

`printer printers`（列打印机）· `printer status`（版本/配置/日志目录）· `printer print <输入...>`（可省略）· `printer text "..."` · `printer url <http(s)>` · `printer help`。

---

## 格式与依赖

### 哪些格式需要额外依赖？

| 输入 | 额外依赖 | 缺了会怎样 |
|---|---|---|
| `.txt` `.md` 纯文本 | 无 | — |
| 图片 `.png` `.jpg` `.jpeg` | 无 | — |
| 网页 `url` / `.pdf` | Python 3 + pymupdf | 退出码 4（`ERR[4]`），提示缺什么 |
| `.docx` `.xlsx` 保版面 | Microsoft Office（走 COM） | 自动降级：`.docx` 转纯文本、`.xlsx` 走只读解析 |
| `.docx` `.xlsx` 加 `--fast` | 无（但需要 Python + python-docx/openpyxl 才会更稳） | 会尝试纯解析，失败则退出码 4 |

装 Python 依赖：`pip install pymupdf python-docx openpyxl`（按需要的格式装，不必全装）。

### 支持 PPTX 吗？

不支持。先把 PPT 另存为 PDF 或截图，再打 PDF / 图片。

### 有 OCR 吗？扫描件里的表格能打吗？

不做 OCR。扫描件按图片打印，纸面上是图，文字不可搜索、不可复制。要能搜的字，先自己 OCR 成文本再打。

### Excel 有多个工作表怎么办？

只打**第一张**工作表，输出里会提示表名。要打其他表：在 Excel 里切到目标表另存为新文件，或先导出 PDF 再打。

### 中文 / 特殊字符路径会乱码或失败吗？

不会。命令行、`.ps1`、路径都按 UTF-8 处理，所有参数原样传递（`shim` 用 `%*` 转发，不重新分词）。
若自己改 `.ps1` 脚本，请保持 **UTF-8 with BOM**，否则 Windows PowerShell 5.1 会按 ANSI 读，中文路径会报错（CI 检查这一条）。

---

## 打印结果

### 打出来字太小 / 列被裁掉？

| 情况 | 做法 |
|---|---|
| 文本想更大 | `--font-size 12`；或干脆 `--fit-pages 1` 让工具自己算 |
| Excel 列被裁 | `--landscape`（横向）；仍小用 `--xlsx-scale 130`（放大 30%，可能变 2 页） |
| 内容多又想一页 | `--fit-pages 1`（字号 10.5 → 5.5pt 逐档缩，行距 1.5 → 1.25 → 1.05） |

### `--fit-pages 1` 最后还是打了多页？

正常现象：字号有 **5.5pt 硬下限**，缩到底还放不下就照打，但会输出 `WARN[2] ... 没压进 1 页` 并返回**退出码 2**，
让脚本/agent 知道「目标没达成」。这时应该减少内容、换更大的纸（`--paper A5` 不行，要更大）或接受多页。

### 同一份内容打第二次被拒绝？

60 秒去重保护：相同内容 + 相同参数在 60 秒内重复提交会返回 `ERR[7]`。确实要重打加 `--force`；想关掉去重用 `--dedupe 0`。

### 打印机不出纸 / 队列里一直排队？

1. 先看返回码：`ERR[5]` 是提交失败（脱机、队列报错），`0` 说明已提交到 Windows 打印队列
2. 打开「设置 → 蓝牙和设备 → 打印机和扫描仪」看队列状态
3. 打到 `Microsoft Print to PDF` 验证链路：能出 PDF 说明渲染和提交都正常，问题在真机

### 会不会同一个文件被打印 5 次？

默认每次调用打 1 份，`--copies` 最多 5（超过 5 需要 `--force`，硬上限 50）；再加上 60 秒去重，重复调用不会重复出纸。

---

## 安全与隐私

### 会不会不小心打到真机、浪费纸？

不会。**系统默认打印机永远不会被隐式使用**：必须显式写 `--printer`（或在 `config.json` 里设 `default`），
且名字要在 `printers.allow` 白名单里。默认白名单只有 `Microsoft Print to PDF`。

### 哪些东西会被拒绝？

可执行文件 `.exe .bat .cmd .ps1 .msi .vbs .scr` → 退出码 6；名字含 `Fax` 的传真机 → 退出码 6；
文档超过 50 页、份数超过 5 → 默认拒绝（`--force` 可越过）。

### 日志在哪？会记录什么？

`%USERPROFILE%\.ai-skills\printer\logs\print-YYYYMMDD.jsonl`，每次调用追加一行 JSON：时间、输入、打印机、页数、耗时、退出码。
日志留在本机，不会上传。

### 会不会把我的文件传到网上？

不会。CLI 与 MCP 服务都是本地进程，不联网、不做遥测。唯一的外部访问是：你让它打网页时，它会按你给的 URL 取页面内容。

---

## AI 接入（MCP / 技能 / 插件）

### MCP 配置好了，但客户端里看不到工具？

按顺序排查：

1. **重启客户端**（Claude Desktop / Cursor / WorkBuddy 都只在启动时读取 MCP 配置）
2. 确认 `args` 里的路径存在，且有反斜杠转义（JSON 里 `C:\\Users\\...`，即物理路径的一个反斜杠要写两个）
3. 在命令行手跑一次服务，看有没有报错：`node "C:\Users\me\.ai-skills\printer\mcp\printer-mcp.mjs"`（等待 stdin，无输出即正常）
4. 若客户端用 `node` 找不到可执行文件，把 `command` 换成 `node` 的绝对路径（`where node`）

详见 [mcp-setup.md](mcp-setup.md)。

### MCP 和 CLI 是什么关系？

一套内核两种外壳。MCP 服务 `mcp/printer-mcp.mjs` 内部就是 `child_process` 调 CLI，工具名：
`print_file` / `print_text` / `print_url` / `list_printers` / `printer_status`。安全规则（白名单、份数、扩展名、去重）只在 CLI 里实现一次。

### DSH 工具列表有 `printer_*`，但技能列表没有？

插件（工具）和技能（说明书）是两件事。v1.3.4 起 `install.ps1 -WithDsh` 会同时把 `SKILL.md` 放到 `<DshHome>\skills\printer\SKILL.md`。
升级后重跑一次安装器即可；插件需要重启 DSH，技能一般热加载。

### WorkBuddy 装完技能库里没有？

v1.4.0 起用 `install.ps1 -WithWorkBuddy`：装 `<.workbuddy>\skills\printer\SKILL.md` 并写 `mcp.json` 的 `printer` 条目。
装完要重启 WorkBuddy。目录不在默认位置时用 `-WorkBuddyHome`。

### 只想用 MCP，不装技能？

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\mcp\register-mcp.ps1 -Agent all
```

它会往 WorkBuddy 的 `mcp.json` 和 DSH 的 `cordis.patch.yml` 里加 `printer` 条目（改前备份 `.bak-<时间戳>`），不动其他配置。

---

## 退出码

| 码 | 含义 | 典型场景 |
|---|---|---|
| 0 | 成功 | 出纸或落 PDF |
| 2 | 参数错误 / 目标未达成 | 文件不存在、份数越界、页数超限、`--fit-pages` 没压进要求页数 |
| 3 | 打印机问题 | 名字写错、不在白名单、脱机 |
| 4 | 渲染失败 | 缺 Python/pymupdf、Office 转 PDF 失败 |
| 5 | 提交打印失败 | 打印机脱机、队列报错 |
| 6 | 安全拒绝 | 可执行文件、传真机 |
| 7 | 重复打印 | 60 秒内同内容 |

程序里判断成败请用**退出码**，不要解析自然语言输出；需要结构化数据用 `--json`。

---

## 性能与限制

### 各格式大概多快？

| 场景 | 耗时 |
|---|---|
| 文本单页（冷启动） | 2.4–2.6 秒 |
| 图片单页 | 1.8 秒 |
| 网页 1 页 | 5–9 秒（Edge 渲染占大头） |
| Word 保版面 | 约 9 秒（每次冷启 Word） |
| Word `--fast` | 约 3.3 秒 |
| Excel 保版面 | 约 10 秒 |
| PDF 60 页 | 19 秒 |

### 能后台队列 / 定时打印吗？

没有内置队列和定时。它是一条命令一次提交；要定时请用 Windows 计划任务调 `printer`，
注意每次调用都会重新冷启动（约 2–3 秒），并且真机是否在线仍需自己判断。

### 支持 Linux / macOS 吗？

不支持。底层是 Windows 的 `.NET PrintDocument`。移植需要换 CUPS 接口。

### 有 npm 包 / npx 一行安装吗？

没有。项目定位是**运行时零依赖的 zip + PowerShell 安装器**，不发布到 npm；安装走 [quickstart.md](quickstart.md) 的一行命令或 Release。

---

## 反馈

| 想做什么 | 入口 |
|---|---|
| 报告 Bug | [bug_report](https://github.com/xc2228-create/ai-printer-skill/issues/new?template=bug_report.yml) |
| 提功能建议 | [feature_request](https://github.com/xc2228-create/ai-printer-skill/issues/new?template=feature_request.yml) |
| 说说使用体验 / 打分 | [feedback](https://github.com/xc2228-create/ai-printer-skill/issues/new?template=feedback.yml) |