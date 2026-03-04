/**
 * Step 1: 进程间基础通信
 *
 * 类比 Electron:
 *   - 这个文件 = Electron 的【主进程】(Main Process)
 *   - renderer.js = Electron 的【渲染进程】(Renderer Process)
 *
 * 关键概念:
 *   在 Electron 中，主进程和渲染进程运行在不同的进程里，
 *   它们不能直接共享变量，只能通过【消息传递】通信。
 *
 *   Node.js 的 child_process.fork() 也是一样的模型：
 *   父进程 fork 出子进程，两者通过 send() / on('message') 通信。
 */

const { fork } = require('child_process');
const path = require('path');

console.log('=== 主进程启动 ===');
console.log(`主进程 PID: ${process.pid}`);

// 1️⃣ fork() 创建子进程 —— 类比 Electron 创建 BrowserWindow 时启动渲染进程
const rendererProcess = fork(path.join(__dirname, 'renderer.js'));

// 2️⃣ 监听子进程发来的消息 —— 类比 ipcMain.on('channel', callback)
rendererProcess.on('message', (msg) => {
  console.log(`[主进程] 收到渲染进程的消息:`, msg);
});

// 3️⃣ 向子进程发送消息 —— 类比主进程向渲染进程发送消息
setTimeout(() => {
  console.log('[主进程] 向渲染进程发送问候...');
  rendererProcess.send({ type: 'greeting', data: '你好，我是主进程！' });
}, 1000);

// 监听子进程退出
rendererProcess.on('exit', (code) => {
  console.log(`[主进程] 渲染进程已退出，退出码: ${code}`);
});
