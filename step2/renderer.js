/**
 * Step 2: 请求-响应模式 — 渲染进程
 *
 * 核心重点：实现 invoke() 函数
 *
 * invoke() 做了什么？
 *   1. 生成一个唯一的请求 ID（_invokeId）
 *   2. 发送消息给主进程，附带这个 ID
 *   3. 返回一个 Promise
 *   4. 当收到主进程回复（带同样的 ID），resolve 这个 Promise
 *
 * 这样调用方就可以 await invoke('channel', data) 拿到结果了！
 */

// ——— 模拟 ipcRenderer.invoke() ———

let invokeId = 0;
const pendingInvokes = new Map(); // 存储等待响应的 Promise

function invoke(channel, data) {
  return new Promise((resolve, reject) => {
    const id = ++invokeId;
    // 把 resolve/reject 存起来，等收到响应时调用
    pendingInvokes.set(id, { resolve, reject });
    // 发送请求，带上唯一 ID
    process.send({ _invokeId: id, channel, data });
  });
}

// 监听主进程的响应，根据 _invokeId 匹配到对应的 Promise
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

// ——— 使用 invoke() 发起请求 ———

async function main() {
  console.log('  === 渲染进程启动 ===\n');

  // 请求1: 获取用户信息
  console.log('  [渲染进程] 请求用户信息...');
  const user = await invoke('get-user-info', 1001);
  console.log('  [渲染进程] ✅ 拿到用户信息:', user);

  // 请求2: 计算
  console.log('\n  [渲染进程] 请求计算 10 + 20...');
  const sum = await invoke('calculate', { a: 10, b: 20, operator: '+' });
  console.log('  [渲染进程] ✅ 计算结果:', sum);

  // 请求3: 再算一个
  console.log('\n  [渲染进程] 请求计算 100 / 3...');
  const div = await invoke('calculate', { a: 100, b: 3, operator: '/' });
  console.log('  [渲染进程] ✅ 计算结果:', div);

  console.log('\n  === 渲染进程: 所有请求完成 ===');
  process.exit(0);
}

main();
