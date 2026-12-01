# mcp.so / Smithery / Glama · 提交表单逐项填好

> **先做可行性判断，再决定提交哪些平台。**
> 本项目是 **Windows-only**：打印最终通过 Windows 打印子系统（`.NET PrintDocument`）提交。
> 三个平台的托管方式不同，能不能「真跑起来」差别很大：

| 平台 | 收录方式 | 本项目能否在平台侧运行 | 建议 |
|---|---|---|---|
| **mcp.so** | 纯目录站：提交 GitHub 链接 + 描述，人工/半自动收录 | 平台不执行代码，**不需要运行** | ✅ 提交 |
| **Smithery** | 托管部署（Linux 容器）+ registry，要求可运行 | ❌ 容器里没有 Windows 打印子系统，**跑不起来** | ⏸ 暂缓（或只做仓库索引） |
| **Glama** | 自动索引 GitHub 仓库 + Dockerfile 构建 | ❌ Docker 构建是 Linux，**无法实际打印** | ⚠️ 可认领条目，但必须标注 Windows-only |

**口径纪律**：不要在平台描述里暗示「云端可打印」。打印必须发生在用户自己的 Windows 机器上。

---

## 一、mcp.so（推荐提交）

提交页：https://mcp.so （找 Submit / 提交入口；字段名以当前页面为准）

### 1.1 表单字段逐项（可直接粘贴）

| 字段 | 填什么 |
|---|---|
| **Server Name** | `printer-skill` |
| **Short Description**（一句话，通常 ≤120 字符） | `Windows-only MCP server and CLI for printing files, text, URLs, images, PDF, DOCX and XLSX with no dialogs.` |
| **GitHub Repository URL** | `https://github.com/xc2228-create/ai-printer-skill` |
| **Homepage / Website**（可选） | `https://github.com/xc2228-create/ai-printer-skill` |
| **Category** | `Tools`（若无此分类，选最接近的：`Productivity` / `Other`；别选 Cloud） |
| **Tags** | `printing, printer, windows, cli, mcp-server, pdf, docx, xlsx, automation, ai-agent` |
| **Install command**（若需要） | `git clone https://github.com/xc2228-create/ai-printer-skill` 然后 `powershell -NoProfile -ExecutionPolicy Bypass -File .\\install.ps1 -AddToPath` |
| **Authentication** | `None`（不需要任何 API key） |
| **License** | `MIT` |
| **Language / Runtime** | `JavaScript (Node.js >= 18)` |
| **Platform**（若有该字段） | `Windows 10/11` |
| **Long Description** | 见 1.2 |

### 1.2 Long Description（直接粘贴）

```text
printer-skill exposes printing to MCP clients on Windows. It is a stdio MCP server plus a
printer CLI, both built on the Windows print subsystem.

Tools: list_printers, print_file, print_text, print_url, printer_status.

Inputs: .txt, .md, .png, .jpg, .jpeg, .pdf, .docx, .xlsx, raw text, http(s) URLs.
Requirements: Windows 10/11, Node.js >= 18. Optional Python 3 + pymupdf for URL/PDF input;
optional Microsoft Office for layout-preserving DOCX/XLSX printing. Zero npm runtime
dependencies.

Safety defaults: printers must be on an allow-list (default: PDF printer only), the system
default printer is never used implicitly, executables and fax printers are refused, copies
above 5 need an explicit force flag, documents above 50 pages are refused, and identical
jobs are deduplicated within 60 seconds. Every call returns a result line and a standard
exit code (0/2/3/4/5/6/7) so agents can tell success from failure.

Windows-only by design. No cloud component, no telemetry, no credentials.
```

### 1.3 备注给编辑（若有 note 字段）

```text
Windows-only server (uses the Windows print subsystem). It runs locally via stdio; there is
no hosted/cloud mode. MIT licensed, no API keys required.
```

### 1.4 提交步骤

```text
1. 打开 https://mcp.so 的 Submit 入口，确认字段清单（页面可能改版）
2. 按 1.1 逐项粘贴；Category 选 Tools/Productivity，不要选 Cloud
3. 提交后在页面搜索 printer-skill，确认条目能打开、GitHub 链接正确
4. 若站点支持「认领/编辑」：认领条目，把后来发布的 npm 安装方式补进描述
5. 若被要求提供可运行凭证：直接说明「local stdio, Windows-only」，不要伪造托管地址
```

---

## 二、Smithery（**暂缓**，原因如下）

Smithery 的特点是**托管部署**：它把服务器跑在自己的 Linux 容器里，再把调用转发过来。
本项目打印链路依赖 Windows 打印子系统 + PowerShell，容器里既没有 Windows 也没有打印机队列，
**部署成功也打不出纸**。所以：

- 不建议提交「可部署」的 server
- 如果只想被索引/被搜到，可提交仓库但必须在描述里写明本服务不能托管运行
- 不要为了让页面好看而删掉「Windows-only」

### 2.1 如果仍要提交，表单字段（可直接粘贴）

| 字段 | 填什么 |
|---|---|
| **GitHub Repository** | `https://github.com/xc2228-create/ai-printer-skill` |
| **Server Name** | `printer-skill` |
| **Display Name** | `printer-skill (Windows printing)` |
| **Description**（≤ 200 字符） | `Windows-only stdio MCP server for printing files, text, URLs, images, PDF, DOCX and XLSX. Runs locally on Windows 10/11 with Node.js >= 18; not deployable to hosted Linux containers.` |
| **Tags** | `printing, printer, windows, local, stdio` |
| **Transport** | `stdio` |
| **License** | `MIT` |
| **Homepage** | `https://github.com/xc2228-create/ai-printer-skill` |
| **Requires API keys** | `No` |
| **Deploy target** | `None / local only`（若只能选托管，则不要提交） |

### 2.2 smithery.yaml 草案（**仅当**未来 Smithery 支持 Windows runner 时才真正有意义）

```yaml
# printer-skill: Windows-only stdio MCP server.
# NOTE: hosted Linux containers cannot print. Keep this file only if a Windows
# runtime is available; otherwise do not publish to a hosted platform.
startCommand:
  type: stdio
  configSchema:
    type: object
    properties: {}
    required: []
  commandFunction: |-
    (config) => ({
      command: 'node',
      args: ['mcp/printer-mcp.mjs']
    })
```

> 配置项留空是故意的：目标的打印机、白名单、上限都在本机 `config.json` 里，
> 不是「用户可以在网页上填一个打印机名」就能解决的——云端填了也没用。

### 2.3 提交步骤（如果决定提交）

```text
1. 先读 smithery.ai 的 publish/server 文档，确认是否强制「必须能成功启动」
2. 若是强制：放弃提交，把时间花在 mcp.so + 官方 Registry + awesome 列表
3. 若允许仅索引：提交仓库，Description 用 2.1，别删 Windows-only 字样
4. 提交后如果平台自动构建并报错（Linux 上跑 Windows 打印）：这是预期结果，
   在仓库 issue/回复里说明「by design, Windows-only」，不要为了过构建去改实现
```

---

## 三、Glama（可认领，但会显示为不可用）

Glama 是索引 + 构建（Docker）型目录。它通常会**自动发现**公开仓库，但要让条目「可运行」
需要 Dockerfile；Dockerfile 构建出来的是 Linux，本项目在里面无法打印。

### 3.1 认领/提交字段（可直接粘贴）

| 字段 | 填什么 |
|---|---|
| **Server Name** | `printer-skill` |
| **Repository** | `https://github.com/xc2228-create/ai-printer-skill` |
| **Description** | `Windows-only MCP server and CLI that prints files, raw text, URLs, images, PDF, DOCX and XLSX through the Windows print subsystem. Requires Windows 10/11 and Node.js >= 18; not available in Linux containers.` |
| **Category** | `Tools` |
| **Tags** | `windows, printing, cli, stdio, local` |
| **License** | `MIT` |
| **Environment / Notes** | `Windows-only (printing via .NET PrintDocument). Not runnable in Docker/Linux; Dockerfile included only for repository indexing, not for use.` |

### 3.2 Dockerfile 草案（**只为索引展示，不可用**）

```dockerfile
# WARNING: This image cannot print. The server requires the Windows print subsystem.
# It exists only so directory tooling can discover/verify the project layout.
FROM node:20-alpine
WORKDIR /app
COPY mcp/ ./mcp/
COPY src/ ./src/
COPY shim/ ./shim/
COPY SKILL.md ./
ENTRYPOINT ["node", "mcp/printer-mcp.mjs"]
```

> 如果 Glama（或任何平台）要求「Docker 构建 + 冒烟打印成功」才算收录，
> 就**不要提交**——这个项目不可能在 Linux 容器里出纸，硬凑等于对外承诺做不到的事。

### 3.3 提交步骤

```text
1. 打开 glama.ai/mcp/servers，搜索 printer-skill：若已被自动索引，直接认领（Claim）
2. 认领时按 3.1 填字段，Notes 里明确 Windows-only，避免被标成「跨平台」
3. 若平台要求 Dockerfile：提交 3.2 那份，并在 README/描述里说明它不可用
4. 提交后验证：条目页面能打开、仓库链接正确、描述里能看到 Windows 限制
5. 若平台把条目标成「unavailable / build failed」：接受该状态，不要为此改实现
```

---

## 四、三个平台共同的提交后动作

| 动作 | 说明 |
|---|---|
| 记录提交时间与链接 | 建一张小表（平台/提交日/状态/编辑回复），后续跟进用 |
| 2 周无回应 | 礼貌追问一次即可，不重复提交 |
| 平台改描述 | 若平台编辑删掉了 Windows-only 限制，回信要求加回；加不回就撤条目 |
| 不伪造运行证据 | 不截图假装「云端打印成功」 |

## 五、提交顺序建议

```text
1) npm 包发布（npm-publish.md）
2) 官方 MCP Registry（modelcontextprotocol-servers-PR.md 路线 A）
3) mcp.so（本文件 一）
4) awesome 列表两个 PR（awesome-mcp-servers-PR.md）
5) Glama 认领（本文件 三）—— 可接受「不可用」状态再提交
6) Smithery —— 默认不提交（本文件 二）
```
