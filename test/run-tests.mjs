#!/usr/bin/env node
/**
 * ai-printer-skill 回归测试（公开版）
 *
 * 从内部 31 项自测收敛而来：去掉机器相关的硬编码（打印机台数、真机队列名、
 * 内部模块路径），改为「环境变量 + 能力探测」，只使用虚拟 PDF 打印机，不消耗纸张。
 *
 * 用法：
 *   node test/run-tests.mjs               全量（需要 Windows + 虚拟 PDF 打印机；PDF 校验需要 Python 3 + PyMuPDF）
 *   node test/run-tests.mjs --quick       冒烟：只做 dry-run / 参数校验 / 退出码，不生成 PDF（CI 友好）
 *   node test/run-tests.mjs --only=1,5    只跑指定编号的检查
 *
 * 环境变量：
 *   PRINTER_TEST_TARGET   打印目标，必须是虚拟 PDF 打印机，默认 "Microsoft Print to PDF"
 *   PRINTER_GUARD_QUEUE   可选：你自己的真机队列名。设置后会在每次真实打印前后检查该队列任务数为 0
 *                         （用来证明测试全程没有向真机提交任务）。不设置则跳过这项检查
 *   PYTHON                Python 3 命令，默认 "python"；PDF 内容校验用 PyMuPDF
 *
 * 退出码：0 全部通过（跳过不算失败）；1 有失败；2 环境不满足（找不到虚拟打印机 / 平台不对）
 *
 * 说明：本套件覆盖 v1.1.0 起的 26 项核心回归，并补了字体/边距与 resultLine 两项。
 * PDF / DOCX / XLSX 直印与 --fit-pages 的专项回归需要 Office 与样例生成脚本，不在本套件内，
 * 见 docs/test-checklist.md 手工核对。
 */

import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const CLI = path.join(ROOT, 'src', 'print-cli.mjs');
const TEST_OUT = path.join(ROOT, 'test-out');

const ARGS = process.argv.slice(2);
const QUICK = ARGS.includes('--quick');
const ONLY = (() => {
  const hit = ARGS.filter((a) => a.indexOf('--only=') === 0)[0];
  if (!hit) return null;
  const set = new Set();
  for (const part of hit.slice('--only='.length).split(',')) {
    const n = Number(part.trim());
    if (Number.isInteger(n) && n > 0) set.add(n);
  }
  return set;
})();

const TARGET = String(process.env.PRINTER_TEST_TARGET || 'Microsoft Print to PDF').trim();
const GUARD = String(process.env.PRINTER_GUARD_QUEUE || '').trim();
const PYTHON = String(process.env.PYTHON || 'python').trim();
const TEST_MODE = /^microsoft print to pdf$/i.test(TARGET);
const PS_EXE = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'powershell.exe');

const TARGET_RE = new RegExp(TARGET.replace(/[.*+?^$()|[\]\\]/g, '\\$&'), 'i');

function pad(n, width) {
  return String(n).padStart(width === undefined ? 2 : width, '0');
}

function stamp(date) {
  const d = date || new Date();
  return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' +
    pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds());
}

const RUN_ID = stamp();
const RUN_DIR = path.join(TEST_OUT, 'run-' + RUN_ID);
const ASSET_DIR = path.join(TEST_OUT, 'assets');

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

class Skip extends Error {}

function skip(reason) {
  throw new Skip(reason);
}

function compact(text) {
  return String(text).replace(/\s+/g, '');
}

function countFiles(dir) {
  let count = 0;
  if (!fs.existsSync(dir)) return 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    count += entry.isDirectory() ? countFiles(path.join(dir, entry.name)) : 1;
  }
  return count;
}

function cliEnv(extra) {
  const env = Object.assign({}, process.env, {
    PYTHONIOENCODING: 'utf-8',
    PYTHONWARNINGS: 'ignore',
  });
  if (TEST_MODE) env.P1_TEST_MODE = '1';
  else delete env.P1_TEST_MODE;
  return Object.assign(env, extra || {});
}

function runCli(args, extraEnv) {
  const result = spawnSync(process.execPath, [CLI].concat(args), {
    cwd: ROOT,
    env: cliEnv(extraEnv),
    encoding: 'utf8',
    windowsHide: true,
    timeout: 180000,
    maxBuffer: 16 * 1024 * 1024,
  });
  let json = null;
  try {
    json = JSON.parse(String(result.stdout || '').trim());
  } catch (error) {
    json = null;
  }
  return {
    code: result.status,
    stdout: String(result.stdout || ''),
    stderr: String(result.stderr || ''),
    json: json,
    error: result.error || null,
  };
}

// 模拟新开的命令行窗口：把 shim 目录前置到 PATH，再按命令名解析（不写绝对路径）。
// PATH 里 System32 仍然在前面，所以这同时验证 print 不会被本项目的 shim 遮蔽。
function runShimCmd(line) {
  const full = 'set "PATH=' + path.join(ROOT, 'shim') + ';%PATH%" && ' + line;
  const result = spawnSync('cmd.exe', ['/d', '/s', '/c', '"' + full + '"'], {
    cwd: ROOT,
    encoding: null,
    windowsHide: true,
    windowsVerbatimArguments: true,
    timeout: 180000,
    maxBuffer: 16 * 1024 * 1024,
  });
  const out = result.stdout || Buffer.alloc(0);
  const err = result.stderr || Buffer.alloc(0);
  return {
    code: result.status,
    stdout: out.toString('utf8'),
    gbk: new TextDecoder('gbk').decode(out),
    stderr: err.toString('utf8') + new TextDecoder('gbk').decode(err),
    error: result.error || null,
  };
}

function runPowerShell(script) {
  const encoded = Buffer.from(script, 'utf16le').toString('base64');
  return spawnSync(PS_EXE, [
    '-NoLogo', '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', encoded,
  ], {
    encoding: 'utf8',
    windowsHide: true,
    timeout: 60000,
    maxBuffer: 8 * 1024 * 1024,
  });
}

// 安全快照：系统默认打印机 +（可选）真机队列任务数。
// 默认打印机只读，不修改；队列检查用于证明测试没有往真机提交任务。
function snapshot(label) {
  const guardName = GUARD.replace(/'/g, "''");
  let script = "[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)\n";
  script += "$ErrorActionPreference = 'Stop'\n";
  script += "$def = (Get-CimInstance Win32_Printer | Where-Object { $_.Default } | Select-Object -First 1 -ExpandProperty Name)\n";
  if (GUARD) {
    script += "$guard = @(Get-PrintJob -PrinterName '" + guardName + "' -ErrorAction SilentlyContinue).Count\n";
  } else {
    script += "$guard = -1\n";
  }
  script += '[pscustomobject]@{ default = $def; guard = $guard } | ConvertTo-Json -Compress';
  const result = runPowerShell(script);
  if (result.status !== 0) {
    throw new Error('安全快照失败（' + label + '）：' + String(result.stderr || result.error));
  }
  try {
    const parsed = JSON.parse(String(result.stdout || '').trim());
    return { default: parsed.default || null, guard: Number(parsed.guard) };
  } catch (error) {
    throw new Error('无法解析安全快照（' + label + '）：' + String(result.stdout));
  }
}

function guardCheck(label) {
  if (!GUARD) return null;
  const snap = snapshot(label);
  assert(snap.guard === 0, '真机队列不干净（' + label + '）：队列任务数=' + snap.guard + '，打印机=' + GUARD);
  return snap;
}

function printerRowCount(text) {
  return String(text).split(/\r?\n/)
    .filter((line) => /\S/.test(line) && !/^(NAME|config:|whitelist:|\*)/.test(line.trim()))
    .length;
}

// 实际打印的统一入口：强制显式 --printer 且只能是虚拟目标；默认关去重（去重另有专项用例）。
function printViaCli(args, label, extraEnv) {
  const at = args.indexOf('--printer');
  assert(at >= 0, '安全约束：实际打印必须显式 --printer（' + label + '）');
  assert(String(args[at + 1]).toLowerCase() === TARGET.toLowerCase(),
    '安全约束：实际打印只允许 ' + TARGET + '（' + label + '）');
  const hasDedupe = args.some((a) => a === '--dedupe' || a.indexOf('--dedupe=') === 0);
  const finalArgs = hasDedupe ? args : args.concat(['--dedupe=0']);
  guardCheck('before ' + label);
  const result = runCli(finalArgs, extraEnv);
  guardCheck('after ' + label);
  return result;
}

function expectCode(result, expected, label) {
  if (result.error) throw new Error(label + '：进程启动失败 ' + result.error.message);
  if (result.code !== expected) {
    throw new Error(label + '：退出码 ' + result.code + '，期望 ' + expected +
      '；stdout=' + result.stdout.trim().slice(0, 300) + '；stderr=' + result.stderr.trim().slice(0, 300));
  }
  if (!result.json) throw new Error(label + '：输出不是 JSON');
  if (expected === 0) {
    assert(result.json.ok === true, label + '：ok 不是 true');
    return result.json.data;
  }
  assert(result.json.ok === false, label + '：ok 不是 false');
  assert(result.json.error && result.json.error.code === expected, label + '：error.code 不匹配');
  return result.json;
}

const PY_VERIFY_SCRIPT = [
  'import sys, json',
  'try:',
  '    import pymupdf as fitz',
  'except ImportError:',
  '    import fitz',
  'doc = fitz.open(sys.argv[1])',
  "text = ''.join(page.get_text() for page in doc)",
  'sizes = []',
  'font_sizes = set()',
  'for page in doc:',
  "    sizes.append({'width': round(page.rect.width, 2), 'height': round(page.rect.height, 2), 'images': len(page.get_images(full=True))})",
  '    for block in page.get_text("dict")["blocks"]:',
  '        if block.get("type") != 0:',
  '            continue',
  '        for line in block.get("lines", []):',
  '            for span in line.get("spans", []):',
  '                font_sizes.add(round(span.get("size", 0), 1))',
  'print(json.dumps({"pages": doc.page_count, "chars": len(text), "text": text, "sizes": sizes, ' +
    '"images": sum(s["images"] for s in sizes), "fontSizes": sorted(font_sizes)}, ensure_ascii=False))',
].join('\n');

let PY_STATE = null;

function pythonState() {
  if (PY_STATE) return PY_STATE;
  const probe = spawnSync(PYTHON, ['-c', 'try:\n import pymupdf\nexcept ImportError:\n import fitz\nprint("ok")'], {
    encoding: 'utf8', windowsHide: true, timeout: 60000,
  });
  if (probe.status !== 0) {
    PY_STATE = { ok: false, reason: '没有可用的 Python 3 + PyMuPDF（PYTHON=' + PYTHON + '），PDF 内容校验类检查跳过' };
  } else {
    PY_STATE = { ok: true, reason: '' };
  }
  return PY_STATE;
}

function verifyPdf(file) {
  const py = pythonState();
  if (!py.ok) skip(py.reason);
  const result = spawnSync(PYTHON, ['-c', PY_VERIFY_SCRIPT, file], {
    encoding: 'utf8', windowsHide: true, timeout: 120000, maxBuffer: 16 * 1024 * 1024,
    env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8', PYTHONWARNINGS: 'ignore' }),
  });
  if (result.status !== 0) {
    throw new Error('PyMuPDF 校验失败：' + file + ' :: ' + String(result.stderr || result.error).slice(0, 400));
  }
  try {
    return JSON.parse(String(result.stdout || '').trim());
  } catch (error) {
    throw new Error('无法解析 PyMuPDF 输出：' + String(result.stdout).slice(0, 400));
  }
}

function checkA4(info, label) {
  assert(info.sizes.length >= 1, label + '：没有页面尺寸');
  const size = info.sizes[0];
  assert(size.width > 590 && size.width < 600, label + '：页宽不是 A4（' + size.width + '）');
  assert(size.height > 835 && size.height < 850, label + '：页高不是 A4（' + size.height + '）');
}

function padTable(rows) {
  const widths = [];
  for (const row of rows) {
    for (let i = 0; i < row.length; i += 1) {
      widths[i] = Math.max(widths[i] || 0, String(row[i]).length);
    }
  }
  const lines = [];
  for (let r = 0; r < rows.length; r += 1) {
    lines.push('| ' + rows[r].map((cell, i) => String(cell).padEnd(widths[i])).join(' | ') + ' |');
    if (r === 0) lines.push('| ' + widths.map((w) => '-'.repeat(w)).join(' | ') + ' |');
  }
  return lines.join('\n');
}

const results = [];
const RUN_STATE = { baseline: null, target: null, systemDefault: null, printers: [] };

function record(id, name, status, evidence, ms) {
  results.push({ id: id, name: name, status: status, evidence: String(evidence || ''), ms: ms });
  const tag = status === 'pass' ? '[PASS]' : (status === 'skip' ? '[SKIP]' : '[FAIL]');
  console.log(tag + ' ' + id + ' ' + name + ' :: ' + evidence);
}

const CAPS = { print: false, python: false, image: false };

function runTest(id, name, needs, fn) {
  if (ONLY && !ONLY.has(id)) return;
  let missing = null;
  for (const need of needs) {
    if (!CAPS[need]) { missing = need; break; }
  }
  if (missing) {
    const reasons = {
      print: QUICK ? '--quick 模式不生成 PDF / 不打印' : '缺少打印能力',
      python: pythonState().reason || '缺少 Python 3 + PyMuPDF',
      image: '无法生成本地图片样例（PowerShell System.Drawing 失败）',
    };
    record(id, name, 'skip', reasons[missing] || ('跳过：缺少 ' + missing), 0);
    return;
  }
  const started = Date.now();
  try {
    const evidence = fn();
    record(id, name, 'pass', evidence, Date.now() - started);
  } catch (error) {
    if (error instanceof Skip) {
      record(id, name, 'skip', error.message, Date.now() - started);
      return;
    }
    record(id, name, 'fail', (error && error.message ? error.message : String(error)), Date.now() - started);
  }
}

function ensureAsset(name, content) {
  ensureDir(ASSET_DIR);
  const file = path.join(ASSET_DIR, name);
  if (!fs.existsSync(file)) fs.writeFileSync(file, content, 'utf8');
  return file;
}

const IMAGE_SCRIPT_TEMPLATE = [
  'Add-Type -AssemblyName System.Drawing',
  "$ErrorActionPreference = 'Stop'",
  "$png = '__PNG__'",
  "$jpg = '__JPG__'",
  '$bmp = $null; $g = $null; $brush = $null; $font = $null',
  'try {',
  '  $bmp = New-Object System.Drawing.Bitmap 1000,600',
  '  $g = [System.Drawing.Graphics]::FromImage($bmp)',
  '  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias',
  '  $g.Clear([System.Drawing.Color]::White)',
  '  $brush = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(30,80,160))',
  '  $g.FillRectangle($brush, 40, 40, 920, 520)',
  "  $font = New-Object System.Drawing.Font('Arial', 48, [System.Drawing.FontStyle]::Bold)",
  "  $g.DrawString('TEST IMAGE 1000x600', $font, [System.Drawing.Brushes]::White, 70, 260)",
  '  if (-not (Test-Path -LiteralPath $png)) { $bmp.Save($png, [System.Drawing.Imaging.ImageFormat]::Png) }',
  '  if (-not (Test-Path -LiteralPath $jpg)) { $bmp.Save($jpg, [System.Drawing.Imaging.ImageFormat]::Jpeg) }',
  '} finally {',
  '  if ($null -ne $g) { $g.Dispose() }',
  '  if ($null -ne $bmp) { $bmp.Dispose() }',
  '  if ($null -ne $brush) { $brush.Dispose() }',
  '  if ($null -ne $font) { $font.Dispose() }',
  '}',
].join('\n');

function ensureImageAssets() {
  ensureDir(ASSET_DIR);
  const png = path.join(ASSET_DIR, 'sample-image.png');
  const jpg = path.join(ASSET_DIR, 'sample-image.jpg');
  const jpeg = path.join(ASSET_DIR, 'sample-image.jpeg');
  if (!fs.existsSync(png) || !fs.existsSync(jpg)) {
    const script = IMAGE_SCRIPT_TEMPLATE
      .split('__PNG__').join(png.replace(/'/g, "''"))
      .split('__JPG__').join(jpg.replace(/'/g, "''"));
    runPowerShell(script);
  }
  if (fs.existsSync(jpg) && !fs.existsSync(jpeg)) fs.copyFileSync(jpg, jpeg);
  const ok = fs.existsSync(png) && fs.existsSync(jpg) && fs.existsSync(jpeg);
  return { ok: ok, png: png, jpg: jpg, jpeg: jpeg };
}

function preflight() {
  if (process.platform !== 'win32') {
    throw new Error('本项目只支持 Windows（依赖 PowerShell + .NET PrintDocument）');
  }
  if (!fs.existsSync(CLI)) throw new Error('找不到 CLI：' + CLI);
  const res = runCli(['printers', '--json']);
  if (res.code !== 0 || !res.json || res.json.ok !== true) {
    throw new Error('printers --json 失败：' + res.stdout.slice(0, 300) + res.stderr.slice(0, 300));
  }
  const data = res.json.data;
  RUN_STATE.printers = data.printers;
  RUN_STATE.systemDefault = data.defaultPrinter;
  const target = data.printers.filter((p) => String(p.name).toLowerCase() === TARGET.toLowerCase())[0];
  if (!target) {
    throw new Error('本机没有打印机 "' + TARGET + '"。Windows 10/11 请在「设置 → 打印机和扫描仪」里启用 ' +
      'Microsoft Print to PDF，或用 PRINTER_TEST_TARGET 指定一台虚拟 PDF 打印机。');
  }
  if (!target.whitelisted) {
    throw new Error('打印机 "' + TARGET + '" 不在 config 白名单里：删掉 config.json 用内置默认，' +
      '或把它加进 printers.allow。');
  }
  RUN_STATE.target = target;
}

function main() {
  ensureDir(TEST_OUT);
  ensureDir(RUN_DIR);
  ensureDir(ASSET_DIR);
  preflight();

  CAPS.print = !QUICK;
  CAPS.python = !QUICK && pythonState().ok;
  const images = QUICK ? { ok: false } : ensureImageAssets();
  CAPS.image = !QUICK && images.ok;

  const chineseTxt = ensureAsset('sample-chinese.txt',
    '打印机插件回归测试\n中文打印正常：你好，世界。\n第二行：ABCDEFG 12345\n');
  const sampleMd = ensureAsset('sample.md',
    '# 打印机测试文档\n\n这是 **Markdown** 文档，包含 [链接](https://example.com)。\n\n' +
    '## 二级标题\n\n- 列表项一\n- 列表项二\n- 列表项三\n\n> 引用内容：中文打印应正常。\n');
  let longText = '';
  for (let i = 1; i <= 120; i += 1) longText += '第 ' + i + ' 行：这是用于验证自动分页的中文长文本内容。\n';
  const longTxt = ensureAsset('sample-long-120.txt', longText);
  const corruptPng = ensureAsset('sample-corrupt.png', 'this is not a png file');
  const missingFile = path.join(ASSET_DIR, 'sample-missing-file.txt');
  if (fs.existsSync(missingFile)) fs.unlinkSync(missingFile);

  RUN_STATE.baseline = snapshot('suite-start');

  console.log('');
  console.log('== ai-printer-skill 回归测试 ==');
  console.log('仓库     : ' + ROOT);
  console.log('Node     : ' + process.version);
  console.log('目标打印机: ' + TARGET + (TEST_MODE ? '（P1_TEST_MODE=1 强制只允许它）' : ''));
  console.log('真机队列  : ' + (GUARD ? GUARD + '（前后检查任务数为 0）' : '未设置 PRINTER_GUARD_QUEUE，跳过队列检查'));
  console.log('系统默认  : ' + RUN_STATE.systemDefault + '（只读，不会被改动）');
  console.log('模式     : ' + (QUICK ? '--quick 冒烟（不生成 PDF）' : '全量'));
  console.log('输出目录  : ' + RUN_DIR);
  console.log('');

  // ---------- 基础：只读 / 参数 / dry-run，不需要出纸 ----------

  runTest(1, 'status --json 字段完整（版本/白名单/日志目录）', [], () => {
    const d = expectCode(runCli(['status', '--json']), 0, 'status');
    assert(/^\d+\.\d+\.\d+$/.test(String(d.version)), 'version 不是 x.y.z：' + d.version);
    assert(d.whitelist.some((n) => String(n).toLowerCase() === TARGET.toLowerCase()), '白名单里没有 ' + TARGET);
    assert(String(d.configPath).toLowerCase().endsWith('config.json'), 'configPath 异常：' + d.configPath);
    assert(String(d.logDir).toLowerCase().endsWith('logs'), 'logDir 异常：' + d.logDir);
    assert(d.supportedFormats.indexOf('.txt') >= 0 && d.supportedFormats.indexOf('.pdf') >= 0, '支持格式列表不完整');
    return 'v' + d.version + '; whitelist=' + d.whitelist.length + '; formats=' + d.supportedFormats.length;
  });

  runTest(2, 'printers --json 安全语义（目标在白名单、恰好 1 台默认、Fax 被拒）', [], () => {
    const d = expectCode(runCli(['printers', '--json']), 0, 'printers');
    const list = d.printers;
    assert(list.length >= 1, '没有枚举到任何打印机');
    const target = list.filter((p) => String(p.name).toLowerCase() === TARGET.toLowerCase())[0];
    assert(target && target.whitelisted === true, '目标打印机不在白名单');
    const defaults = list.filter((p) => p.default);
    assert(defaults.length === 1, '期望恰好 1 台系统默认打印机，实际 ' + defaults.length);
    assert(String(d.defaultPrinter).toLowerCase() === String(defaults[0].name).toLowerCase(),
      'default 标记与 defaultPrinter 不一致');
    const allow = d.whitelist.map((n) => String(n).toLowerCase());
    for (const p of list) {
      if (p.whitelisted) assert(allow.indexOf(String(p.name).toLowerCase()) >= 0, '白名单标记与 allow 不一致：' + p.name);
    }
    const fax = list.filter((p) => /fax/i.test(String(p.name)))[0];
    if (fax) assert(fax.whitelisted === false, 'Fax 打印机不应在白名单里');
    return list.length + ' 台；default=' + defaults[0].name + '; fax=' + (fax ? '拒绝' : '本机没有');
  });

  runTest(3, 'printers 人类可读输出与 JSON 台数一致', [], () => {
    const json = expectCode(runCli(['printers', '--json']), 0, 'printers json');
    const text = runCli(['printers']);
    assert(text.code === 0, 'printers 退出码 ' + text.code + '：' + text.stderr);
    const rows = printerRowCount(text.stdout);
    assert(rows === json.printers.length, '文本行数 ' + rows + ' != JSON 台数 ' + json.printers.length);
    assert(text.stdout.indexOf(TARGET) >= 0, '文本输出里没有目标打印机');
    return rows + ' 行 == ' + json.printers.length + ' 台';
  });

  runTest(4, '参数校验：未知子命令/未知参数/--file/非法字号/非法边距都 exit 2', [], () => {
    const bogusCommand = runCli(['--bogus']);
    assert(bogusCommand.code === 2, 'printer --bogus 退出码 ' + bogusCommand.code + '（期望 2）');
    const bogusOption = runCli(['print', chineseTxt, '--printer', TARGET, '--dry-run', '--bogus']);
    assert(bogusOption.code === 2, '未知参数退出码 ' + bogusOption.code + '（期望 2）');
    assert(/unknown option/i.test(bogusOption.stderr + bogusOption.stdout), '未知参数没有报 unknown option');
    const forcedFile = runCli(['--file', '一段没有文件的文字', '--printer', TARGET, '--dry-run', '--json']);
    assert(forcedFile.code === 2, '--file 裸文本退出码 ' + forcedFile.code + '（期望 2）');
    const badFont = runCli(['print', chineseTxt, '--printer', TARGET, '--font-size', '100', '--dry-run', '--json']);
    assert(badFont.code === 2, '非法字号退出码 ' + badFont.code + '（期望 2）');
    const badMargin = runCli(['print', chineseTxt, '--printer', TARGET, '--margin', '80', '--dry-run', '--json']);
    assert(badMargin.code === 2, '非法边距退出码 ' + badMargin.code + '（期望 2）');
    return 'bogus=2, option=2, file=2, font=2, margin=2';
  });

  runTest(5, '--font-size / --margin 生效（dry-run 回显）', [], () => {
    const d = expectCode(runCli(['print', chineseTxt, '--printer', TARGET, '--font-size', '14', '--margin', '30',
      '--dry-run', '--json', '--dedupe=0']), 0, 'font/margin');
    assert(d.fontSize === 14, 'fontSize 未生效：' + d.fontSize);
    assert(d.marginMm === 30, 'marginMm 未生效：' + d.marginMm);
    return 'fontSize=14, margin=30mm';
  });

  runTest(6, '打印机不存在 → 退出码 3', [], () => {
    const res = runCli(['print', chineseTxt, '--printer', 'No Such Printer For Test', '--dry-run', '--json']);
    expectCode(res, 3, 'missing printer');
    return 'exit 3: ' + res.json.error.message.slice(0, 60);
  });

  runTest(7, '拒绝可执行文件 → 退出码 6', [], () => {
    const exe = path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'notepad.exe');
    const res = runCli(['print', exe, '--printer', TARGET, '--dry-run', '--json']);
    expectCode(res, 6, 'exe reject');
    return 'exit 6（.exe 被安全规则拒绝）';
  });

  runTest(8, '拒绝 Fax → 退出码 6（本机没有 Fax 时跳过）', [], () => {
    const hasFax = RUN_STATE.printers.some((p) => /fax/i.test(String(p.name)));
    if (!hasFax) skip('本机没有名为 Fax 的打印机，跳过');
    const res = runCli(['print', chineseTxt, '--printer', 'Fax', '--dry-run', '--json']);
    expectCode(res, 6, 'fax reject');
    return 'exit 6（Fax 被安全规则拒绝）';
  });

  runTest(9, '份数保护：9 份无 --force 拒绝，--force 放行（dry-run）', [], () => {
    const reject = runCli(['print', chineseTxt, '--printer', TARGET, '--copies', '9', '--dry-run', '--json']);
    expectCode(reject, 2, 'copies reject');
    const forced = runCli(['print', chineseTxt, '--printer', TARGET, '--copies', '9', '--force', '--dry-run', '--json']);
    expectCode(forced, 0, 'copies force');
    return '9 份 → 2；9 份 + --force → 0';
  });

  runTest(10, '损坏图片 → 退出码 4（渲染失败）', [], () => {
    const res = runCli(['print', corruptPng, '--printer', TARGET, '--dry-run', '--json']);
    expectCode(res, 4, 'corrupt image');
    return 'exit 4（渲染失败）';
  });

  runTest(11, '--dry-run 不落盘、不返回 outputPdf', [], () => {
    const dryDir = path.join(RUN_DIR, 'dry-run');
    ensureDir(dryDir);
    const before = countFiles(dryDir);
    const d = expectCode(runCli(['print', chineseTxt, '--printer', TARGET, '--out', dryDir, '--dry-run', '--json']),
      0, 'dry-run');
    assert(d.dryRun === true, 'dryRun 不是 true');
    assert(!Object.prototype.hasOwnProperty.call(d, 'outputPdf'), 'dry-run 返回了 outputPdf');
    const after = countFiles(dryDir);
    assert(before === after, 'dry-run 改了文件数：' + before + ' -> ' + after);
    return '文件数 ' + before + ' -> ' + after + '，无 outputPdf';
  });

  runTest(12, '--paper A5 --landscape 在 dry-run 中生效', [], () => {
    const dryDir = path.join(RUN_DIR, 'dry-run-a5');
    ensureDir(dryDir);
    const d = expectCode(runCli(['print', chineseTxt, '--printer', TARGET, '--paper', 'A5', '--landscape',
      '--out', dryDir, '--dry-run', '--json']), 0, 'a5 dry');
    assert(d.paper === 'A5' && d.landscape === true, 'paper/landscape 未生效：' + d.paper + '/' + d.landscape);
    return 'A5 + landscape 已回显';
  });

  runTest(13, '未给 --printer 时取 config 默认，不取系统默认', [], () => {
    const status = expectCode(runCli(['status', '--json']), 0, 'status');
    const d = expectCode(runCli(['print', chineseTxt, '--dry-run', '--json']), 0, 'config default');
    assert(String(d.printer).toLowerCase() === String(status.defaultPrinter).toLowerCase(),
      '取到的打印机 ' + d.printer + ' 不是 config 默认 ' + status.defaultPrinter);
    if (String(RUN_STATE.systemDefault).toLowerCase() !== String(status.defaultPrinter).toLowerCase()) {
      assert(String(d.printer).toLowerCase() !== String(RUN_STATE.systemDefault).toLowerCase(),
        '不显式指定打印机时居然用了系统默认打印机');
      return '选中 ' + d.printer + '；系统默认 ' + RUN_STATE.systemDefault + ' 被忽略';
    }
    return '选中 ' + d.printer + '（本机系统默认也是它，无法区分）';
  });

  runTest(14, 'PATH 解析：where printer 命中 shim、where print 仍是 System32', [], () => {
    const shimDir = path.join(ROOT, 'shim').toLowerCase();
    const wherePrinter = runShimCmd('where printer');
    const wherePrint = runShimCmd('where print');
    const list = runShimCmd('printer printers');
    const json = expectCode(runCli(['printers', '--json']), 0, 'printers json');
    assert(wherePrinter.code === 0, 'where printer 失败：' + wherePrinter.gbk + wherePrinter.stderr);
    assert(wherePrinter.gbk.toLowerCase().indexOf(shimDir) >= 0, 'where printer 没有命中本仓库 shim：' + wherePrinter.gbk);
    assert(wherePrint.gbk.toLowerCase().indexOf(shimDir) < 0, 'shim 遮蔽了 print：' + wherePrint.gbk);
    assert(/System32\\print\.exe/i.test(wherePrint.gbk), 'where print 不是 Windows 内置命令：' + wherePrint.gbk);
    assert(list.code === 0, 'printer printers 退出码 ' + list.code + '：' + list.stdout + list.stderr);
    const rows = printerRowCount(list.stdout);
    assert(rows === json.printers.length, 'shim 输出 ' + rows + ' 行 != ' + json.printers.length + ' 台');
    return 'where printer -> shim；where print -> System32\\print.exe；' + rows + ' 行';
  });

  runTest(15, '省略 print 子命令等价；printer <file> --dry-run 有效', [], () => {
    const omitted = runShimCmd('printer "' + chineseTxt + '" --printer "' + TARGET + '" --dry-run');
    const explicit = runShimCmd('printer print "' + chineseTxt + '" --printer "' + TARGET + '" --dry-run');
    assert(omitted.code === 0 && /DRY-RUN OK/.test(omitted.stdout),
      '省略子命令失败：exit ' + omitted.code + '；' + omitted.stdout + omitted.stderr);
    assert(explicit.code === 0 && /DRY-RUN OK/.test(explicit.stdout),
      '显式子命令失败：exit ' + explicit.code + '；' + explicit.stdout + explicit.stderr);
    return '两种写法都 DRY-RUN OK';
  });

  // ---------- 实际打印：只打到虚拟 PDF 打印机 ----------

  runTest(16, 'txt 中文 → PDF：页数、页脚、中文内容、A4', ['print'], () => {
    const d = expectCode(printViaCli(['print', chineseTxt, '--printer', TARGET, '--out', RUN_DIR, '--json'], 'txt'),
      0, 'txt print');
    assert(fs.existsSync(d.outputPdf), 'PDF 不存在：' + d.outputPdf);
    assert(fs.statSync(d.outputPdf).size === d.bytes, '回显字节数与磁盘不一致');
    const info = verifyPdf(d.outputPdf);
    assert(info.pages >= 1, '页数应 >= 1');
    assert(info.pages === d.pages, 'CLI 页数 ' + d.pages + ' != PDF 页数 ' + info.pages);
    const text = compact(info.text);
    assert(text.indexOf('中文打印正常') >= 0, 'PDF 里找不到中文内容');
    assert(text.indexOf('sample-chinese.txt') >= 0, '页脚文件名缺失');
    assert(text.indexOf('第1/1页') >= 0, '页脚页码缺失');
    checkA4(info, 'txt');
    return info.pages + ' 页, ' + info.chars + ' 字符, ' + d.bytes + ' B, ' + d.jobMs + ' ms';
  });

  runTest(17, 'md → PDF：Markdown 标记被剥离', ['print'], () => {
    const d = expectCode(printViaCli(['print', sampleMd, '--printer', TARGET, '--out', RUN_DIR, '--json'], 'md'),
      0, 'md print');
    const info = verifyPdf(d.outputPdf);
    assert(info.pages >= 1, '页数应 >= 1');
    const text = compact(info.text);
    assert(text.indexOf('打印机测试文档') >= 0, '标题文字缺失');
    assert(text.indexOf('列表项一') >= 0, '列表项缺失');
    assert(text.indexOf('**') < 0, 'Markdown 粗体标记漏进 PDF');
    assert(text.indexOf('](http') < 0, 'Markdown 链接语法漏进 PDF');
    checkA4(info, 'md');
    return info.pages + ' 页, ' + info.chars + ' 字符';
  });

  runTest(18, 'png → PDF：1 页且含图片，尺寸 1000x600', ['print'], () => {
    const d = expectCode(printViaCli(['print', images.png, '--printer', TARGET, '--out', RUN_DIR, '--json'], 'png'),
      0, 'png print');
    const info = verifyPdf(d.outputPdf);
    assert(info.pages === 1, '期望 1 页，实际 ' + info.pages);
    assert(info.images >= 1, 'PDF 里没有图片');
    assert(d.image && d.image.width === 1000 && d.image.height === 600,
      '回显图片尺寸不对：' + JSON.stringify(d.image));
    return '1 页 1 图 1000x600';
  });

  runTest(19, 'jpg / jpeg → PDF：各 1 页 1 图', ['print'], () => {
    const jpg = expectCode(printViaCli(['print', images.jpg, '--printer', TARGET, '--out', RUN_DIR, '--json'], 'jpg'),
      0, 'jpg print');
    const jpgInfo = verifyPdf(jpg.outputPdf);
    assert(jpgInfo.pages === 1 && jpgInfo.images >= 1, 'jpg 输出异常');
    const jpeg = expectCode(printViaCli(['print', images.jpeg, '--printer', TARGET, '--out', RUN_DIR, '--json'], 'jpeg'),
      0, 'jpeg print');
    const jpegInfo = verifyPdf(jpeg.outputPdf);
    assert(jpegInfo.pages === 1 && jpegInfo.images >= 1, 'jpeg 输出异常');
    return 'jpg 1 页 1 图；jpeg 1 页 1 图';
  });

  runTest(20, '120 行中文长文本自动分页（>= 2 页）', ['print'], () => {
    const d = expectCode(printViaCli(['print', longTxt, '--printer', TARGET, '--out', RUN_DIR, '--json'], 'long'),
      0, 'long print');
    const info = verifyPdf(d.outputPdf);
    assert(info.pages >= 2, '页数应 >= 2，实际 ' + info.pages);
    assert(info.pages === d.pages, 'CLI 页数与 PDF 页数不一致');
    const text = compact(info.text);
    assert(text.indexOf('第1行') >= 0, '第一行缺失');
    assert(text.indexOf('第120行') >= 0, '最后一行缺失');
    return info.pages + ' 页, ' + d.bytes + ' B';
  });

  runTest(21, 'A5 横向实际输出：页宽 > 页高，尺寸落在 A5 范围', ['print'], () => {
    const d = expectCode(printViaCli(['print', chineseTxt, '--printer', TARGET, '--paper', 'A5', '--landscape',
      '--out', RUN_DIR, '--json'], 'a5'), 0, 'a5 print');
    const info = verifyPdf(d.outputPdf);
    assert(info.pages === 1, '期望 1 页，实际 ' + info.pages);
    const size = info.sizes[0];
    assert(size.width > size.height, 'A5 横向页面的宽不大于高：' + size.width + 'x' + size.height);
    assert(size.width > 590 && size.width < 600, 'A5 横向页宽异常：' + size.width);
    assert(size.height > 410 && size.height < 430, 'A5 横向页高异常：' + size.height);
    return size.width + 'x' + size.height + ' pt';
  });

  runTest(22, 'text 子命令：内联中文文本 → 1 页，inputType=text', ['print'], () => {
    const d = expectCode(printViaCli(['text', '你好，这是一段直接打印的文本', '--printer', TARGET,
      '--out', RUN_DIR, '--json'], 'text'), 0, 'text cmd');
    assert(d.inputType === 'text', 'inputType 应为 text：' + d.inputType);
    assert(d.file === null, '内联文本不应报 file');
    const info = verifyPdf(d.outputPdf);
    assert(info.pages === 1, '期望 1 页，实际 ' + info.pages);
    assert(compact(info.text).indexOf('你好，这是一段直接打印的文本') >= 0, 'PDF 里找不到内联文本');
    return '1 页, ' + d.bytes + ' B, ' + d.resultLine;
  });

  runTest(23, '裸文本自动识别为 text 输入', ['print'], () => {
    const d = expectCode(printViaCli(['一段没有文件的文字', '--printer', TARGET, '--out', RUN_DIR, '--json'], 'auto text'),
      0, 'auto text');
    assert(d.inputType === 'text', '自动识别没有走 text：' + d.inputType);
    assert(d.file === null, '自动识别成 text 时不应报 file');
    const info = verifyPdf(d.outputPdf);
    assert(compact(info.text).indexOf('一段没有文件的文字') >= 0, 'PDF 里找不到识别出的文本');
    return '1 页, inputType=text';
  });

  runTest(24, '--quiet：成功只 1 行 OK，失败只 1 行 ERR', ['print'], () => {
    const ok = printViaCli(['-q', chineseTxt, '--printer', TARGET, '--out', RUN_DIR], 'quiet ok');
    assert(ok.code === 0, 'quiet 成功退出码 ' + ok.code + '：' + ok.stderr);
    const okLines = ok.stdout.trim().split(/\r?\n/);
    assert(okLines.length === 1, '期望 1 行 stdout，实际 ' + okLines.length + ' 行：' + JSON.stringify(ok.stdout));
    assert(/^OK \d+p \d+\.\d+s -> /.test(okLines[0]) && TARGET_RE.test(okLines[0]),
      'quiet 行格式不对：' + okLines[0]);
    assert(ok.stderr.trim() === '', 'quiet 成功写了 stderr：' + ok.stderr);
    const err = runCli(['-q', chineseTxt, '--printer', 'No Such Printer For Test']);
    assert(err.code === 3, 'quiet 失败退出码 ' + err.code);
    const errLine = (err.stderr || err.stdout).trim();
    assert(/^ERR\[3\] /.test(errLine), 'quiet 失败行格式不对：' + JSON.stringify(errLine));
    return okLines[0] + ' | ' + errLine.slice(0, 40);
  });

  runTest(25, '批量 3 个输入（文件 + text: + 不存在路径）→ OK 2/3，退出码 2', ['print'], () => {
    const res = printViaCli(['print', chineseTxt, 'text:批量里的文字', missingFile,
      '--printer', TARGET, '--out', RUN_DIR], 'batch');
    assert(res.code === 2, '批量应以第一个失败码 2 退出，实际 ' + res.code);
    const lines = res.stdout.trim().split(/\r?\n/);
    assert(/OK 2\/3 \(1 failed\)/.test(res.stdout), '汇总行缺失：' + res.stdout.slice(0, 300));
    assert(/ERR\[2\]/.test(res.stdout), '失败明细缺失');
    assert(lines[0].indexOf('[1/3] OK') === 0, '第一行不是 [1/3] OK：' + lines[0]);
    assert(lines[2].indexOf('[3/3] ERR[2]') === 0, '第三行不是 [3/3] ERR[2]：' + lines[2]);
    return 'exit=2; ' + lines.length + ' 行; ' + lines[lines.length - 1];
  });

  runTest(26, '60 秒去重：第二次 exit 7，--force / --dedupe 0 可重打', ['print'], () => {
    const unique = 'DEDUPE-' + RUN_ID;
    const args = ['text', unique + ' 去重测试内容', '--printer', TARGET, '--out', RUN_DIR, '--dedupe', '60', '--json'];
    const first = expectCode(printViaCli(args, 'dedupe first'), 0, 'dedupe first');
    const second = runCli(args);
    expectCode(second, 7, 'dedupe second');
    const forced = expectCode(printViaCli(args.concat(['--force']), 'dedupe force'), 0, 'dedupe force');
    const off = expectCode(printViaCli(['text', unique + ' 去重测试内容', '--printer', TARGET,
      '--out', RUN_DIR, '--dedupe', '0', '--json'], 'dedupe off'), 0, 'dedupe off');
    assert(first.outputPdf !== forced.outputPdf, '两次输出了同一个 PDF 路径');
    assert(fs.existsSync(first.outputPdf) && fs.existsSync(forced.outputPdf), '有一份输出不存在');
    assert(first.pages === forced.pages, '两次页数不一致');
    return 'first=0, second=7, --force=0, --dedupe 0=0; ' + first.pages + ' 页';
  });

  runTest(27, '--json resultLine 与 data.resultLine 一致', ['print'], () => {
    const res = printViaCli(['print', chineseTxt, '--printer', TARGET, '--out', RUN_DIR, '--json'], 'result line');
    const d = expectCode(res, 0, 'resultLine');
    assert(typeof res.json.resultLine === 'string' && res.json.resultLine.length > 0, '信封里没有 resultLine');
    assert(/^OK \d+p \d+\.\d+s -> /.test(res.json.resultLine), 'resultLine 格式不对：' + res.json.resultLine);
    assert(d.resultLine === res.json.resultLine, 'data.resultLine 与信封不一致');
    return res.json.resultLine;
  });

  runTest(28, 'Markdown 标题分级 16/14/12.5pt + 列表「· 」', ['print'], () => {
    const md = ensureAsset('sample-headings.md',
      '# 一级标题：打印质量\n\n正文段落，包含 **加粗** 和 [链接](https://example.com)。\n\n' +
      '## 二级标题\n\n- 列表项一\n- 列表项二\n\n### 三级标题\n\n结尾正文。\n');
    const d = expectCode(printViaCli(['print', md, '--printer', TARGET, '--out', RUN_DIR, '--json'], 'md headings'),
      0, 'md headings');
    const info = verifyPdf(d.outputPdf);
    assert(info.pages === 1, '期望 1 页，实际 ' + info.pages);
    assert(info.text.indexOf('一级标题：打印质量') >= 0, 'H1 文字缺失');
    assert(info.text.indexOf('\u00b7 列表项一') >= 0, '列表符号不是「· 」：' + JSON.stringify(info.text.slice(0, 120)));
    assert(compact(info.text).indexOf('**') < 0, '粗体标记漏进 PDF');
    assert(info.fontSizes.indexOf(16) >= 0, 'H1 不是 16pt：' + JSON.stringify(info.fontSizes));
    assert(info.fontSizes.indexOf(14) >= 0, 'H2 不是 14pt：' + JSON.stringify(info.fontSizes));
    assert(info.fontSizes.indexOf(12.5) >= 0, 'H3 不是 12.5pt：' + JSON.stringify(info.fontSizes));
    return '1 页；字号=' + info.fontSizes.join('/') + '；列表符号 ·';
  });

  // ---------- 收尾：安全自检 + 报告 ----------

  const finalSnap = snapshot('suite-end');
  const failed = results.filter((r) => r.status === 'fail');
  const skipped = results.filter((r) => r.status === 'skip');
  const passed = results.filter((r) => r.status === 'pass');

  const guardLine = GUARD
    ? (finalSnap.guard === 0
      ? '真机队列 "' + GUARD + '" 全程为 0 个任务'
      : '真机队列 "' + GUARD + '" 结束时有 ' + finalSnap.guard + ' 个任务（FAIL）')
    : '未设置 PRINTER_GUARD_QUEUE，跳过真机队列检查';
  const defaultLine = RUN_STATE.baseline && RUN_STATE.baseline.default === finalSnap.default
    ? '系统默认打印机未被改动：' + finalSnap.default
    : '系统默认打印机发生变化：' + (RUN_STATE.baseline && RUN_STATE.baseline.default) + ' -> ' + finalSnap.default;
  if (GUARD && finalSnap.guard !== 0) {
    failed.push({ id: 'S', name: '真机队列结束为 0', status: 'fail', evidence: String(finalSnap.guard) });
  }
  if (RUN_STATE.baseline && RUN_STATE.baseline.default !== finalSnap.default) {
    failed.push({ id: 'D', name: '系统默认打印机未被改动', status: 'fail', evidence: defaultLine });
  }

  const rows = [['#', '检查', '结果', '证据']];
  for (const r of results) {
    rows.push([String(r.id), r.name, r.status, r.evidence.replace(/\s+/g, ' ').replace(/\|/g, '\\|')]);
  }
  const reportPath = path.join(TEST_OUT, 'report-' + RUN_ID + '.txt');
  const report = [
    'ai-printer-skill 回归测试报告',
    '生成时间: ' + new Date().toISOString(),
    '仓库: ' + ROOT,
    'Node: ' + process.version,
    '目标打印机: ' + TARGET,
    '模式: ' + (QUICK ? 'quick' : 'full'),
    '',
    '== 检查明细 ==',
    padTable(rows),
    '',
    '== 安全自检 ==',
    '- ' + guardLine,
    '- ' + defaultLine,
    '',
    '== 结果 ==',
    'PASS ' + passed.length + ' / FAIL ' + failed.length + ' / SKIP ' + skipped.length,
    'REPORT: ' + reportPath,
  ].join('\n');

  ensureDir(TEST_OUT);
  fs.writeFileSync(reportPath, report + '\n', 'utf8');
  console.log('');
  console.log(report);
  console.log('');
  console.log('REPORT=' + reportPath);

  process.exitCode = failed.length > 0 ? 1 : 0;
}

try {
  main();
} catch (error) {
  console.error('FATAL: ' + (error && error.stack ? error.stack : String(error)));
  process.exitCode = 2;
}
