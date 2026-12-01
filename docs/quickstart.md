# 快速开始（5 分钟）

> 目标：从零到打出第一张纸（或第一份 PDF），全程可以做到不耗纸。
> 环境：Windows 10 / 11 + Node.js ≥ 18。命令名是 `printer`，**不是** `print`（原因见 [faq.md](faq.md#为什么命令名是-printer-而不是-print)）。
> 返回 [README](../README.md) · 四份宿主配置见 [mcp-setup.md](mcp-setup.md) · 排障见 [faq.md](faq.md)

---

## 0. 先确认环境

```powershell
node -v                      # 需要 v18 或更高
$PSVersionTable.PSVersion    # 需要 5.1 或更高
```

- 没有 Node：装 [Node.js LTS](https://nodejs.org/)，装完**重开一个窗口**。
- **不需要管理员权限**：安装器只写当前用户目录和 HKCU 的用户 PATH，不碰系统级设置。
- 不需要 Office / Python 也能开始（只有打印网页、PDF、Word/Excel「保版面」才需要，见 [faq.md](faq.md#哪些格式需要额外依赖)）。

---

## 1. 安装（挑一种）

### A. 一行命令（推荐，不用 git）

```powershell
# 1) 取最新源码包
$z = "$env:TEMP\ai-printer-skill.zip"
irm https://github.com/xc2228-create/ai-printer-skill/archive/refs/heads/main.zip -OutFile $z

# 2) 解压
Expand-Archive $z "$env:TEMP\ai-printer-skill" -Force

# 3) 安装 + 自检（只想装文件不改 PATH：加 -NoPath）
& "$env:TEMP\ai-printer-skill\ai-printer-skill-main\ai-install.ps1" -Source "$env:TEMP\ai-printer-skill\ai-printer-skill-main"
```

`ai-install.ps1` 会按顺序做：检查 Node → 复制文件到 `%USERPROFILE%\.ai-skills\printer` → 把 `shim` 追加进用户 PATH →
跑 4 项验证 → 输出 `RESULT-JSON`。看到 `"ok": true` 即为通过。

> `install.ps1` 需要同目录的 `src\`、`shim\`、`SKILL.md`，所以**不能**用 `irm .../install.ps1 | iex` 单独装；
> `ai-install.ps1` 是专门为「一键」准备的入口，它会自己找/解压包并调用 `install.ps1`。

### B. Release 安装包（不装 git、不需要命令行）

1. 打开 [最新 Release](https://github.com/xc2228-create/ai-printer-skill/releases/latest)，下载 `ai-printer-skill-*.zip`
2. 解压到任意目录
3. 双击 `install.cmd`：窗口会停住等回车，能看清每一步（不会一闪而过）

### C. git clone（要跟仓库/改代码）

```powershell
git clone https://github.com/xc2228-create/ai-printer-skill.git
cd ai-printer-skill
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1 -AddToPath
```

只需要命令行、不想改 PATH 时：`install.ps1 -NoPath`，之后用全路径调用
`"%USERPROFILE%\.ai-skills\printer\shim\printer.cmd" printers`。

---

## 2. 验证（三条，缺一不可）

**必须新开一个 cmd / PowerShell 窗口**——PATH 改动对已经打开的窗口不生效。

```cmd
where printer
printer status
printer "README.md" --printer "Microsoft Print to PDF" --dry-run
```

通过标准：

| 检查 | 通过的样子 | 失败怎么办 |
|---|---|---|
| `where printer` | 指向 `...\.ai-skills\printer\shim\printer.cmd`，**不是** `C:\Windows\System32\...` | 新开窗口；仍不行重跑 `install.ps1 -AddToPath` |
| `printer status` | 第一行是 `print-cli 1.4.0`（或更高） | 用全路径跑一次看报错 |
| 第三条 | 输出含 `DRY-RUN OK`；**不产生 PDF、不进打印队列** | 检查 `config.json` 的 `printers.allow` 是否含 `Microsoft Print to PDF` |

---

## 3. 打出第一张纸

先打到 PDF 打印机看效果（不耗纸、不留队列）：

```cmd
printer "D:\文档\周报.md" --printer "Microsoft Print to PDF"
```

输出一行：

```text
OK 1p 2.4s -> Microsoft Print to PDF
```

PDF 文件落在安装目录的 `test-out\`（可用 `--out <目录>` 改）。确认版面没问题后再打真机：

```cmd
printer "D:\文档\周报.md" --printer "你的打印机名"
```

---

## 4. 把自己的打印机加进白名单

出于安全，**默认只允许 `Microsoft Print to PDF`**，装完不能直接打真机。

```cmd
printer printers
::  NAME                       DEFAULT  STATUS  WHITELIST
::  Microsoft Print to PDF              Normal  yes
::  你的打印机名                        Idle    no
```

把**完全一致**的名字填进 `%USERPROFILE%\.ai-skills\printer\config.json`（安装时从 `config.example.json` 复制）：

```json
{
  "printers": {
    "allow": ["Microsoft Print to PDF", "你的打印机名"],
    "default": "Microsoft Print to PDF",
    "allowRealPrinter": true,
    "realPrinters": ["你的打印机名"]
  }
}
```

| 字段 | 作用 |
|---|---|
| `allow` | 允许使用的打印机；名字必须与 `printer printers` 输出完全一致 |
| `default` | 不写 `--printer` 时用哪台；建议保持 PDF，避免误打 |
| `realPrinters` | 哪些是「会耗纸」的真机；`allowRealPrinter: false` 时只能打虚拟打印机 |

改完**不用重启**，下一条命令就生效。

---

## 5. 常用命令（十招）

| 想做什么 | 命令 |
|---|---|
| 打一段文字（不用存文件） | `printer text "明天九点开会" --printer "..."` |
| 打网页 | `printer url https://example.com --printer "..."` |
| 打图片 | `printer "C:\Users\me\Pictures\截图.png" --printer "..."` |
| 打 PDF | `printer 发票.pdf --printer "..."` |
| 打 Word（保版面） | `printer 报价单.docx --printer "..."` |
| 打 Word（快，纯文本重排） | `printer 报价单.docx --printer "..." --fast` |
| 打 Excel（横向不裁列） | `printer 数据表.xlsx --printer "..." --landscape` |
| 压进一页 | `printer 长文档.md --printer "..." --fit-pages 1` |
| 批量一次打多个 | `printer a.txt b.docx text:补充说明 --printer "..."` |
| 只回一行 / 给程序用 | `printer a.txt --printer "..." -q` 或 `--json` |

其他常用：`--copies 2`（份数）、`--paper A5`、`--margin 15`、`--xlsx-scale 130`、`--dry-run`（只校验）、`--force`（越过份数/页数/去重限制）。
完整参数表见 [README 的使用说明](../README.md#使用说明)。

---

## 6. 接到 AI 宿主（可选）

| 宿主 | 怎么做 |
|---|---|
| 任何能执行 shell 的 agent | 直接给命令，见 [README 方式 A](../README.md#给-ai-接入的三种方式) |
| Claude Desktop / Cursor | MCP 配置片段见 [mcp-setup.md](mcp-setup.md) |
| DSH（含插件） | `install.ps1 -WithDsh -DshHome "<dsh home>"`，或 MCP 片段 |
| WorkBuddy | `install.ps1 -WithWorkBuddy`，或 MCP 片段 |

---

## 7. 出问题先看这里

| 看到什么 | 含义 | 下一步 |
|---|---|---|
| `ERR[2]` | 参数错误 / 目标未达成（文件不存在、页码越界、`--fit-pages` 没压进要求页数） | 看输出里的原因；`--fit-pages` 触底会照打但退出码 2 |
| `ERR[3]` | 打印机问题：名字写错或不在白名单 | `printer printers` 对名字；改 `config.json` 的 `allow` |
| `ERR[4]` | 渲染失败：缺 Python/pymupdf，或 Office 转 PDF 失败 | 装 `pip install pymupdf`，或用 `--fast` 走纯解析 |
| `ERR[5]` | 提交打印失败：打印机脱机、队列报错 | 看 Windows 打印队列；确认打印机在线 |
| `ERR[6]` | 安全拒绝：可执行文件、Fax | 换成文档/图片；传真机不支持 |
| `ERR[7]` | 60 秒内打了相同内容 | 确认要重打就加 `--force`，或 `--dedupe 0` |

更多（PATH、中文乱码、Word/Excel 缺依赖、MCP 不显示工具、日志位置）见 [faq.md](faq.md)。

---

## 8. 卸载

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "$env:USERPROFILE\.ai-skills\printer\uninstall.ps1"
```

卸载只把安装目录改名成 `printer.removed-<时间戳>`、从 PATH 摘掉，**不删除任何文件**，随时能改回来。
宿主里注册的技能/插件/MCP 条目需要手工清（见 [README 安装](../README.md#安装)）。