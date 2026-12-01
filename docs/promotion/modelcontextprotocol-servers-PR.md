# modelcontextprotocol/servers · 官方列表 + 官方 MCP Registry

> **先说结论（提交前请自己再核一次）**：
> 官方仓库 `modelcontextprotocol/servers` 的 README「社区服务器列表」近年已被标记为**弃用**，
> 官方改为主推 **MCP Registry**（仓库 PR 模板的调整就是证据，见其 PR「update PR template to
> deprecate README and promote MCP Registry」）。
> 因此本文件给两条路线：**路线 A（推荐）= 官方 MCP Registry**；路线 B = 若 README 社区列表
> 仍在接收，附上可直接粘贴的条目。提交前务必打开仓库 CONTRIBUTING.md 与 PR 模板核对当前政策。

---

## 路线 A（推荐）：发布到官方 MCP Registry

Registry 地址：https://registry.modelcontextprotocol.io
发布文档：https://modelcontextprotocol.io/registry（搜 “publish”）
前置条件（缺一不可）：

1. 有一个**已发布**的 npm / PyPI / OCI 包，且**默认启动后就是 stdio MCP 服务**
   → 见 `npm-publish.md` 的「方案 B：MCP 专用包 `printer-mcp-windows`」
2. 有 GitHub 账号（namespace 用 `io.github.<GitHub 用户名>/<server>`）
3. 能跑 `mcp-publisher` 命令行（官方 Go 工具；Windows 可用 WSL 或下载 release 二进制，
   以 release 页面当前提供的平台为准）

### A.1 server.json（放到仓库根；提交 Registry 前需先合并到默认分支）

```json
{
  "$schema": "https://static.modelcontextprotocol.io/schemas/2025-09-29/server.schema.json",
  "name": "io.github.xc2228-create/printer-skill",
  "description": "Windows-only printing MCP server: print files, text, URLs, images, PDF, DOCX and XLSX from Windows 10/11 printers.",
  "version": "1.4.0",
  "websiteUrl": "https://github.com/xc2228-create/ai-printer-skill",
  "repository": {
    "url": "https://github.com/xc2228-create/ai-printer-skill",
    "source": "github"
  },
  "packages": [
    {
      "registryType": "npm",
      "identifier": "printer-mcp-windows",
      "version": "1.4.0",
      "transport": {
        "type": "stdio"
      },
      "packageArguments": [],
      "environmentVariables": []
    }
  ]
}
```

填写说明：

| 字段 | 怎么填 | 注意 |
|---|---|---|
| `name` | `io.github.<GitHub用户名>/<server名>` | 必须与 `mcp-publisher login github` 的账号一致；`xc2228-create` 区分大小写 |
| `description` | 一句话，突出 **Windows-only** 与 **printing** | 别写营销词；Registry 会给客户端看 |
| `version` | 与 npm 包版本一致（当前 1.4.0） | 不一致会被 validate 拒绝 |
| `packages[].identifier` | 必须是**默认启动即 stdio 服务**的包 | 这就是为什么建议单独发 `printer-mcp-windows` |
| `$schema` | 用当时最新 schema URL | 以 `mcp-publisher validate` 报错为准 |

> 不确定字段名时不要猜：`mcp-publisher validate` 会直接报哪个字段不合法，按报错改。

### A.2 发布命令（本机执行，不要在 CI 里第一次就自动发）

```bash
# 1. 安装 mcp-publisher（按官方 quickstart；macOS 示例）
brew install mcp-publisher
# Windows：用 WSL，或从 releases 下载对应平台二进制
mcp-publisher --help

# 2. 登录（GitHub 账号，验证 io.github.<username> 命名空间）
mcp-publisher login github

# 3. 校验 server.json（在仓库根目录执行）
mcp-publisher validate

# 4. 发布
mcp-publisher publish

# 5. 验证收录
curl "https://registry.modelcontextprotocol.io/v0/servers?search=printer-skill"
```

### A.3 发布后

- 把 Registry 页面链接补进 README 的「给 AI 接入的三种方式」小节（不属本文案任务，归 README 维护）
- 在社区帖里可以说「已收录官方 Registry」，但**要等 `v0/servers?search=` 真能搜到**再说
- Windows-only 必须在描述里保留；不要为了「收录好看」删掉平台限制

### A.4 明确不做

- 不把服务伪装成「跨平台」提交
- 不提交一个 Registry 跑不起来、只指向 GitHub 仓库的空包（会被拒，也违反说法真实性）

---

## 路线 B：若 README 社区列表仍在收（先核对，再粘贴）

### B.1 提交前判断

```text
1. 打开 https://github.com/modelcontextprotocol/servers
2. 看 CONTRIBUTING.md 与 .github/PULL_REQUEST_TEMPLATE.md：
   - 若模板已改为「请使用 MCP Registry」→ 不要提 README PR，走路线 A
   - 若明确仍接收 README「Community Servers」新增 → 走 B.2
3. 顺手搜一下最近 20 个同类 PR 是被合并还是被关闭、原因是什么（避免白跑）
```

### B.2 条目文本（若接收）

```markdown
- **[printer-skill](https://github.com/xc2228-create/ai-printer-skill)** - Windows-only printing
  MCP server and CLI. Prints files (.txt/.md/.png/.jpg/.pdf/.docx/.xlsx), raw text and http(s)
  URLs through the Windows print subsystem, with a printer allow-list (PDF printer only by
  default), executable/fax refusal, copy and page guards, and a 60 s duplicate guard.
  Requires Windows 10/11 and Node.js >= 18; optional Python 3 + pymupdf for URL/PDF input.
```

（列表条目是单行还是多行以当前 README 为准；若是单行，压成一行粘贴。）

### B.3 PR 标题（3 选 1）

1. `Add printer-skill to Community Servers (Windows printing MCP server)`
2. `Add printer-skill - Windows-only printing MCP server`
3. `Add printer-skill to Community Servers`

### B.4 PR 正文（直接粘贴）

```markdown
## Server

- Name: printer-skill
- Repo: https://github.com/xc2228-create/ai-printer-skill
- Transport: stdio (newline-delimited JSON-RPC 2.0, protocolVersion 2024-11-05)
- Tools: `list_printers`, `print_file`, `print_text`, `print_url`, `printer_status`
- Requirements: Windows 10/11, Node.js >= 18
- License: MIT

## Why it belongs here

Printing is a common agent request with no standard MCP tool. This server does one
thing: submit a Windows print job and report the outcome with a result line and
standard exit codes. It never uses the system default printer implicitly; users must
add printers to an allow-list (the default allow-list is only the PDF printer), which
makes it hard for an agent to waste paper by accident.

## Testing

Self-tested locally on Windows 11: `initialize` returns capabilities and
`tools/list` returns the five tools above. It is Windows-only, so it is not tested on
Linux or macOS and the README states that clearly.

## Checklist

- [x] Public repo with README, LICENSE and install steps
- [x] README documents supported inputs, exit codes and safety limits
- [x] No credentials, no telemetry, no network dependency
- [x] Windows-only requirement stated in the entry itself
```

### B.5 提交步骤

```text
1. 按 B.1 确认政策（这一步不确认就别提）
2. Fork modelcontextprotocol/servers → 新建分支 add-printer-skill
3. 编辑 README.md 的 Community Servers 区块，按字母序插入条目
4. 提交信息：Add printer-skill to Community Servers
5. 发起 PR，标题/正文用 B.3 / B.4
6. 若被模板机器人要求改格式：按模板改；若被引导去 Registry：撤回本 PR，走路线 A
```

---

## 提交 / 发布步骤（汇总，按顺序照做）

```text
A. 官方 MCP Registry（推荐路径）
   A1. 先发布 npm 包 printer-mcp-windows（见 npm-publish.md 方案 B；主包 ai-printer-skill 先发）
   A2. 仓库根新增 server.json（本文件 A.1），合并到默认分支
   A3. mcp-publisher login github（账号必须是 xc2228-create，保证 io.github.xc2228-create 命名空间）
   A4. mcp-publisher validate → 按报错修字段
   A5. mcp-publisher publish
   A6. curl "https://registry.modelcontextprotocol.io/v0/servers?search=printer-skill" 验证
   A7. Registry 页面出来之后，才允许在其它文案里写「已收录官方 Registry」

B. 官方仓库 README 社区列表（仅在核实仍在接收时）
   B1. 看 CONTRIBUTING.md + PR 模板：若已改为「请用 MCP Registry」→ 不做 B，直接结束
   B2. Fork → 分支 add-printer-skill → README Community Servers 区块按字母序插条目
   B3. 提 PR（标题/正文见 B.3 / B.4）→ 按模板改格式
   B4. 被引导去 Registry 时撤回 PR，不要争辩
```

## 与其它材料的先后关系

| 步骤 | 文件 |
|---|---|
| 1. 先发 npm 包 | `npm-publish.md` |
| 2. 再发官方 Registry | 本文件路线 A |
| 3. 再提第三方 awesome 列表 | `awesome-mcp-servers-PR.md` |
| 4. 再发社区帖 | `v2ex.md` / `juejin.md` / `reddit-mcp.md` / `hn-show-hn.md` |