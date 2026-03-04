/**
 * Step 2: 请求-响应模式 — 主进程
 *
 * 💡 Step 1 的问题是什么？
 *   Step 1 中，send() 是"发了就忘"的，渲染进程发消息后不知道主进程什么时候回复、
 *   也无法把请求和响应一一对应起来。
 *
 * 💡 Electron 怎么解决的？
 *   Electron 提供了 invoke/handle 模式：
 *     - 渲染进程: const result = await ipcRenderer.invoke('do-something', data)
 *     - 主进程:   ipcMain.handle('do-something', async (event, data) => { return result })
 *
 *   invoke() 返回一个 Promise，渲染进程可以 await 等待结果。
 *
 * 💡 我们怎么模拟？
 *   关键：给每条消息加一个唯一 ID，响应时带上同一个 ID，这样就能匹配请求和响应。
 */

const { fork } = require('child_process');
const path = require('path');

console.log('=== 主进程启动 ===');

const rendererProcess = fork(path.join(__dirname, 'renderer.js'));

// ✅ 模拟 ipcMain.handle() —— 注册"请求处理器"
// 用一个 Map 存储不同 channel 的处理函数
const handlers = new Map();

function handle(channel, handler) {
  handlers.set(channel, handler);
  console.log(`[主进程] 注册处理器: "${channel}"`);
}

// 监听渲染进程的消息，如果是 invoke 类型，就找到对应 handler 处理
rendererProcess.on('message', async (msg) => {
  // 判断是不是 invoke 请求（带有 _invokeId）
  if (msg._invokeId) {
    const handler = handlers.get(msg.channel);
    if (handler) {
      try {
        // 调用 handler，拿到结果
        const result = await handler(msg.data);
        // 把结果连同 _invokeId 发回去，渲染进程靠这个 ID 匹配 Promise
        rendererProcess.send({ _invokeId: msg._invokeId, result });
      } catch (err) {
        rendererProcess.send({ _invokeId: msg._invokeId, error: err.message });
      }
    }
  }
});

// ———— 注册具体的业务处理器 ————

// 处理器1: 读取用户信息
handle('get-user-info', async (userId) => {
  console.log(`[主进程] 处理 get-user-info 请求, userId=${userId}`);
  // 模拟异步操作（比如查数据库）
  await new Promise(resolve => setTimeout(resolve, 500));
  return { id: userId, name: '小明', age: 25 };
});

// 处理器2: 计算
handle('calculate', async ({ a, b, operator }) => {
  console.log(`[主进程] 处理 calculate 请求: ${a} ${operator} ${b}`);
  switch (operator) {
    case '+': return a + b;
    case '-': return a - b;
    case '*': return a * b;
    case '/': return a / b;
    default: throw new Error(`未知运算符: ${operator}`);
  }
});

rendererProcess.on('exit', () => {
  console.log('[主进程] 渲染进程已退出');
});
