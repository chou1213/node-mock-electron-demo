/**
 * Step 4: 渲染进程 — 运行在沙箱中！
 *
 * ⚠️ 这个文件的代码会在 vm 沙箱中执行。
 *
 * 沙箱里有什么？
 *   ✅ console            — preload 注入的
 *   ✅ setTimeout         — preload 注入的
 *   ✅ electronAPI        — preload 通过 contextBridge 暴露的
 *   ❌ require            — 没有！
 *   ❌ process            — 没有！
 *   ❌ __dirname          — 没有！
 *   ❌ fs, path, ...      — 统统没有！
 *
 * 这就像是浏览器环境：网页 JS 只能用 window 上的东西。
 */

console.log('  === 渲染进程（沙箱环境）启动 ===');

// 先验证一下：沙箱中确实没有 Node.js API
console.log('  [渲染进程] 检查环境隔离:');
console.log('    typeof require  =', typeof require);   // undefined!
console.log('    typeof process  =', typeof process);   // undefined!
console.log('    typeof __dirname =', typeof __dirname); // undefined!
console.log('    typeof electronAPI =', typeof electronAPI); // object ✅

// 渲染进程只能用 electronAPI
console.log('\n  [渲染进程] 可用的 API:', Object.keys(electronAPI));

// 使用 electronAPI 的方法
async function run() {
  // 1. 获取应用信息
  console.log('\n  [渲染进程] 获取应用信息...');
  const appInfo = await electronAPI.getAppInfo();
  console.log('  [渲染进程] ✅ 应用信息:', JSON.stringify(appInfo));

  // 2. 获取用户数据
  console.log('\n  [渲染进程] 获取用户 1 的数据...');
  const user1 = await electronAPI.getUserData(1);
  console.log('  [渲染进程] ✅ 用户1:', JSON.stringify(user1));

  console.log('\n  [渲染进程] 获取用户 2 的数据...');
  const user2 = await electronAPI.getUserData(2);
  console.log('  [渲染进程] ✅ 用户2:', JSON.stringify(user2));

  // 3. 保存文件
  console.log('\n  [渲染进程] 保存文件...');
  const saveResult = await electronAPI.saveFile('notes.txt', '这是我的笔记内容');
  console.log('  [渲染进程] ✅ 保存结果:', JSON.stringify(saveResult));

  console.log('\n  === 渲染进程: 所有操作完成 ===');
}

run().catch(console.error);
