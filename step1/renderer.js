/**
 * Step 1: 渲染进程（子进程）
 *
 * 类比 Electron:
 *   - 这个文件 = Electron 的【渲染进程】(Renderer Process)
 *   - 它运行在独立的进程中，和主进程完全隔离
 *   - 两者只能通过消息（IPC）通信，不能直接访问对方的变量
 */

console.log('  === 渲染进程启动 ===');
console.log(`  渲染进程 PID: ${process.pid}`);

// 1️⃣ 监听主进程发来的消息 —— 类比 ipcRenderer.on('channel', callback)
process.on('message', (msg) => {
  console.log(`  [渲染进程] 收到主进程的消息:`, msg);

  // 收到问候后，回复主进程
  if (msg.type === 'greeting') {
    console.log('  [渲染进程] 回复主进程...');
    process.send({ type: 'reply', data: '你好，我是渲染进程！收到你的消息了！' });
  }
});

// 2️⃣ 渲染进程主动给主进程发消息 —— 类比 ipcRenderer.send('channel', data)
console.log('  [渲染进程] 主动向主进程报到...');
process.send({ type: 'ready', data: '渲染进程已就绪！' });
