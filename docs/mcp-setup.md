# MCP 接入：四份宿主配置片段

> 目标：让 Claude Desktop / Cursor / DSH / WorkBuddy 通过 **MCP（stdio）** 拿到 5 个打印工具。
> 前置：CLI 已装好（见 [quickstart.md](quickstart.md)），`node -v` ≥ 18。
> 返回 [README](../README.md) · 排障见 [faq.md](faq.md)

---

## 0. 先拿到两个绝对路径

MCP 客户端不继承你的 shell PATH，**一律写绝对路径**：

```powershell
# node 的绝对路径
(Get-Command node).Source
# 例：C:\Program Files\nodejs\node.exe

# MCP 服务入口（安装后自带）
Join-Path $env:USERPROFILE ".ai-skills\printer\mcp\printer-mcp.mjs"
# 例：C:\Users\me\.ai-skills\printer\mcp\printer-mcp.mjs
```

后面所有片段里的 `NODE_EXE` 换成第一行输出，`PRINTER_MCP` 换成第二行输出。

---

## 1. 工具清单（5 个）

| 工具 | 参数 | 说明 |
|---|---|---|
| `list_printers` | 无 | 列打印机：名字 / 状态 / 是否默认 / 是否白名单 |
| `print_file` | `path`（必填）、`printer`、`copies`(1–5)、`paper`(A4/A5/Letter)、`fit_pages`、`force`、`quiet` | 打印本地文件（txt/md/图片/PDF/docx/xlsx） |
| `print_text` | `text`（必填）+ 同上可选参数 | 直接打印一段文字，不用先存文件 |
| `print_url` | `url`（必填）+ 同上 | 打印网页（需要 Python + pymupdf） |
| `printer_status` | 无 | CLI 版本、配置文件路径、白名单、日志与输出目录 |

说明：

- `fit_pages: 1` 就是用户说的「打在一张纸上」——工具内部会自动缩字号/行距，不需要反复试 `font_size`
- `printer` 不给时用 `config.json` 的 `default`；**系统默认打印机永远不会被隐式使用**
- 白名单、份数上限、可执行文件拒绝、60 秒去重都在 CLI 里执行，MCP 只是外壳

---

## 2. Claude Desktop

配置文件（Windows）：`%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "printer": {
      "command": "C:\\Program Files\\nodejs\\node.exe",
      "args": [
        "C:\\Users\\me\\.ai-skills\\printer\\mcp\\printer-mcp.mjs"
      ]
    }
  }
}
```

要点：

1. JSON 里的反斜杠要写成 `\\`（上面已经是正确写法，直接抄）
2. 改完**完全退出** Claude Desktop 再启动（托盘退出，不是关窗口）
3. 新建对话，问「列出打印机」（对应 `list_printers`）验证工具已挂上

---

## 3. Cursor

两处任选（推荐全局，所有项目可用）：

- 全局：`%USERPROFILE%\.cursor\mcp.json`
- 单项目：`<项目目录>\.cursor\mcp.json`

```json
{
  "mcpServers": {
    "printer": {
      "command": "C:\\Program Files\\nodejs\\node.exe",
      "args": [
        "C:\\Users\\me\\.ai-skills\\printer\\mcp\\printer-mcp.mjs"
      ]
    }
  }
}
```

改完在 Cursor 设置 → MCP 里点刷新/重启；在 Agent 对话里让它「先 list_printers 再打印」即可。

---

## 4. DSH（两种方式，二选一）

### 方式 A：装 DSH 原生插件（**推荐**，不经过 MCP）

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1 -WithDsh -DshHome "<dsh home>"
# 例：-WithDsh -DshHome "$env:USERPROFILE\.dsh\home"
# 注意：-DshHome 要传「包含 profiles 目录」的那一层（常见是 .dsh\home，不是 .dsh，也不是 .dsh\home\profiles）
```

装的东西：

- 插件 `@local/printer` → 4 个工具：`printer_list` / `printer_print` / `printer_text` / `printer_status`
- 技能说明 `<dsh home>\skills\printer\SKILL.md`（让 agent 知道什么时候该打）
- `<dsh home>\profiles\<profile>\cordis.patch.yml` 追加注册段（改前备份 `.bak-<时间戳>`）

**重启 DSH** 后生效。

### 方式 B：走 MCP 客户端

在 `<dsh home>\profiles\web\cordis.patch.yml` 末尾追加（`register-mcp.ps1` 会自动做这件事）：

```yaml
- insert:
    - id: mcp-printer
      name: '@deepseek-ai/dsh-mcp-client'
      config:
        serverName: printer
        transport: stdio
        command: 'C:\Program Files\nodejs\node.exe'
        args:
          [
            'C:\Users\me\.ai-skills\printer\mcp\printer-mcp.mjs'
          ]
        failOnStartupError: false
```

YAML 里路径用**单引号**包住即可，反斜杠不用转义；改前先备份，改完**重启 DSH**。

---

## 5. WorkBuddy

配置文件：`%USERPROFILE%\.workbuddy\mcp.json`

```json
{
  "mcpServers": {
    "printer": {
      "type": "stdio",
      "command": "C:\\Program Files\\nodejs\\node.exe",
      "args": [
        "C:\\Users\\me\\.ai-skills\\printer\\mcp\\printer-mcp.mjs"
      ],
      "env": {}
    }
  }
}
```

改完**重启 WorkBuddy**。如果你已经有 `mcp.json`，只把 `"printer"` 这一段合并进 `mcpServers`，不要覆盖整个文件。

也可以一步装好（技能 + MCP 条目）：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1 -WithWorkBuddy
# 非默认目录：-WithWorkBuddy -WorkBuddyHome "D:\WorkBuddy"
```

---

## 6. 一键写入（脚本）

懒得手改配置时，让脚本写（幂等、改前备份 `.bak-<时间戳>`）：

```powershell
# 只演练，不写文件
powershell -NoProfile -ExecutionPolicy Bypass -File .\mcp\register-mcp.ps1 -All -DryRun

# 写 WorkBuddy 的 mcp.json（存在才写）
powershell -NoProfile -ExecutionPolicy Bypass -File .\mcp\register-mcp.ps1 -Agent workbuddy

# 写 DSH 的 cordis.patch.yml（存在才写）
powershell -NoProfile -ExecutionPolicy Bypass -File .\mcp\register-mcp.ps1 -Agent dsh

# 两个都写
powershell -NoProfile -ExecutionPolicy Bypass -File .\mcp\register-mcp.ps1 -Agent all
```

脚本只加 `printer` 条目、不动其他配置；目标目录不存在会跳过并提示。

---

## 7. 验证

### 7.1 先验证 MCP 服务本身能应答（不打印，最安全）

```powershell
$init = '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"probe","version":"1.0"}}}'
$init | node "$env:USERPROFILE\.ai-skills\printer\mcp\printer-mcp.mjs"
```

能打印出带 `serverInfo` 的 JSON 就说明服务正常；没有输出或报 `MODULE_NOT_FOUND` 说明 `node` 或路径不对。

### 7.2 再验证客户端

1. 重启客户端（Claude Desktop / Cursor / DSH / WorkBuddy）
2. 在对话里说「列一下打印机」→ 应调用 `list_printers`，输出里能看到 `WHITELIST`
3. 让它打印一段文字到 `Microsoft Print to PDF`（不耗纸）：

```text
用 printer 工具把「MCP 连通测试」打印到 Microsoft Print to PDF
```

4. 看安装目录 `test-out\` 有没有新 PDF；有就说明整条链路通了

---

## 8. 常见问题

| 现象 | 原因 | 处理 |
|---|---|---|
| 客户端里没有 `printer` 工具 | 没重启客户端 | 完全退出后重启 |
| `spawn node ENOENT` | `command` 用了 `node` 但客户端 PATH 里没有 | 换成 `node.exe` 的绝对路径 |
| `MODULE_NOT_FOUND` | `args` 路径不对 / 反斜杠转义错 | 按第 2 节写法，JSON 里双写反斜杠 |
| 工具报 `print-cli failed [exit 3]` | 打印机名不在白名单 | 改 `config.json` 的 `printers.allow`（见 [quickstart.md](quickstart.md#4-把自己的打印机加进白名单)） |
| 工具报 `[exit 4]` | 缺 Python/pymupdf 或 Office | 装 `pip install pymupdf`，或对 Word/Excel 用 `--fast` 思路（MCP 无 `fast` 参数，改用 CLI） |
| 中文路径乱码 | 客户端按非 UTF-8 传参 | 用绝对路径 + 双引号；确认 `node` ≥ 18 |

### 环境变量（备用）

MCP 服务找 CLI 的顺序：仓库内 `src\print-cli.mjs` → `%USERPROFILE%\.ai-skills\printer\src\print-cli.mjs` → `PRINTER_CLI` 环境变量；
再退回 `shim\printer.cmd` → `PRINTER_CMD` 环境变量 → PATH 里的 `printer`。装在非默认目录时，可以在客户端配置里设 `env`:

```json
"env": { "PRINTER_CLI": "D:\\tools\\printer\\src\\print-cli.mjs" }
```

---

## 9. 安全边界（MCP 也一样）

- MCP 工具**无法**绕过 CLI 的白名单、份数上限、50 页上限、可执行文件拒绝、60 秒去重
- `printer` 参数不给时只会用 `config.json` 里的 `default`（默认是 PDF 打印机），不会碰系统默认打印机
- 服务是本地 stdio 进程，不监听端口、不联网