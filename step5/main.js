/**
 * Step 5: 多通道与事件广播 — 主进程
 *
 * 💡 前面学到的都是：渲染进程 → 主进程（请求方向）
 *    但现实中，主进程也需要【主动推送】消息给渲染进程！
 *
 *    场景举例：
 *    - 下载进度更新（主进程告诉渲染进程：已下载 50%）
 *    - 系统事件通知（电池电量低、网络断开）
 *    - 菜单栏点击（用户点了"文件>新建"，通知渲染进程）
 *    - 定时任务结果（后台任务完成了，通知前端更新 UI）
 *
 *    Electron 中：
 *    主进程 → 渲染进程: win.webContents.send('channel', data)
 *    渲染进程监听:       ipcRenderer.on('channel', callback)
 *
 * 💡 本步骤还演示了【多通道】的概念：
 *    不同类型的消息走不同的 channel，便于管理和解耦。
 */

const { fork } = require('child_process');
const path = require('path');

console.log('=== 主进程启动 ===\n');

const childProcess = fork(path.join(__dirname, 'preload.js'));

// ——— invoke/handle（渲染 → 主，请求-响应） ———
const handlers = new Map();
function handle(channel, handler) {
  handlers.set(channel, handler);
}

// ——— webContents.send（主 → 渲染，主动推送） ———
// 模拟 win.webContents.send()
function sendToRenderer(channel, data) {
  childProcess.send({ _push: true, channel, data });
}

childProcess.on('message', async (msg) => {
  // invoke 请求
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
  // 渲染进程发来的单向消息（send 模式）
  if (msg._send) {
    console.log(`[主进程] 收到渲染进程消息 [${msg.channel}]:`, msg.data);
    if (msg.channel === 'app-quit') {
      process.exit(0);
    }
  }
});

// ———— 注册业务处理器 ————

handle('start-download', async (url) => {
  console.log(`[主进程] 开始下载: ${url}`);

  // 模拟下载进度 —— 主进程主动推送进度给渲染进程！
  let progress = 0;
  const timer = setInterval(() => {
    progress += 20;
    sendToRenderer('download-progress', { url, progress });
    console.log(`[主进程] 下载进度: ${progress}%`);

    if (progress >= 100) {
      clearInterval(timer);
      sendToRenderer('download-complete', { url, filePath: '/Downloads/file.zip' });
      console.log('[主进程] 下载完成！');
    }
  }, 300);

  return { status: 'started', message: '下载已开始' };
});

handle('get-status', async () => {
  return { online: true, connections: 3 };
});

// 模拟：主进程 3 秒后主动推送系统通知
setTimeout(() => {
  console.log('\n[主进程] 推送系统通知...');
  sendToRenderer('system-notification', {
    title: '系统消息',
    body: '检测到新版本 v2.0.0 可用！',
    type: 'info',
  });
}, 3000);

childProcess.on('exit', () => {
  console.log('\n[主进程] 子进程已退出');
});
