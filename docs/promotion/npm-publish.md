# npm 发布 · 要改什么、包名、命令

> **现状（2026-12-01 复核，写稿期间仓库有变化，以此为准）**：
> - 仓库根**已新增** `package.json`（由「仓库整理」任务产出，**尚未 git 提交**）：
>   `name: ai-printer-skill` / `version: 1.4.0` / `type: module` / `os: ["win32"]` /
>   `engines.node: ">=18"` / bin: `printer`、`ai-printer-skill`、`printer-mcp` / files 白名单 / 无 `dependencies`
> - 两个入口 `src/print-cli.mjs`、`mcp/printer-mcp.mjs` **首行都已带 shebang**（`#!/usr/bin/env node`）
> - 仓库里**已有** `test/run-tests.mjs` 与 `test/mcp-smoke.mjs`（同样未提交）
> - `printer status` 输出 `print-cli 1.4.0`
> - `npm view`：`ai-printer-skill` / `printer-mcp-windows` / `@xc2228-create/printer-skill` 均 **404（未占用）**
> - 运行时零依赖：**不要** 往 `dependencies` 里加东西
>
> 也就是说：**「发不了」的问题已经解决了一半，剩下的是「发之前核对 + 补白名单」**。

---

## 一、包名建议（发布前再用 `npm view` 复核一次）

| 候选包名 | 实测结果 | 建议用途 |
|---|---|---|
| `ai-printer-skill` | 404 未占用 | **推荐**主包（当前 `package.json` 已用这个名字）：与 GitHub 仓库同名，无需 scope |
| `printer-mcp-windows` | 404 未占用 | MCP 专用包（官方 Registry 要求「默认启动即 stdio 服务」，见方案 B） |
| `@xc2228-create/printer-skill` | 404 未占用 | 只有你建了 npm 组织/账号 `xc2228-create` 时才用；scope 与 GitHub 用户名**可以不同** |

复核命令：

```bash
npm view ai-printer-skill version
npm view printer-mcp-windows version
# 404 = 可用；有版本号 = 已被占用，换名
```

> 不要用 `printer` 当包名（太泛、且和 bin 名重复容易混淆）；不要用 `print-skill`（撞 Windows print.exe 的坑）。

---

## 二、方案 A（主路线）：主包 `ai-printer-skill`（CLI）

### A.1 现状核对（package.json 已有，逐项确认，不要重复造）

| 字段 | 当前值 | 判断 / 要做什么 |
|---|---|---|
| `name` / `version` | `ai-printer-skill` / `1.4.0` | ✅ 与仓库、tag 一致即可 |
| `type` | `module` | ✅ 入口都是 `.mjs`，匹配 |
| `bin` | `printer` / `ai-printer-skill` → `src/print-cli.mjs`；`printer-mcp` → `mcp/printer-mcp.mjs` | ✅ 入口带 shebang；仍需在 Windows 实测（见 A.3） |
| `os` | `["win32"]` | ✅ 诚实声明 Windows-only；若 CI 要在 Linux `npm install` 就把它去掉（见 A.2 末） |
| `engines.node` | `>=18` | ✅ |
| `files` | `src/` `mcp/` `shim/` `SKILL.md` `README.md` `LICENSE` `CHANGELOG.md` | ⚠️ 缺安装器与配置样例，见 A.2 |
| `dependencies` | 无 | ✅ 零依赖，保持 |
| `publishConfig` | registry + `access: public` | ✅ |
| `repository` / `bugs` / `homepage` / `license` / `keywords` | 已填 | ✅ |

### A.2 建议补充的字段（目标版，按需取用）

```json
{
  "files": [
    "src/",
    "mcp/",
    "shim/",
    "plugin/",
    "install.ps1",
    "install.cmd",
    "ai-install.ps1",
    "uninstall.ps1",
    "config.example.json",
    "SKILL.md",
    "docs/install-prompt.md",
    "docs/test-checklist.md",
    "README.md",
    "CHANGELOG.md",
    "CONTRIBUTING.md",
    "LICENSE"
  ],
  "scripts": {
    "test": "node test/run-tests.mjs",
    "smoke:mcp": "node test/mcp-smoke.mjs",
    "prepublishOnly": "node --check src/print-cli.mjs && node --check mcp/printer-mcp.mjs"
  }
}
```

为什么建议补：

- 现在 `files` 里没有 `install.ps1` / `config.example.json`：npm 用户拿到包后只有 CLI，没有安装器和配置样例，
  `printer printers` 也只能打 PDF 打印机（默认白名单），体验是「半套」。
  至少把 `config.example.json`、`install.ps1`、`uninstall.ps1`、`docs/install-prompt.md` 加进去。
- `plugin/`（DSH 原生插件）可选；如果不想让包变大可以不收，但要在 README 说明「npm 安装不含插件」。
- `prepublishOnly` 是廉价护栏：语法错就别发出去。

注意事项：

1. **`"os": ["win32"]`**：非 Windows 上 `npm install` 会拒绝/告警——这是诚实做法（本来就是 Windows-only）。
   如果仓库 CI 需要在 Linux 上 `npm install` 做语法检查，就去掉 `os` 字段，改为 README 明示 Windows-only。
2. **`files` 白名单是唯一防线**：绝不能让 `logs/`、`test-out/`、`config.json`、`*.pdf`、`*.bak-*` 进包
   （`config.json` 里可能写了真机名）。
3. 不要写 `dependencies`；Python / Office 这类可选依赖写在 description 与 README 里。
4. 版本号必须和 git tag（`v1.4.0`）一致；发补丁就三处同步改（package.json / CHANGELOG / tag）。

### A.3 bin 现状与 Windows 验证（**不要**新增 `bin/printer.js`）

两个入口首行已经带 `#!/usr/bin/env node`，不需要额外包装文件。发版前在 Windows 上做一次真实验证：

```powershell
# 在仓库根（Windows）
npm i -g .
where printer
printer status        # 期望：print-cli 1.4.0 / platform win32
printer printers
npm uninstall -g ai-printer-skill
```

如果 `where printer` 找不到或执行报错（极少数 npm 版本对 `.mjs` 的 shim 生成有问题），
退路是把 `bin` 指向一个两行的 `bin/printer.js` 包装（`#!/usr/bin/env node` + `import '../src/print-cli.mjs';`），
但**先实测再决定**，不要预先加文件。

### A.4 打包清单核对（发布前必看）

```bash
npm pack --dry-run
# 期望包含：src/ mcp/ shim/ SKILL.md README.md LICENSE CHANGELOG.md（+ 若已补 install.ps1 等）
# 期望不包含：logs/ test-out/ config.json *.pdf *.bak-* node_modules test/（test 可收可不收）
```

---

## 三、方案 B（可选，仅当要上官方 MCP Registry）：MCP 专用包

官方 Registry 的约定是「客户端 `npx -y <包名>` 默认就启动 stdio MCP 服务」。
当前主包有多个 bin：`npx -y ai-printer-skill` 会命中与包同名的 bin → **跑 CLI**，不是 MCP 服务。
所以要么把 MCP 设成默认 bin（会破坏 CLI 语义），要么**单独发一个极薄的 MCP 包**：

```json
{
  "name": "printer-mcp-windows",
  "version": "1.4.0",
  "description": "Windows-only MCP stdio server for printing files, text, URLs, images, PDF, DOCX and XLSX (wrapper around ai-printer-skill).",
  "license": "MIT",
  "bin": { "printer-mcp-windows": "index.js" },
  "files": ["index.js", "README.md", "LICENSE"],
  "engines": { "node": ">=18" },
  "os": ["win32"],
  "dependencies": { "ai-printer-skill": "1.4.0" },
  "publishConfig": { "access": "public" }
}
```

`index.js` 内容（2 行）：

```js
#!/usr/bin/env node
import 'ai-printer-skill/mcp/printer-mcp.mjs';
```

> 这个包只做转发，**不复制**实现；主包更新时它跟着改 version/dependency。
> 不想维护第二个包 → 放弃官方 Registry（路线 A），只发主包 + 社区列表 + 目录站。

---

## 四、发布命令（按顺序，别跳）

```bash
# 0. 确认身份与登录
npm whoami
# 未登录先 npm login

# 1. 本地打包，先看文件清单（关键检查步骤）
npm pack --dry-run

# 2. 真实打包，检查体积与内容
npm pack
tar -tf ai-printer-skill-1.4.0.tgz

# 3. 发布（首次用 --access public）
npm publish --access public
#   开了 2FA 会要求输入一次性验证码

# 4. 验证
npm view ai-printer-skill version
npm view ai-printer-skill dist.tarball
npx -y ai-printer-skill@1.4.0 status      # Windows 上应输出 print-cli 1.4.0 / platform win32

# 5. 方案 B（若做）
cd packages/printer-mcp-windows
npm publish --access public
npx -y printer-mcp-windows                # 应进入 stdio 等 JSON-RPC（Ctrl+C 退出即算启动成功）
```

### 发布后要补的三件事

1. **git tag**：`git tag v1.4.0 && git push origin v1.4.0`（与 npm 版本一致；tag 归仓库整理任务）
2. **GitHub Release**：附上现有 zip 资产，Release 说明加一行 `npm i -g ai-printer-skill`
3. **官方 Registry**：`server.json` 的 `version` 与 `identifier` 对齐后，按 `modelcontextprotocol-servers-PR.md` 路线 A 发布

---

## 五、回滚与翻车处理

| 情况 | 处理 |
|---|---|
| 发错版本（想保留版本号） | 72 小时内 `npm unpublish ai-printer-skill@1.4.0`；超过 72 小时不能 unpublish，只能 `npm deprecate` 并立刻发补丁版 |
| 包里混进 `config.json`（含真机名） | 立即 `npm unpublish`（窗口期内）；清理来源文件并检查 git 历史 |
| `bin` 在 Windows 上不生效 | 先 `npm i -g .` 本地复现；确认 shebang 与 npm 版本，再决定是否加 bin 包装 |
| 非 Windows 用户 `npm i` 报错 | 这是 `"os": ["win32"]` 的预期行为；在 README/描述里说明 |
| 忘记改版本号就发 | `npm publish` 会因版本已存在而失败——这算保护，改版本号再发 |

---

## 六、提交 / 发布步骤（汇总，可直接照做）

```text
1. 仓库整理任务先把 package.json + test/ 提交进 git（本任务不提交）
2. 按 A.2 补 files 白名单（安装器 / 配置样例 / docs）与 scripts.prepublishOnly
3. npm pack --dry-run 逐项核对清单；确认无 logs/ test-out/ config.json *.pdf *.bak-*
4. 确认 .ps1 仍为 UTF-8 with BOM（git diff 里不应出现整文件乱码改动）
5. npm i -g . 本地验证 bin 可用（printer status / printers），再 npm uninstall -g
6. npm login → npm publish --access public（1.4.0 首次）
7. npm view 验证版本；npx -y ai-printer-skill@1.4.0 status 冒烟
8. git tag v1.4.0 + GitHub Release 补 npm 安装说明
9.（可选）发 printer-mcp-windows → 再发官方 MCP Registry（顺序不能反）
```
