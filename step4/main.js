/**
 * Step 4: contextBridge 模式 — 主进程
 *
 * 💡 Step 3 的不足：
 *   Step 3 中 preload 通过 require('./renderer')(electronAPI) 传递 API。
 *   但真实的 Electron 中，渲染进程运行的是【浏览器环境中的网页代码】，
 *   它完全在另一个"上下文"中运行，preload 不能直接 require 它。
 *
 * 💡 Electron 用 contextBridge 解决这个问题：
 *   contextBridge.exposeInMainWorld('electronAPI', { ... })
 *   这会在渲染进程的 window 对象上安全地挂载 API，
 *   渲染进程通过 window.electronAPI.xxx() 来调用。
 *
 * 💡 本步骤的模拟方式：
 *   我们用 Node.js 的 vm 模块来创建一个【沙箱环境】，
 *   渲染进程的代码在沙箱中运行，沙箱中只有 preload 暴露的内容，
 *   没有 require、process、fs 等 Node.js API。
 *
 *   vm 沙箱 ≈ 浏览器环境（受限的 JavaScript 执行环境）
 */

const { fork } = require('child_process');
const path = require('path');

console.log('=== 主进程启动 ===\n');

const childProcess = fork(path.join(__dirname, 'preload.js'));

// handle 机制（同前）
const handlers = new Map();
function handle(channel, handler) {
  handlers.set(channel, handler);
}

childProcess.on('message', async (msg) => {
  if (msg._invokeId) {
    const handler = handlers.get(msg.channel);
    if (handler) {
      try {
        const result = await handler(msg.data);
        childProcess.send({ _invokeId: msg._invokeId, result });
      } catch (err) {
        childProcess.send({ _invokeId: msg._invokeId, error: err.message });
      }
    }
  }
});

// ———— 业务处理器 ————

handle('get-app-info', async () => {
  return { name: 'My Electron App', version: '1.0.0', electron: '28.0.0' };
});

handle('get-user-data', async (userId) => {
  // 模拟从数据库读取
  const db = {
    1: { name: '小明', role: 'admin' },
    2: { name: '小红', role: 'user' },
  };
  return db[userId] || null;
});

handle('save-file', async ({ filename, content }) => {
  console.log(`[主进程] 保存文件 "${filename}" (${content.length} 字)`);
  // 模拟保存（主进程有 fs 权限）
  return { success: true, path: `/Users/xxx/Documents/${filename}` };
});

childProcess.on('exit', () => {
  console.log('\n[主进程] 子进程已退出');
});
