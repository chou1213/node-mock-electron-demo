/**
 * Step 3: 渲染进程
 * 
 * ⚠️ 关键变化：对比 Step 2 的 renderer.js
 * 
 *   Step 2: renderer.js 直接用 process.send() —— 危险！
 *   Step 3: renderer.js 只能用 preload 传过来的 electronAPI —— 安全！
 * 
 *   注意这个文件里：
 *     ❌ 没有 require('child_process')
 *     ❌ 没有 process.send()
 *     ❌ 没有 process.on('message')
 *     ✅ 只有通过参数传入的 electronAPI
 */

// 导出一个函数，接收 preload 传来的受限 API
module.exports = async function (electronAPI) {
  console.log('  === 渲染进程启动 ===');
  console.log('  [渲染进程] 我只能用 electronAPI 提供的方法\n');

  // 看看 electronAPI 里有什么
  console.log('  [渲染进程] electronAPI 里有这些方法:', Object.keys(electronAPI));

  // ✅ 可以调用 electronAPI 暴露的方法
  console.log('\n  [渲染进程] 调用 getSystemInfo()...');
  const sysInfo = await electronAPI.getSystemInfo();
  console.log('  [渲染进程] ✅ 系统信息:', sysInfo);

  // ✅ 可以读取文件（通过安全的 API）
  console.log('\n  [渲染进程] 调用 readFile() 读取 package.json...');
  const fileResult = await electronAPI.readFile(__dirname + '/../package.json');
  console.log('  [渲染进程] ✅ 文件内容:', fileResult);

  // ❌ 尝试直接用 process.send() ?
  console.log('\n  [渲染进程] 尝试直接调用 process.send()...');
  console.log('  [渲染进程] ⚠️ 虽然在 Node.js 中仍然可以访问 process，');
  console.log('  [渲染进程] ⚠️ 但在真正的 Electron 中，如果开启了 contextIsolation，');
  console.log('  [渲染进程] ⚠️ 渲染进程是完全无法访问 Node.js API 的！');
  console.log('  [渲染进程] ⚠️ 只能用 preload 通过 contextBridge 暴露的方法。\n');

  console.log('  === 渲染进程: 演示完成 ===');
  process.exit(0);
};
