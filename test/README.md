# test/ · 回归测试

这个目录是 `ai-printer-skill` 的**公开回归测试**。它从项目内部的自测脚本收敛而来，
去掉了所有跟某台具体机器绑定的东西（打印机台数、真机队列名、内部模块路径），
所以任何一台 Windows 10/11 都能跑。

**只使用虚拟打印机**：默认目标固定为 `Microsoft Print to PDF`，不消耗纸张，
也不会读取或修改系统默认打印机。

## 文件

| 文件 | 说明 |
|---|---|
| `run-tests.mjs` | 主回归套件，28 项检查（只读 / 参数 / 退出码 / dry-run / 实际打到虚拟 PDF 打印机） |
| `mcp-smoke.mjs` | MCP 服务冒烟：按 stdio JSON-RPC 走 `initialize` → `tools/list` → `tools/call printer_status`，3 项检查，不需要打印机 |
| `README.md` | 本文件 |

测试产物（样例文件、PDF、报告）都写到仓库根的 `test-out/`，该目录在 `.gitignore` 里。

## 快速开始

```powershell
# 冒烟（不生成 PDF、不需要 Python，适合 CI / 第一次跑）
node test/run-tests.mjs --quick

# 全量（会往 "Microsoft Print to PDF" 打十几份 PDF，落在 test-out/，不出纸）
node test/run-tests.mjs

# 只跑其中几项：--only=<编号,编号>
node test/run-tests.mjs --only=16,26

# MCP 服务冒烟（不需要打印机）
node test/mcp-smoke.mjs
```

退出码：`0` 全部通过（跳过不算失败）、`1` 有失败、`2` 环境不满足（找不到虚拟打印机 / 不是 Windows）。
每次运行都会在 `test-out/report-<时间戳>.txt` 写一份 Markdown 表格报告，控制台同时打印。

### 前置条件

| 条件 | 是否必须 | 说明 |
|---|---|---|
| Windows 10 / 11 | 必须 | 本项目依赖 PowerShell + .NET `PrintDocument`，macOS / Linux 跑不了 |
| Node.js ≥ 18 | 必须 | 与 CLI 一致，零依赖 |
| `Microsoft Print to PDF` | 全量必须 | 系统自带；若被删掉，在「设置 → 打印机和扫描仪」里重新启用 |
| Python 3 + PyMuPDF | PDF 内容校验需要 | 缺了不会失败，相关检查标 `SKIP`（只校验 CLI 自己汇报的页数/字节） |

### 环境变量

| 变量 | 默认 | 作用 |
|---|---|---|
| `PRINTER_TEST_TARGET` | `Microsoft Print to PDF` | 换一个虚拟 PDF 打印机时用。**不要指向真机** |
| `PRINTER_GUARD_QUEUE` | 空 | 设成你自己的打印机名后，每次实际打印前后会检查该队列任务数为 0，用来证明测试没碰真机；不设则跳过 |
| `PYTHON` | `python` | Python 3 命令 |

## 覆盖了什么

`run-tests.mjs` 共 28 项，编号即 `--only=` 用的编号：

**只读 / 参数 / dry-run（15 项，`--quick` 也能跑）**

1. `status --json` 字段完整（版本、白名单、日志目录、支持格式）
2. `printers --json` 安全语义：目标打印机在白名单、恰好 1 台系统默认、Fax 永不放行
3. `printers` 人类可读输出与 JSON 台数一致
4. 参数校验：未知子命令 / 未知参数 / `--file` 裸文本 / 非法字号 / 非法边距 → 退出码 2
5. `--font-size` / `--margin` 生效
6. 打印机不存在 → 退出码 3
7. 拒绝可执行文件 → 退出码 6
8. 拒绝 Fax → 退出码 6（本机没有 Fax 打印机时跳过）
9. 份数保护：9 份无 `--force` 拒绝，`--force` 放行
10. 损坏图片 → 退出码 4
11. `--dry-run` 不落盘、不返回 `outputPdf`
12. `--paper A5 --landscape` 参数生效
13. 未给 `--printer` 时取 config 默认，不取系统默认打印机
14. PATH 解析：`where printer` 命中本仓库 `shim`，`where print` 仍是 `System32\print.exe`（命令名不被遮蔽）
15. 省略 `print` 子命令与显式写法等价

**实际打印到虚拟 PDF 打印机（13 项，需要全量模式）**

16. txt 中文 → PDF：页数、页脚文件名、页码、中文内容、A4 尺寸
17. md → PDF：Markdown 标记（`**`、`](http`）不会漏进纸面
18. png → PDF：1 页 1 图，尺寸 1000×600
19. jpg / jpeg → PDF：各 1 页 1 图
20. 120 行中文长文本自动分页（≥ 2 页）
21. A5 横向实际输出：页宽 > 页高，尺寸落在 A5 范围
22. `text` 子命令：内联中文文本 → 1 页
23. 裸文本自动识别为 `text` 输入
24. `--quiet`：成功只 1 行 `OK`，失败只 1 行 `ERR[码]`
25. 批量 3 个输入（文件 + `text:` + 不存在路径）→ `OK 2/3 (1 failed)`，退出码 2
26. 60 秒去重：同内容第二次 exit 7，`--force` / `--dedupe 0` 可重打
27. `--json` 的 `resultLine` 与 `data.resultLine` 一致
28. Markdown 标题分级 16 / 14 / 12.5pt，列表符号「· 」

## 没覆盖什么

- **PDF / DOCX / XLSX 直印**（v1.2.0）：需要 Office / PyMuPDF 与样例文件，见 `docs/test-checklist.md` 手工核对
- **`--fit-pages`**（v1.3.0）与 5.5pt 下限：与具体文档长度强相关，见 `docs/test-checklist.md`
- **网页打印 `url`**：需要 Edge 与联网，不适合放进默认回归
- **安装 / 卸载脚本**：会改本机 PATH 与目录，属于需要人工确认的操作，见 `docs/install-prompt.md`

## 安全与脱敏

- 测试脚本里没有任何真机型号、用户名、个人绝对路径；所有路径都由 `import.meta.url` 推到仓库根再拼接，
  临时产物一律写 `test-out/`
- 每一次实际打印都经过 `printViaCli()`：断言参数里显式给了 `--printer` 且等于虚拟目标，否则直接抛错；
  同时默认加 `--dedupe=0`，避免用例之间撞去重
- 若设置了 `P1_TEST_MODE`（目标为 `Microsoft Print to PDF` 时测试会自动设置），CLI 本身也会拒绝一切非 PDF 打印机
- 收尾会对比运行前后的系统默认打印机，被外部改动会标 FAIL

## 本机验证记录（2026-12-02）

```
node test/run-tests.mjs --quick   → PASS 15 / FAIL 0 / SKIP 13, exit 0
node test/run-tests.mjs          → PASS 28 / FAIL 0 / SKIP 0, exit 0
node test/mcp-smoke.mjs          → MCP SMOKE: ALL PASS（3 项）, exit 0
```

全量运行的安全自检结果：系统默认打印机未被改动（打印机名称不写进仓库），
未设置 `PRINTER_GUARD_QUEUE` 因此未做真机队列检查。
