/**
 * Step 5: 渲染进程 — 三种通信模式的完整演示
 *
 * 本步骤展示了 Electron IPC 的三种模式：
 *
 *   1. invoke/handle  — 渲染进程请求，主进程响应（带返回值）
 *   2. send/on        — 渲染进程单向发送给主进程（不需要返回值）
 *   3. on (push)      — 主进程主动推送给渲染进程（事件广播）
 *
 * 这三种模式覆盖了 Electron 中 99% 的 IPC 使用场景！
 */

console.log('  === 渲染进程启动 ===');
console.log('  [渲染进程] 可用 API:', Object.keys(electronAPI));

// ——— 模式3: 先注册监听器（等待主进程推送） ———

// 监听下载进度
electronAPI.on('download-progress', (data) => {
  const bar = '█'.repeat(data.progress / 5) + '░'.repeat(20 - data.progress / 5);
  console.log(`  [渲染进程] 📥 下载进度 [${bar}] ${data.progress}%`);
});

// 监听下载完成
electronAPI.on('download-complete', (data) => {
  console.log(`  [渲染进程] ✅ 下载完成! 文件: ${data.filePath}`);
});

// 监听系统通知
electronAPI.on('system-notification', (data) => {
  console.log(`  [渲染进程] 🔔 系统通知 [${data.type}]: ${data.title} - ${data.body}`);
});

// ——— 开始业务操作 ———

async function run() {
  // 模式2: send — 单向发送日志给主进程（不需要返回值）
  console.log('\n  [渲染进程] 发送页面浏览日志...');
  electronAPI.send('log', { page: '/home', action: 'view', timestamp: Date.now() });

  // 模式1: invoke — 请求查询状态（等待返回值）
  console.log('  [渲染进程] 查询系统状态...');
  const status = await electronAPI.getStatus();
  console.log('  [渲染进程] ✅ 状态:', JSON.stringify(status));

  // 模式1: invoke — 发起下载（返回确认，然后主进程会推送进度）
  console.log('\n  [渲染进程] 开始下载文件...');
  const result = await electronAPI.startDownload('https://example.com/big-file.zip');
  console.log('  [渲染进程] ✅ 下载状态:', result.message);
  console.log('  [渲染进程] ⏳ 等待下载进度推送...\n');

  // 等待下载完成 + 系统通知
  setTimeout(() => {
    console.log('\n  === 渲染进程: 演示完成 ===');
    // 退出前汇总
    console.log('\n  ┌──────────────────────────────────────────┐');
    console.log('  │  IPC 三种模式总结:                        │');
    console.log('  │                                          │');
    console.log('  │  invoke → 请求-响应（查询状态、发起下载）    │');
    console.log('  │  send   → 单向发送（日志上报、事件通知）    │');
    console.log('  │  on     → 监听推送（进度更新、系统通知）    │');
    console.log('  └──────────────────────────────────────────┘');
    // 注意：不能用 process.exit()，因为沙箱里没有 process！
    // 这恰好证明了 contextIsolation 在起作用 ✅
    // 通过 send 通知主进程退出
    electronAPI.send('app-quit', { reason: '演示完成' });
  }, 4500);
}

run().catch(console.error);
