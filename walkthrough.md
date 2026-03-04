# Electron IPC 通信学习总结

通过 5 个渐进式 Node.js Demo 掌握了 Electron IPC 通信的核心机制。

## 学习路径

| Step | 核心概念 | 对应代码 |
|---|---|---|
| **1** | `fork()` + `send/on` 基础消息传递 | [step1/](file:///Users/joan/Documents/2026/node-mock-electron-demo/step1) |
| **2** | 请求ID + Promise 实现 `invoke/handle` | [step2/](file:///Users/joan/Documents/2026/node-mock-electron-demo/step2) |
| **3** | Preload 桥接层隔离主进程与渲染进程 | [step3/](file:///Users/joan/Documents/2026/node-mock-electron-demo/step3) |
| **4** | `vm` 沙箱模拟 `contextBridge.exposeInMainWorld()` | [step4/](file:///Users/joan/Documents/2026/node-mock-electron-demo/step4) |
| **5** | 三种 IPC 模式 + 主进程事件推送 | [step5/](file:///Users/joan/Documents/2026/node-mock-electron-demo/step5) |

## Electron IPC 三种模式

```
渲染进程                    主进程

  invoke(channel, data)  ──→  handle(channel, handler)     请求-响应
  send(channel, data)    ──→  on(channel, callback)        单向发送
  on(channel, callback)  ←──  webContents.send(ch, data)   主进程推送
```

## Node.js → Electron 对照表

| Node.js 模拟 | Electron 真实 API |
|---|---|
| `fork('preload.js')` | `new BrowserWindow({ webPreferences: { preload } })` |
| `child.send(msg)` | `win.webContents.send(channel, data)` |
| `process.send(msg)` | `ipcRenderer.send(channel, data)` |
| invoke 函数 (requestID + Promise) | `ipcRenderer.invoke(channel, data)` |
| handle 函数 (handlers Map) | `ipcMain.handle(channel, handler)` |
| `vm.createContext()` 沙箱 | `contextIsolation: true` |
| contextBridge 挂载到沙箱 | `contextBridge.exposeInMainWorld()` |

## 关键收获

> [!IMPORTANT]
> Step 5 中的一个小 bug 恰好验证了隔离机制：渲染进程在沙箱中调用 `process.exit()` 报错 `ReferenceError: process is not defined`，
> 证明 vm 沙箱（类比 contextIsolation）确实阻止了渲染进程访问 Node.js API。
