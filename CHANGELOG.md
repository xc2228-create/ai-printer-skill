# 更新日志

本文件记录 `ai-printer-skill` 的全部版本变更，格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，
版本号遵循语义化版本。日期为北京时间，取该版本首次提交 / 发布的时间。

> 历史说明：v1.0 – v1.3.0 的条目在开源整理（v1.3.1）时没有随仓库带出来，本文件第一版只补到了 v1.1.0。
> 现在按当时的提交记录与验收记录补齐，只写实际发生过的事，没有回填不确定的内容。

## [未发布]

### 新增

- `test/` 公开回归套件（从内部自测脚本收敛、脱敏后入库）：`test/run-tests.mjs`、`test/mcp-smoke.mjs`、
  `test/README.md`。全部只使用虚拟打印机，不消耗纸张、不碰系统默认打印机
- CHANGELOG 补齐 v1.0 起的全部版本条目

### 修复

- 仓库此前没有测试可跑：外面的人改了代码只能靠 `--dry-run` 手点

## [1.4.0] - 2026-11-26

### 新增

- **一步同步安装到 AI 宿主**：`install.ps1 -WithDsh -DshHome <dir>` / `-WithWorkBuddy -WorkBuddyHome <dir>`
  - `-WithDsh`：插件（工具）+ 技能说明（`<DshHome>\skills\printer\SKILL.md`）一起装，
    修「工具列表里有 `printer_*`、技能列表里没有」
  - `-WithWorkBuddy`：安装技能说明并往 `<WorkBuddyHome>\mcp.json` 注册 `printer`（stdio，指向自带的
    `mcp/printer-mcp.mjs`）
  - 两者都**幂等**：重复执行只更新有变化的文件；改 `cordis.patch.yml` / `mcp.json` 前备份为 `.bak-<时间戳>`
  - `-DryRun` 可先预览会写哪些文件；`ai-install.ps1` 同步透传 `-WithWorkBuddy` / `-WorkBuddyHome`
- 发布首个 GitHub Release：`v1.4.0`，资产 `ai-printer-skill-1.4.0.zip`
- README 增加 Releases 下载入口与下载量徽章

### 修复

- `--fit-pages` 未达成目标页数时返回**退出码 2**（输出 `WARN[2] ... 没压进 N 页`），不再静默当成功

## [1.3.4] - 2026-11-26

### 修复

- `-WithDsh` 同时把 `SKILL.md` 装到 `<DshHome>\skills\printer`（之前只装插件，宿主技能列表看不到）

## [1.3.3] - 2026-11-25

### 修复

- 网页打印前自动清理 `_tmp/url-*` 下**超过 30 分钟**的残留 Chrome profile（进程占用导致的删除失败，
  不让它无限堆积）

## [1.3.2] - 2026-11-25

### 修复

- `--fit-pages` 未达成目标页数时：照样打印，但输出 `WARN[2]` 并返回**退出码 2**，
  单条和批量汇总都覆盖（批量取第一个失败码）

## [1.3.1] - 2026-11-25

### 新增

- **首个开源发布**：补 LICENSE（MIT）、CONTRIBUTING、CHANGELOG、GitHub Actions CI、`.gitignore`、`docs/`
- 仓库脱敏：默认白名单只保留 `Microsoft Print to PDF`，真机型号改占位符，版权署名改为项目作者，
  文档里的绝对路径示例改环境变量；公开仓库的历史压成一条提交

## [1.3.0] - 2026-11-25

### 新增

- **`--fit-pages <n>`**：自动缩字号（10.5pt → … → **5.5pt 硬下限**）+ 压行距（1.5 → 1.25 → 1.05），
  把内容压进指定页数。把「打一页」从「反复试 9 次字号、约 90 秒」变成「一次调用约 5.3 秒」
- SKILL.md 增加规则：用户说「打一页」就直接 `--fit-pages 1`，不要反复试字号

## [1.2.1] - 2026-11-24

### 新增

- **`--fast`**（等价环境变量 `PRINTER_NO_COM=1`）：Word / Excel 跳过 Office COM，走纯解析，
  同类文档耗时从约 9 秒降到约 3.3 秒（版面由内容重排，不保原版式）

## [1.2.0] - 2026-11-24

### 新增

- **PDF / DOCX / XLSX 直印**
  - PDF：逐页 **200dpi** 渲染后按图片打印，保留原版面
  - DOCX：优先 Word COM 转 PDF；没有 Office 时回落 python-docx 纯解析
  - XLSX：只打**第一张工作表**（Excel COM 或 openpyxl），多表会提示
- **>50 页默认拒绝**（`--force` 可越），避免误打几百页
- 回归 34/34 通过

## [1.1.1] - 2026-11-24

### 新增

- **MCP stdio 服务** `mcp/printer-mcp.mjs`（零依赖，换行分隔 JSON-RPC）：
  `list_printers` / `print_file` / `print_text` / `print_url` / `printer_status` 五个工具
- **DSH 插件** `plugin/@local/printer`：`printer_list` / `printer_print` / `printer_status` / `printer_text`
- **WorkBuddy 技能 + MCP 注册**，SKILL frontmatter 与其 `mcp.json` 对齐
- SKILL.md 改为「默认直接打、不先演练」，减少多余的 dry-run 汇报

## [1.1.0] - 2026-11-24

### 新增

- **即时打印输入**：`printer text "..."`（纯文本）、`printer url <http(s)>`
  （Edge 无头 `--print-to-pdf` → PyMuPDF 200dpi 逐页 PNG → 图片打印；缺少 Python 3 / PyMuPDF 时退出码 4）
- **`-q / --quiet`**：成功只回一行 `OK 1p 3.2s -> <打印机>`，失败一行 `ERR[码] ...`
- **`--json`**：机器可读信封，新增 `resultLine` 字段，便于 agent 直接取结论
- **批量**：一次多个输入（`text:` / `url:` 前缀 + 路径），顺序执行、遇错不中断，汇总 `OK 2/3 (1 failed)`，
  退出码取第一个失败码
- **去重 / 防重打**：`sha256(渲染内容)+printer+copies+paper+landscape`，60 秒内重复 → 退出码 **7**；
  `--force` 跳过、`--dedupe <秒>` 可调（0 关闭）；状态存 `logs/.dedupe.json`（原子写），dry-run 不参与
- **版式规则**：微软雅黑 10.5pt、行距 1.5、边距 20mm；Markdown 一/二/三级标题 16 / 14 / 12.5pt、
  列表加「· 」；图片等比居中且不放大超过原尺寸；页脚 `文件名 · 第 x/y 页`

## [1.0.1] - 2026-11-23

### 修复

- **入口改名**：`shim\print.cmd` → `shim\printer.cmd`。`print` 是 Windows 自带命令，
  `System32` 在 PATH 上永远排在用户路径前面，旧入口从未被命中，而且会把 `--printer`、`--dry-run`
  当文件名传给系统命令（**可能真的打到默认打印机**）。安装器遇到旧 `print.cmd` 会改名清走
- **子命令可省略**：`printer <文件> --printer "..."` 与 `printer print <文件> --printer "..."` 等价
  （旧文档少了这一层，照抄会 `ERROR[2]: unknown command`）
- **安装器不再自我欺骗**：验证改为按命令名经 PATH 解析（不再用绝对路径绕过遮蔽），
  一键安装器新增 `verify-path` 与 `verify-no-print-shadow` 两步

## [1.0.0] - 2026-11-23

首个可用版本（内部 P1）。

### 新增

- **零依赖 Node CLI 内核**：子命令 `printers` / `print` / `status`（`print` 可省略）
- 支持 `.txt` / `.md` / `.png` / `.jpg` / `.jpeg`；渲染与提交走 PowerShell + .NET `PrintDocument`
- **安全基线**：必须显式指定 `--printer`，**从不隐式使用系统默认打印机**；默认白名单只有
  `Microsoft Print to PDF`；拒绝 `.exe/.bat/.cmd/.ps1/.msi/.vbs/.scr` 与 Fax；份数上限 5（`--force` 到 50）
- **标准退出码**：`0` 成功 / `2` 参数错误或目标未达成 / `3` 打印机 / `4` 渲染 / `5` 打印 /
  `6` 安全拒绝 / `7` 重复打印
- 安装 / 卸载脚本：`install.ps1`、`install.cmd`（结束停住等回车，不闪退）、`uninstall.ps1`、`ai-install.ps1`
- 9 项必测 + 4 项附加全部通过（只打 `Microsoft Print to PDF`）

---

## 附：git tag 方案（维护者说明，**尚未执行**）

现状：本地仓库 `git tag -l` 为**空**，版本只体现在源码 `CLI_VERSION`、本 CHANGELOG 和 GitHub Release 标题上。
建议从 v1.4.0 起补 tag，之后每次发布打一个。

### 建议命令（在发布提交上执行，不 push）

```powershell
# 1) 确认要打 tag 的提交：v1.4.0 功能提交 d28a5fa，其后的 f10104c 只是 README
git -C <repo> log --oneline -n 3

# 2) 打附注 tag（推荐；信息里写发布日期与发布资产）
git -C <repo> tag -a v1.4.0 d28a5fa -m "v1.4.0 (2026-11-26): one-step install to DSH / WorkBuddy; asset ai-printer-skill-1.4.0.zip"

# 3) 只读核对
git -C <repo> tag -n99
git -C <repo> show v1.4.0 --stat --no-patch
```

### 规则建议

| 项 | 建议 |
|---|---|
| tag 名 | `v<major>.<minor>.<patch>`，与 `src/print-cli.mjs` 的 `CLI_VERSION`、Release 标题三者一致 |
| 打在哪 | 打在该版本的**功能提交**上；之后的纯文档提交不追打，留给下一个版本 |
| 类型 | 附注 tag（`-a`），带发布说明；不要用轻量 tag |
| 历史补打 | v1.3.1 起是开源线，可补 `v1.3.1` → `38ebb28`、`v1.3.2` → `1b51445`、`v1.3.3` → `6511c62`、`v1.3.4` → `7ebd428`；v1.0 – v1.3.0 的提交不在公开历史里，**不要补** |
| push | 由发布负责人执行：`git push origin v1.4.0`（本文件只给方案，不实际打 tag、不 push） |

> 打 tag 属于对外可见的发布动作，按仓库流程由发布负责人在确认提交内容后执行。
