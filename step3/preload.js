/**
 * Step 3: Preload — 桥接层 ⭐ 这是本步骤的核心！
 * 
 * 💡 为什么需要 preload？
 * 
 *   在 Step 2 中，renderer.js 直接使用了 process.send() 和 process.on()。
 *   但在真实的 Electron 中，渲染进程运行的是【网页代码】（HTML/CSS/JS），
 *   网页代码不应该直接访问 Node.js 的 API（比如 process、fs、child_process）。
 *   
 *   为什么？因为安全！如果你加载了一个恶意网页，它不应该能：
 *     ❌ 读取你的文件系统（fs）
 *     ❌ 执行系统命令（child_process）
 *     ❌ 随意给主进程发任意消息（process.send）
 * 
 *   所以 Electron 引入了 preload.js 作为中间层：
 *     ✅ preload 可以访问 Node.js API（process.send 等）
 *     ✅ preload 只向渲染进程暴露"安全的、有限的"接口
 *     ❌ 渲染进程自己不能直接碰 Node.js API
 * 
 * 💡 类比生活：
 *   preload 就像银行的柜员窗口：
 *     - 你（渲染进程）只能通过窗口提交申请
 *     - 柜员（preload）帮你和银行系统（主进程）沟通
 *     - 你不能自己跑进银行金库（直接用 Node.js API）
 */

// ——— preload 能用 process（Node.js API） ———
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

// ——— preload 向渲染进程暴露的有限 API ———
// 这就是 preload 存在的意义！不是直接给 process，而是给一个受限的接口

const electronAPI = {
  // ✅ 只暴露两个安全的方法，渲染进程只能调这两个
  getSystemInfo: () => invoke('get-system-info'),
  readFile: (filePath) => invoke('read-file', filePath),

  // ❌ 注意：这里不暴露底层的 invoke()
  //    渲染进程不能调 invoke('任意channel', data)
  //    只能用上面预定义好的方法
};

// ——— 加载渲染进程代码，并把受限 API 传进去 ———
// 在真正的 Electron 中，这是通过 contextBridge.exposeInMainWorld() 实现的
// 我们这里用 require + 函数调用来模拟

console.log('  [preload] 准备好安全 API，加载渲染进程...\n');

const renderer = require('./renderer');
renderer(electronAPI);  // 把受限 API 传给渲染进程
