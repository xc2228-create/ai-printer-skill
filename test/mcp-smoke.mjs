#!/usr/bin/env node
/**
 * MCP 服务冒烟测试（不打印、不依赖第三方库）
 *
 * 直接按 MCP stdio 协议（换行分隔 JSON-RPC 2.0）跟 mcp/printer-mcp.mjs 对话：
 *   initialize → notifications/initialized → tools/list → tools/call printer_status
 * 校验：服务器信息、5 个工具的名字与 inputSchema、printer_status 能拿到 CLI 的真实输出。
 *
 * 用法：node test/mcp-smoke.mjs
 * 退出码：0 通过；1 失败（输出里带失败原因）
 */

import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const SERVER = path.join(ROOT, 'mcp', 'printer-mcp.mjs');
const TIMEOUT_MS = 120000;

const EXPECTED_TOOLS = ['list_printers', 'print_file', 'print_text', 'print_url', 'printer_status'];

function fail(message) {
  console.error('[FAIL] ' + message);
  process.exitCode = 1;
}

function startServer() {
  const child = spawn(process.execPath, [SERVER], {
    cwd: ROOT,
    windowsHide: true,
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  const state = { child: child, buffer: '', messages: [], stderr: '', done: null };
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', (chunk) => {
    state.buffer += chunk;
    let idx;
    while ((idx = state.buffer.indexOf('\n')) >= 0) {
      const line = state.buffer.slice(0, idx).trim();
      state.buffer = state.buffer.slice(idx + 1);
      if (!line) continue;
      try {
        state.messages.push(JSON.parse(line));
      } catch (error) {
        state.messages.push({ __raw: line });
      }
    }
  });
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => { state.stderr += chunk; });
  return state;
}

function waitFor(state, id, timeoutMs) {
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + timeoutMs;
    const tick = () => {
      const hit = state.messages.filter((m) => m && m.id === id)[0];
      if (hit) return resolve(hit);
      if (state.child.exitCode !== null) return reject(new Error('服务器已退出（code=' + state.child.exitCode + '）；stderr=' + state.stderr.slice(0, 500)));
      if (Date.now() > deadline) return reject(new Error('等待 id=' + id + ' 超时；已收到 ' + state.messages.length + ' 条消息'));
      setTimeout(tick, 100);
    };
    tick();
  });
}

function send(state, message) {
  state.child.stdin.write(JSON.stringify(message) + '\n');
}

function check(condition, message) {
  if (!condition) throw new Error(message);
}

async function main() {
  const state = startServer();
  const killTimer = setTimeout(() => {
    console.error('[FAIL] 总超时 ' + TIMEOUT_MS + ' ms，强制结束');
    try { state.child.kill(); } catch (error) { /* ignore */ }
    process.exitCode = 1;
  }, TIMEOUT_MS);

  try {
    send(state, {
      jsonrpc: '2.0', id: 1, method: 'initialize',
      params: {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: { name: 'ai-printer-skill-smoke', version: '0.0.0' },
      },
    });
    const init = await waitFor(state, 1, 30000);
    check(init.result, 'initialize 没有 result：' + JSON.stringify(init).slice(0, 300));
    check(typeof init.result.protocolVersion === 'string' && init.result.protocolVersion.length > 0,
      'initialize 缺少 protocolVersion');
    check(init.result.serverInfo && init.result.serverInfo.name === 'printer-mcp',
      'serverInfo.name 不是 printer-mcp：' + JSON.stringify(init.result.serverInfo));
    check(init.result.capabilities && init.result.capabilities.tools, 'initialize 缺少 capabilities.tools');
    console.log('[PASS] 1 initialize：protocol=' + init.result.protocolVersion +
      ', server=' + init.result.serverInfo.name);

    send(state, { jsonrpc: '2.0', method: 'notifications/initialized' });

    send(state, { jsonrpc: '2.0', id: 2, method: 'tools/list' });
    const list = await waitFor(state, 2, 30000);
    check(list.result && Array.isArray(list.result.tools), 'tools/list 没有 tools 数组');
    const names = list.result.tools.map((t) => t.name).sort();
    check(names.join(',') === EXPECTED_TOOLS.slice().sort().join(','),
      '工具名不符，期望 ' + EXPECTED_TOOLS.join(',') + '，实际 ' + names.join(','));
    for (const tool of list.result.tools) {
      check(typeof tool.description === 'string' && tool.description.length > 10,
        '工具 ' + tool.name + ' 缺少 description');
      check(tool.inputSchema && tool.inputSchema.type === 'object',
        '工具 ' + tool.name + ' 的 inputSchema 不是 object');
    }
    console.log('[PASS] 2 tools/list：' + names.join(', ') + '（每个都有 inputSchema）');

    send(state, { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'printer_status', arguments: {} } });
    const call = await waitFor(state, 3, 90000);
    check(call.result && Array.isArray(call.result.content) && call.result.content.length > 0,
      'printer_status 没有返回 content');
    check(call.result.content[0].type === 'text', 'content[0] 不是 text');
    const text = String(call.result.content[0].text || '');
    check(text.indexOf('print-cli') >= 0, 'printer_status 输出里没有 CLI 版本行：' + text.slice(0, 200));
    check(text.indexOf('whitelist') >= 0, 'printer_status 输出里没有白名单行');
    if (call.result.isError) throw new Error('printer_status 返回 isError=true：' + text.slice(0, 300));
    console.log('[PASS] 3 tools/call printer_status：拿到 CLI 真实输出（' + text.split(/\r?\n/).length + ' 行）');

    state.child.stdin.end();
    await new Promise((resolve) => {
      if (state.child.exitCode !== null) return resolve();
      state.child.once('exit', () => resolve());
      setTimeout(resolve, 5000);
    });
    console.log('');
    console.log('MCP SMOKE: ALL PASS（3 项）');
  } finally {
    clearTimeout(killTimer);
    try { if (state.child.exitCode === null) state.child.kill(); } catch (error) { /* ignore */ }
  }
}

main().catch((error) => {
  fail(error && error.message ? error.message : String(error));
});
