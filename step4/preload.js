/**
 * Step 4: Preload + contextBridge 模拟 ⭐⭐ 本步骤最核心的文件！
 *
 * 和 Step 3 的 preload 相比，关键升级：
 *   Step 3: preload 通过 require('./renderer')(api) 传递 API
 *   Step 4: preload 通过 contextBridge 把 API 注入到沙箱的 window 上
 *
 * 💡 contextBridge.exposeInMainWorld('electronAPI', api) 做了什么？
 *   它把 api 对象安全地挂到渲染进程的 window.electronAPI 上。
 *   渲染进程的代码只能看到 window.electronAPI，看不到 Node.js 的任何东西。
 *
 *   为什么"安全"？因为 contextBridge 会：
 *   1. 深拷贝所有暴露的对象（防止渲染进程修改 preload 的内部状态）
 *   2. 只传递可序列化的数据（函数除外，函数会被特殊包装）
 *   3. 渲染进程和 preload 运行在不同的 JavaScript 上下文中
 */

const vm = require('vm');
const fs = require('fs');
const path = require('path');

// ——— IPC invoke 机制（同前） ———
let invokeId = 0;
const pendingInvokes = new Map();

function invoke(channel, data) {
  return new Promise((resolve, reject) => {
    const id = ++invokeId;
    pendingInvokes.set(id, { resolve, reject });
    process.send({ _invokeId: id, channel, data });
  });
}

process.on('message', (msg) => {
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
});

// ——— 模拟 contextBridge ———

const contextBridge = {
  /**
   * 模拟 Electron 的 contextBridge.exposeInMainWorld()
   *
   * @param {string} apiKey - 挂到 window 上的属性名
   * @param {object} api - 暴露给渲染进程的 API 对象
   */
  exposeInMainWorld(apiKey, api) {
    console.log(`  [preload] contextBridge: 将 "${apiKey}" 暴露到 window 上`);

    // 关键！创建一个沙箱环境，模拟浏览器的 window
    // 沙箱里没有 require、没有 process、没有 fs —— 就像浏览器一样
    const sandbox = {
      // 渲染进程能用的东西（模拟浏览器环境）
      console: console,       // 浏览器有 console
      setTimeout: setTimeout, // 浏览器有 setTimeout
      // 把 API 挂到 "window" 上
      [apiKey]: api,
      // ❌ 没有 require
      // ❌ 没有 process
      // ❌ 没有 fs
      // ❌ 没有 __dirname
    };

    // 用 vm 创建隔离的上下文
    const context = vm.createContext(sandbox);

    // 读取并在沙箱中执行渲染进程的代码
    const rendererCode = fs.readFileSync(
      path.join(__dirname, 'renderer.js'),
      'utf-8'
    );

    console.log('  [preload] 在沙箱中执行渲染进程代码...\n');

    // 渲染进程代码在沙箱里运行，只能访问 sandbox 里的东西
    vm.runInContext(rendererCode, context);
  }
};

// ——— 使用 contextBridge 暴露安全 API ———
// 这就是真正的 Electron preload.js 中最常见的代码！

contextBridge.exposeInMainWorld('electronAPI', {
  getAppInfo: () => invoke('get-app-info'),
  getUserData: (userId) => invoke('get-user-data', userId),
  saveFile: (filename, content) => invoke('save-file', { filename, content }),
});
