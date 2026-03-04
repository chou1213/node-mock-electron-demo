/**
 * Step 5: Preload — 增加了主进程推送和渲染进程单向发送的支持
 *
 * 对比 Step 4，preload 新增了：
 *   1. on(channel, callback) — 让渲染进程监听主进程的推送消息
 *   2. send(channel, data)   — 让渲染进程发送单向消息（不需要返回值）
 *
 * 加上之前已有的 invoke()，一共三种通信模式：
 *
 *   ┌────────────────────────────────────────────────┐
 *   │  invoke(channel, data)   请求-响应（要返回值）    │
 *   │  send(channel, data)     单向发送（不要返回值）    │
 *   │  on(channel, callback)   监听主进程推送            │
 *   └────────────────────────────────────────────────┘
 *
 * 这正好对应 Electron 的三种 IPC 模式！
 */

const vm = require('vm');
const fs = require('fs');
const path = require('path');

// ——— invoke 机制 ———
let invokeId = 0;
const pendingInvokes = new Map();

function invoke(channel, data) {
  return new Promise((resolve, reject) => {
    const id = ++invokeId;
    pendingInvokes.set(id, { resolve, reject });
    process.send({ _invokeId: id, channel, data });
  });
}

// ——— on 机制：监听主进程推送 ———
const listeners = new Map(); // channel -> [callback, callback, ...]

function on(channel, callback) {
  if (!listeners.has(channel)) {
    listeners.set(channel, []);
  }
  listeners.get(channel).push(callback);
}

// ——— send 机制：渲染进程单向发送消息给主进程 ———
function send(channel, data) {
  process.send({ _send: true, channel, data });
}

// 监听主进程消息
process.on('message', (msg) => {
  // invoke 响应
  if (msg._invokeId) {
    const pending = pendingInvokes.get(msg._invokeId);
    if (pending) {
      pendingInvokes.delete(msg._invokeId);
      if (msg.error) {
        pending.reject(new Error(msg.error));
      } else {
        pending.resolve(msg.result);
      }
    }
  }
  // 主进程推送的消息
  if (msg._push) {
    const callbacks = listeners.get(msg.channel);
    if (callbacks) {
      callbacks.forEach(cb => cb(msg.data));
    }
  }
});

// ——— contextBridge ———
const contextBridge = {
  exposeInMainWorld(apiKey, api) {
    const sandbox = {
      console: console,
      setTimeout: setTimeout,
      [apiKey]: api,
    };

    const context = vm.createContext(sandbox);
    const rendererCode = fs.readFileSync(path.join(__dirname, 'renderer.js'), 'utf-8');

    console.log('  [preload] contextBridge 就绪，沙箱中执行渲染进程...\n');
    vm.runInContext(rendererCode, context);
  }
};

// ——— 暴露完整的三种通信模式 ———
contextBridge.exposeInMainWorld('electronAPI', {
  // 模式1: invoke — 请求-响应
  invoke: (channel, data) => invoke(channel, data),

  // 模式2: send — 单向发送
  send: (channel, data) => send(channel, data),

  // 模式3: on — 监听主进程推送
  on: (channel, callback) => on(channel, callback),

  // 也可以暴露封装好的高级方法
  startDownload: (url) => invoke('start-download', url),
  getStatus: () => invoke('get-status'),
});
