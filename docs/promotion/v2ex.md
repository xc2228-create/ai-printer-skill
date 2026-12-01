# V2EX 发帖文案

> 平台调性：技术社区，**反感硬广和标题党**。用「分享创造」节点发自己的作品是允许的，
> 但正文必须给出真实可用的东西、诚实写限制、明确求反馈。不要写「颠覆 / 最强 / 秒杀」。

## 一、节点选择

| 优先级 | 节点 | 理由 |
|---|---|---|
| 首选 | **分享创造** | 自己做的工具，最合适 |
| 备选 | **程序员** | 若分享创造被判定不合适 |
| 不要发 | 问与答 / 交易 / 水深火热 | 与主题不符，容易被当广告 |

## 二、标题（3 选 1，直接复制）

1. `让 AI 一句话就能打印：写了个 Windows 打印技能（CLI + MCP 服务，零运行时依赖）`
2. `AI 帮我打印总是卡在对话框上，于是我做了个 printer 命令`
3. `开源了一个 Windows 打印 CLI + MCP 服务：文件、文字、网页、图片、PDF/Word/Excel`

> 长度都在 V2EX 标题限制内；不要加 emoji、不要加「开源必看」之类。

## 三、正文（直接粘贴）

````markdown
## 背景

我平时让 AI 帮忙打印东西，流程大概是：AI 打开文件 → 找「文件-打印」→ 弹窗选打印机 →
调纸张边距 → 点确定 → 我还得自己去看有没有打出来。整个过程 AI 既不知道有没有成功，
也很容易误打真机、打错份数。

所以我把「打印」做成了一个命令：`printer`。AI 只要执行一条命令，就能查打印机、出纸，
并且拿到一行结果 + 标准退出码，能判断成败。

## 项目是什么

Windows 10/11 上的打印工具，一套代码三种用法：

1. **CLI 命令** `printer` —— 任何能执行命令的 agent 都能用
2. **MCP stdio 服务**（`mcp/printer-mcp.mjs`）—— 暴露 5 个工具：`list_printers`、
   `print_file`、`print_text`、`print_url`、`printer_status`
3. **技能说明** `SKILL.md` —— 给支持技能目录的宿主（DSH / WorkBuddy / Claude Skills 之类）

支持的输入：`.txt` `.md` `.png` `.jpg` `.jpeg` `.pdf` `.docx` `.xlsx`，
一段文字，或者一个 http(s) 网页。

## 30 秒上手

```powershell
git clone https://github.com/xc2228-create/ai-printer-skill.git
cd ai-printer-skill
powershell -NoProfile -ExecutionPolicy Bypass -File .\install.ps1 -AddToPath

# 新开一个 cmd 窗口
printer printers
printer "README.md" --printer "Microsoft Print to PDF"   # 先打 PDF 看效果，不耗纸
```

MCP 客户端（Claude Desktop / Cursor 等）配置示例：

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

## 几个我比较在意的设计

- **不隐式使用系统默认打印机**。要用哪台必须显式写名字，而且在 `config.json` 白名单里；
  默认白名单只有 `Microsoft Print to PDF`，所以装完不能直接误打真机。
- **拒绝可执行文件**（`.exe/.bat/.cmd/.ps1/.msi/.vbs/.scr`）和传真机；>5 份要 `--force`；
  超 50 页默认拒绝。
- **60 秒去重**：同样的内容 60 秒内打第二次直接拒绝（退出码 7），避免 agent 重试导致连打。
- **退出码固定**：0 成功 / 2 参数或目标未达成 / 3 打印机 / 4 渲染 / 5 提交打印 / 6 安全拒绝 / 7 重复打印。
  脚本和 agent 都能判断，不用解析人类输出。
- **`--fit-pages 1`**：用户说「打在一张纸上」，自动缩字号（10.5pt 起，最低 5.5pt）再压行距；
  压不进也不静默——照打但返回退出码 2 并提示，调用方能知道目标没达成。

## 诚实的限制

- **只支持 Windows 10/11**。底层是 Windows 打印子系统（.NET PrintDocument），
  macOS / Linux 用不了，没做伪装。
- **要 Node.js ≥ 18**；PowerShell 5.1 是系统自带的。运行时零 npm 依赖。
- 打网页、打 PDF 需要额外装 **Python 3 + pymupdf**（走 Edge 无头渲染 → 逐页转图）。
- Word / Excel 想「保版面」需要装 Office；不装也能打，走纯解析重排（`--fast`）。
- **不支持 PPTX 直印**，也不做 OCR（扫描件按图片打，文字不可搜索）。
- 不做后台队列 / 定时 / 无人值守打印，只做「你当下要打这一份」。

## 想要什么反馈

- 你在什么场景会用它？现在是怎么绕的？
- 你的打印机 + Windows 版本，有没有打出来位置 / 边距不对的？
- 还缺什么参数？（比如双面、纸盒选择、指定页码范围——这些现在都没有）

项目还很早期，反馈都会看。仓库地址：
https://github.com/xc2228-create/ai-printer-skill
（MIT 协议，不需要任何 key，不联网、没有遥测。）
```

## 四、首评（发布后立刻自己回一条，粘贴这个）

```markdown
补两个实现上的坑，给同样在做 Windows 自动化的朋友避雷：

1. **命令为什么不叫 `print`**：Windows 自带 `C:\Windows\System32\print.exe`，
   而 System32 在合并后的 PATH 里永远排在用户 PATH 前面。早期我叫 `print`，
   结果敲 `print x.txt --printer "..."` 命中的是系统命令，它把 `--printer` 当成文件名，
   **可能真的打到默认打印机**。所以命令名改成 `printer`，旧 shim 直接删了。
2. **所有 .ps1 必须 UTF-8 with BOM**：Windows PowerShell 5.1 读无 BOM 的 UTF-8 会把中文读成乱码，
   排版全崩。CI 里加了 BOM 检查。

另外解释一下为什么默认白名单只有 PDF 打印机：打印是「耗纸、出声、不可撤销」的动作，
默认保守，误操作成本最低。要打真机就在 `config.json` 的 `printers.allow` 里加。
````

## 五、节点与关键词

- 节点：**分享创造**（备选：程序员）
- 正文可自然出现的关键词（不要堆砌）：AI 打印、打印机命令行、静默打印、MCP、Windows 自动化、
  打印 PDF / Word / Excel、无弹窗打印
- 仓库链接只放 1 次（正文结尾），不要每段都放

## 六、发布 / 提交步骤

```text
1. 登录 V2EX，确认账号能发帖（新号可能需要先活跃几天）
2. 点「创作新主题」→ 节点选「分享创造」
3. 标题用「二」里选 1 条
4. 正文粘贴「三」的 markdown（V2EX 支持基础 markdown；代码块用三反引号包住）
5. 预览：确认代码块没乱、链接可点、没有真实打印机型号 / 内网路径
6. 发布后立刻用「四」的内容回一条首评（补充技术细节，不是顶帖）
7. 24 小时内回复所有提问；被质疑「这不就是广告」时，直接说「自己做的工具，想找人试试」，
   不要辩解式营销
8. 不要重复发到多个节点，不要找朋友刷回复（V2EX 会识别）
```

## 七、可能的质疑与回应口径（提前准备）

| 质疑 | 回应 |
|---|---|
| 这不就是广告？ | 自己做的开源工具（MIT），想找真实使用反馈；代码和坑都写在正文里了 |
| 为什么只支持 Windows？ | 底层就是 Windows 打印子系统，硬做跨平台要换 CUPS，工程量不同量级 |
| 为什么还要 Python？ | 只有打网页 / PDF 才需要；打 txt / md / 图片 / Word / Excel 不需要 |
| 为什么不支持 PPTX？ | 建议先转 PDF 或截图；PPTX 直印复杂度和收益不匹配，先不做 |
| 会不会误打真机？ | 默认白名单只有 PDF 打印机，真机必须自己加进白名单并显式写名字 |
