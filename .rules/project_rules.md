# Jan AI 项目开发指南 - 智能体上下文

## 🎯 项目概览

**Jan** 是基于 Tauri + React 的本地 AI 助手桌面应用，支持离线运行 LLM 模型。

### 核心技术栈
- **前端**: React 19 + TypeScript 5.8 + TanStack Router + Zustand + Tailwind CSS
- **后端**: Tauri 2.7 + Rust 1.85
- **构建**: Yarn 4.5.3 Workspaces + Vite + Rolldown
- **AI引擎**: llama.cpp
- **测试**: Vitest + ESLint + Prettier

### 项目标识符
- **根包名**: `jan-app`
- **核心包**: `@janhq/core`, `@janhq/web-app`
- **Tauri标识**: `jan.ai.app`
- **当前版本**: 0.6.599

---

## 🏗️ 项目架构

### 目录结构
```
jan-db/
├── core/                           # 核心库 (@janhq/core)
│   └── src/
│       ├── types/                  # TypeScript 类型定义
│       │   ├── assistant/          # AI助手类型
│       │   ├── model/              # 模型类型
│       │   ├── thread/             # 对话线程类型
│       │   ├── message/            # 消息类型
│       │   ├── inference/          # 推理引擎类型
│       │   ├── file/               # 文件管理类型
│       │   ├── config/             # 配置类型
│       │   ├── api/                # API接口类型
│       │   ├── setting/            # 设置类型
│       │   ├── engine/             # 引擎抽象类型
│       │   └── hardware/           # 硬件检测类型
│       ├── browser/                # 浏览器环境模块
│       └── @global/                # 全局模块
├── web-app/                        # React Web应用 (@janhq/web-app)
│   └── src/
│       ├── components/             # React组件
│       │   └── ui/                 # 基础UI组件 (Radix UI)
│       ├── routes/                 # 路由配置 (TanStack Router)
│       │   ├── threads/            # 对话管理页面
│       │   ├── hub/                # 模型中心页面
│       │   ├── settings/           # 设置页面
│       │   └── local-api-server/   # 本地API服务器页面
│       ├── hooks/                  # React Hooks
│       ├── services/               # 服务层
│       ├── providers/              # Context Providers
│       ├── utils/                  # 工具函数
│       ├── types/                  # 前端特定类型
│       ├── constants/              # 常量定义
│       └── locales/                # 国际化文件
├── src-tauri/                      # Tauri桌面应用后端
│   ├── src/
│   │   ├── core/                   # 核心功能模块
│   │   │   ├── app/                # 应用配置
│   │   │   ├── downloads/          # 下载管理
│   │   │   ├── extensions/         # 扩展管理
│   │   │   ├── filesystem/         # 文件系统
│   │   │   ├── mcp/                # MCP服务器
│   │   │   ├── server/             # 本地API服务器
│   │   │   ├── system/             # 系统操作
│   │   │   └── threads/            # 线程管理
│   │   └── lib.rs                  # 主入口文件
│   ├── plugins/                    # Tauri插件
│   │   ├── tauri-plugin-hardware/  # 硬件检测插件
│   │   └── tauri-plugin-llamacpp/  # llama.cpp插件
│   └── resources/                  # 资源文件
├── extensions/                     # 扩展模块
│   ├── assistant-extension/        # 助手扩展
│   ├── conversational-extension/   # 对话扩展
│   ├── download-extension/         # 下载扩展
│   └── llamacpp-extension/         # llama.cpp扩展
├── docs/                           # 文档网站
├── website/                        # 官方网站
└── autoqa/                         # 自动化测试
```

### 架构设计原则
- **模块化**: 每个功能模块独立，便于维护和扩展
- **类型安全**: 全面使用 TypeScript，减少运行时错误
- **响应式**: 使用 React Hooks 和 Zustand 实现响应式状态管理
- **插件化**: 通过扩展系统实现功能解耦
- **性能优先**: Rust 后端 + 前端优化确保高性能

---

## 🔧 核心 API 接口

### Tauri 命令接口

#### 文件系统操作
```rust
// 路径操作
#[tauri::command]
async fn join_path(paths: Vec<String>) -> Result<String, String>

// 目录操作
#[tauri::command]
async fn mkdir(path: String) -> Result<(), String>

#[tauri::command]
async fn readdir_sync(path: String) -> Result<Vec<String>, String>

// 文件操作
#[tauri::command]
async fn read_file_sync(path: String) -> Result<String, String>

#[tauri::command]
async fn write_file_sync(path: String, content: String) -> Result<(), String>

#[tauri::command]
async fn exists_sync(path: String) -> Result<bool, String>

#[tauri::command]
async fn file_stat(path: String) -> Result<FileStats, String>

#[tauri::command]
async fn rm(path: String) -> Result<(), String>

// YAML 文件操作
#[tauri::command]
async fn write_yaml(path: String, data: serde_json::Value) -> Result<(), String>

#[tauri::command]
async fn read_yaml(path: String) -> Result<serde_json::Value, String>

// 压缩文件操作
#[tauri::command]
async fn decompress(src: String, dest: String) -> Result<(), String>
```

#### 应用配置管理
```rust
// 配置获取
#[tauri::command]
async fn get_app_configurations() -> Result<AppConfiguration, String>

#[tauri::command]
async fn get_user_home_path() -> Result<String, String>

#[tauri::command]
async fn get_jan_data_folder_path() -> Result<String, String>

#[tauri::command]
async fn get_configuration_file_path() -> Result<String, String>

// 配置更新
#[tauri::command]
async fn update_app_configuration(config: AppConfiguration) -> Result<(), String>

#[tauri::command]
async fn change_app_data_folder(path: String) -> Result<(), String>

// 安全令牌
#[tauri::command]
async fn app_token() -> Result<String, String>
```

#### 扩展系统管理
```rust
// 扩展路径
#[tauri::command]
async fn get_jan_extensions_path() -> Result<String, String>

// 扩展安装
#[tauri::command]
async fn install_extensions(extensions: Vec<ExtensionInfo>) -> Result<(), String>

// 获取活跃扩展
#[tauri::command]
async fn get_active_extensions() -> Result<Vec<Extension>, String>
```

#### 系统操作
```rust
// 应用控制
#[tauri::command]
async fn relaunch() -> Result<(), String>

#[tauri::command]
async fn factory_reset() -> Result<(), String>

// 文件浏览器
#[tauri::command]
async fn open_app_directory() -> Result<(), String>

#[tauri::command]
async fn open_file_explorer(path: String) -> Result<(), String>

// 日志管理
#[tauri::command]
async fn read_logs(log_type: String) -> Result<String, String>

// 库检查
#[tauri::command]
async fn is_library_available(library: String) -> Result<bool, String>
```

#### 本地 API 服务器
```rust
// 服务器控制
#[tauri::command]
async fn start_server(config: ServerConfig) -> Result<(), String>

#[tauri::command]
async fn stop_server() -> Result<(), String>

#[tauri::command]
async fn get_server_status() -> Result<ServerStatus, String>
```

#### MCP (Model Context Protocol) 服务器
```rust
// 工具管理
#[tauri::command]
async fn get_tools() -> Result<Vec<Tool>, String>

#[tauri::command]
async fn call_tool(tool_name: String, args: serde_json::Value) -> Result<ToolResult, String>

// 服务器管理
#[tauri::command]
async fn restart_mcp_servers() -> Result<(), String>

#[tauri::command]
async fn get_connected_servers() -> Result<Vec<McpServer>, String>

#[tauri::command]
async fn activate_mcp_server(server_id: String) -> Result<(), String>

#[tauri::command]
async fn deactivate_mcp_server(server_id: String) -> Result<(), String>

// 配置管理
#[tauri::command]
async fn save_mcp_configs(configs: Vec<McpConfig>) -> Result<(), String>

#[tauri::command]
async fn get_mcp_configs() -> Result<Vec<McpConfig>, String>

#[tauri::command]
async fn reset_mcp_restart_count(server_id: String) -> Result<(), String>
```

#### 线程和消息管理
```rust
// 线程操作
#[tauri::command]
async fn list_threads() -> Result<Vec<Thread>, String>

#[tauri::command]
async fn create_thread(thread: CreateThreadRequest) -> Result<Thread, String>

#[tauri::command]
async fn modify_thread(thread_id: String, updates: ThreadUpdate) -> Result<Thread, String>

#[tauri::command]
async fn delete_thread(thread_id: String) -> Result<(), String>

// 消息操作
#[tauri::command]
async fn list_messages(thread_id: String) -> Result<Vec<Message>, String>

#[tauri::command]
async fn create_message(message: CreateMessageRequest) -> Result<Message, String>

#[tauri::command]
async fn modify_message(message_id: String, updates: MessageUpdate) -> Result<Message, String>

#[tauri::command]
async fn delete_message(message_id: String) -> Result<(), String>

// 助手管理
#[tauri::command]
async fn get_thread_assistant(thread_id: String) -> Result<Assistant, String>

#[tauri::command]
async fn create_thread_assistant(thread_id: String, assistant: CreateAssistantRequest) -> Result<Assistant, String>

#[tauri::command]
async fn modify_thread_assistant(thread_id: String, assistant_id: String, updates: AssistantUpdate) -> Result<Assistant, String>
```

#### 下载管理
```rust
// 文件下载
#[tauri::command]
async fn download_files(requests: Vec<DownloadRequest>) -> Result<(), String>

#[tauri::command]
async fn cancel_download_task(task_id: String) -> Result<(), String>
```

### 前端调用模式

#### 标准调用模式
```typescript
import { invoke } from '@tauri-apps/api/core'

// 基础调用
const result = await invoke<string>('read_file_sync', { path: '/path/to/file' })

// 带错误处理
try {
  const config = await invoke<AppConfiguration>('get_app_configurations')
  console.log('应用配置:', config)
} catch (error) {
  console.error('获取配置失败:', error)
}

// 复杂参数调用
await invoke('create_thread', {
  thread: {
    title: '新对话',
    assistants: [assistantId],
    metadata: { source: 'user' }
  }
})
```

#### 错误处理最佳实践
```typescript
// 统一错误处理函数
async function safeInvoke<T>(command: string, args?: any): Promise<T | null> {
  try {
    return await invoke<T>(command, args)
  } catch (error) {
    console.error(`命令 ${command} 执行失败:`, error)
    // 可以添加用户通知逻辑
    return null
  }
}

// 使用示例
const threads = await safeInvoke<Thread[]>('list_threads')
if (threads) {
  // 处理成功结果
}
```

---

## 📋 核心类型定义

### 基础数据类型

#### 消息和线程类型
```typescript
// core/src/types/message/index.ts
export interface Message {
  id: string
  thread_id: string
  role: 'system' | 'user' | 'assistant'
  content: string
  created_at: number
  updated_at: number
  metadata?: Record<string, any>
  status?: 'sending' | 'sent' | 'error'
  error_message?: string
}

export interface CreateMessageRequest {
  thread_id: string
  role: 'user' | 'assistant'
  content: string
  metadata?: Record<string, any>
}

export interface MessageUpdate {
  content?: string
  metadata?: Record<string, any>
}

// core/src/types/thread/index.ts
export interface Thread {
  id: string
  title: string
  created_at: number
  updated_at: number
  metadata?: Record<string, any>
  assistants: Assistant[]
  last_message?: Message
}

export interface CreateThreadRequest {
  title?: string
  assistants?: string[]
  metadata?: Record<string, any>
}

export interface ThreadUpdate {
  title?: string
  metadata?: Record<string, any>
}
```

#### 模型和助手类型
```typescript
// core/src/types/model/index.ts
export interface Model {
  id: string
  name: string
  description?: string
  format: 'gguf' | 'safetensors'
  size: number
  parameters: {
    max_tokens?: number
    temperature?: number
    top_p?: number
    top_k?: number
    frequency_penalty?: number
    presence_penalty?: number
    stop?: string[]
  }
  engine: 'llamacpp
}
