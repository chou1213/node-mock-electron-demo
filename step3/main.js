/**
 * Step 3: 引入 Preload 桥接层 — 主进程
 *
 * 主进程和 Step 2 基本一样，变化不大。
 * 重点变化在渲染进程那边 —— 拆成了 preload.js + renderer.js
 */

const { fork } = require('child_process');
const path = require('path');

console.log('=== 主进程启动 ===');

// 注意：fork 的是 preload.js，不是 renderer.js！
// 类比 Electron：BrowserWindow 启动时会先加载 preload 脚本
const childProcess = fork(path.join(__dirname, 'preload.js'));

// ✅ 和 Step 2 一样的 handle 机制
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

// ———— 注册业务处理器 ————

handle('get-system-info', async () => {
  return {
    platform: process.platform,
    nodeVersion: process.version,
    pid: process.pid,
    uptime: process.uptime(),
  };
});

handle('read-file', async (filePath) => {
  // 模拟读取文件（主进程才有权限做的事）
  const fs = require('fs');
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    return { success: true, content: content.substring(0, 200) + '...' };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

childProcess.on('exit', () => {
  console.log('[主进程] 子进程已退出');
});
