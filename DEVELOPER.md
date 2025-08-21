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

### 数据库架构与调用关系

#### 前后端调用架构图
```
前端 Web-App (React/TypeScript)
    ↓ invoke() Tauri API 调用
Tauri 桌面应用 (Rust 后端)
    ↓ 数据库插件调用
SQLite/DuckDB 数据库引擎 (Rust 实现)
    ↓ 文件系统存储
本地数据文件 (.db/.duckdb)
```

#### 数据库使用原则
- **前端禁止直接访问数据库**: 所有数据库操作必须通过 Rust 后端进行
- **统一 Tauri 命令接口**: 前端通过 `invoke()` 调用 Rust 命令，确保类型安全
- **Rust 数据库插件**: SQLite 和 DuckDB 操作通过 Rust 原生库实现，保证性能和安全性
- **事务一致性**: 复杂操作在 Rust 层面管理事务，确保数据一致性

#### 数据库调用流程示例
```typescript
// ❌ 错误：前端直接访问数据库
// import sqlite3 from 'sqlite3'

// ✅ 正确：通过 Tauri 调用 Rust 后端
import { invoke } from '@tauri-apps/api/core'

// 前端服务层
export class DocumentService {
  static async createDocument(doc: DocumentInput): Promise<Document> {
    // 调用 Rust 后端的 SQLite 操作
    return await invoke<Document>('storage_create_document', {
      document: doc
    })
  }
  
  static async findDocuments(query: DocumentQuery): Promise<Document[]> {
    // 通过 Rust 后端查询数据库
    return await invoke<Document[]>('storage_find_documents', {
      query
    })
  }
}
```

```rust
// Rust 后端数据库操作
#[tauri::command]
pub async fn storage_create_document(document: DocumentInput) -> Result<Document, String> {
    // 使用 Rust SQLite 库进行数据库操作
    let conn = get_sqlite_connection().await?;
    
    // 执行 SQL 操作（类型安全、高性能）
    let doc = conn.execute(
        "INSERT INTO documents (id, title, content, created_at) VALUES (?1, ?2, ?3, ?4)",
        params![document.id, document.title, document.content, chrono::Utc::now().timestamp()]
    ).await.map_err(|e| e.to_string())?;
    
    Ok(doc)
}
```

#### 支持的数据库引擎
- **SQLite**: 通过 `rusqlite` 库，用于文档、配置等结构化数据存储
- **DuckDB**: 通过 `duckdb` 库，用于大数据分析和向量计算
- **内存数据库**: 用于临时数据和缓存，提高查询性能
- **文件系统**: 直接文件存储，用于大文件和二进制数据

#### 数据库连接管理
```rust
// Rust 数据库连接池管理
pub struct DatabaseManager {
    sqlite_pool: Option<SqlitePool>,
    duckdb_pool: Option<DuckDbPool>,
}

impl DatabaseManager {
    pub async fn initialize(config: DatabaseConfig) -> Result<Self, DatabaseError> {
        let sqlite_pool = SqlitePool::connect(&config.sqlite_url).await?;
        let duckdb_pool = DuckDbPool::connect(&config.duckdb_url).await?;
        
        Ok(DatabaseManager {
            sqlite_pool: Some(sqlite_pool),
            duckdb_pool: Some(duckdb_pool),
        })
    }
    
    pub async fn get_sqlite_connection(&self) -> Result<SqliteConnection, DatabaseError> {
        self.sqlite_pool
            .as_ref()
            .ok_or(DatabaseError::NotInitialized)?
            .acquire()
            .await
            .map_err(DatabaseError::from)
    }
}
```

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
  engine: 'llamacpp' | 'openai' | 'anthropic'
  metadata?: Record<string, any>
}
```

---

## 🗄️ 存储架构系统

### 存储架构概述

Jan-DB 采用**多引擎统一存储架构**，支持5种存储引擎，通过统一接口管理文档、向量、图谱、提示词四大存储模块。

#### 支持的存储引擎
- **SQLITE**: 轻量级关系数据库，默认本地存储
- **DUCKDB**: 高性能分析数据库，适合大数据查询
- **QDRANT**: 专业向量数据库，支持高性能向量检索
- **POSTGRESQL**: 企业级关系数据库，支持复杂查询
- **MEMORY**: 内存存储，适合临时数据和测试

### 核心存储接口

#### 主存储管理器接口
```typescript
// core/src/storage/manager/storageManager.ts
export interface IStorageManager {
  // 四大存储模块
  documents: IDocumentStorage
  vectors: IVectorStorage
  graphs: IGraphStorage
  prompts: IPromptStorage
  
  // 事务管理
  beginTransaction(): Promise<void>
  commitTransaction(): Promise<void>
  rollbackTransaction(): Promise<void>
  
  // 批量操作
  executeBatch<T>(operations: BatchOperation[]): Promise<BatchResult<T>>
  
  // 健康检查
  healthCheck(): Promise<StorageHealthStatus>
  getStatistics(): Promise<StorageStatistics>
  
  // 生命周期管理
  initialize(): Promise<void>
  close(): Promise<void>
}
```

#### 文档存储接口
```typescript
export interface IDocumentStorage {
  // 基础 CRUD 操作
  create(document: DocumentCreateInput): Promise<Document>
  findById(id: string): Promise<Document | null>
  findMany(query: DocumentQuery, options?: QueryOptions): Promise<Document[]>
  update(id: string, updates: DocumentUpdateInput): Promise<Document>
  delete(id: string): Promise<boolean>
  
  // 批量操作
  createMany(documents: DocumentCreateInput[]): Promise<Document[]>
  updateMany(query: DocumentQuery, updates: DocumentUpdateInput): Promise<number>
  deleteMany(query: DocumentQuery): Promise<number>
  
  // 搜索功能
  search(searchQuery: DocumentSearchQuery): Promise<DocumentSearchResult[]>
  
  // 统计信息
  count(query?: DocumentQuery): Promise<number>
  getStatistics(): Promise<DocumentStorageStatistics>
}
```

#### 向量存储接口
```typescript
export interface IVectorStorage {
  // 向量操作
  addVector(vector: VectorInput): Promise<Vector>
  addVectors(vectors: VectorInput[]): Promise<Vector[]>
  searchSimilar(query: VectorSearchQuery): Promise<VectorSearchResult[]>
  
  // 索引管理
  createIndex(config: VectorIndexConfig): Promise<void>
  dropIndex(indexName: string): Promise<void>
  listIndexes(): Promise<VectorIndex[]>
  
  // 集合管理
  createCollection(name: string, config: VectorCollectionConfig): Promise<void>
  dropCollection(name: string): Promise<void>
  listCollections(): Promise<VectorCollection[]>
}
```

#### 图谱存储接口
```typescript
export interface IGraphStorage {
  // 节点操作
  addNode(node: GraphNodeInput): Promise<GraphNode>
  addNodes(nodes: GraphNodeInput[]): Promise<GraphNode[]>
  updateNode(id: string, updates: GraphNodeUpdate): Promise<GraphNode>
  deleteNode(id: string): Promise<boolean>
  
  // 边操作
  addEdge(edge: GraphEdgeInput): Promise<GraphEdge>
  addEdges(edges: GraphEdgeInput[]): Promise<GraphEdge[]>
  updateEdge(id: string, updates: GraphEdgeUpdate): Promise<GraphEdge>
  deleteEdge(id: string): Promise<boolean>
  
  // 图算法
  findShortestPath(fromId: string, toId: string): Promise<GraphPath>
  runPageRank(config?: PageRankConfig): Promise<PageRankResult[]>
  detectCommunities(config?: CommunityDetectionConfig): Promise<Community[]>
  
  // 查询操作
  findNeighbors(nodeId: string, depth?: number): Promise<GraphNode[]>
  queryGraph(query: GraphQuery): Promise<GraphQueryResult>
}
```

#### 提示词存储接口
```typescript
export interface IPromptStorage {
  // 提示词模板管理
  createTemplate(template: PromptTemplateInput): Promise<PromptTemplate>
  updateTemplate(id: string, updates: PromptTemplateUpdate): Promise<PromptTemplate>
  deleteTemplate(id: string): Promise<boolean>
  findTemplate(id: string): Promise<PromptTemplate | null>
  listTemplates(query?: PromptQuery): Promise<PromptTemplate[]>
  
  // 提示词历史记录
  savePromptHistory(history: PromptHistoryInput): Promise<PromptHistory>
  getPromptHistory(query: PromptHistoryQuery): Promise<PromptHistory[]>
  
  // 提示词优化
  optimizePrompt(prompt: string, context: OptimizationContext): Promise<string>
  analyzePromptPerformance(promptId: string): Promise<PromptPerformanceAnalysis>
}
```

### 前后端调用关系架构

#### 调用层次结构
```
前端 Web-App (React/TypeScript)
    ↓ invoke() 调用
Tauri 桌面应用 (Rust)
    ↓ 内部调用
Core 存储层 (TypeScript/Rust FFI)
    ↓ 引擎调用
存储引擎 (SQLite/DuckDB/Qdrant/PostgreSQL/Memory)
```

#### 前端调用模式

##### React 组件调用示例
```typescript
// web-app/src/providers/DataProvider.tsx
import { invoke } from '@tauri-apps/api/core'

export const DataProvider: React.FC = ({ children }) => {
  // 文档管理调用
  const createDocument = async (doc: DocumentCreateInput) => {
    try {
      return await invoke<Document>('storage_create_document', { document: doc })
    } catch (error) {
      console.error('创建文档失败:', error)
      throw error
    }
  }
  
  // 向量搜索调用
  const searchVectors = async (query: VectorSearchQuery) => {
    try {
      return await invoke<VectorSearchResult[]>('storage_search_vectors', { query })
    } catch (error) {
      console.error('向量搜索失败:', error)
      throw error
    }
  }
  
  // 图谱查询调用
  const queryGraph = async (graphQuery: GraphQuery) => {
    try {
      return await invoke<GraphQueryResult>('storage_query_graph', { query: graphQuery })
    } catch (error) {
      console.error('图谱查询失败:', error)
      throw error
    }
  }
}
```

##### Service 层封装
```typescript
// web-app/src/services/storage.ts
export class StorageService {
  // 文档服务
  static async getDocuments(query?: DocumentQuery): Promise<Document[]> {
    return await invoke('storage_find_documents', { query })
  }
  
  static async createDocument(document: DocumentCreateInput): Promise<Document> {
    return await invoke('storage_create_document', { document })
  }
  
  // 向量服务
  static async addVector(vector: VectorInput): Promise<Vector> {
    return await invoke('storage_add_vector', { vector })
  }
  
  static async searchSimilar(query: VectorSearchQuery): Promise<VectorSearchResult[]> {
    return await invoke('storage_search_similar', { query })
  }
  
  // 图谱服务
  static async addNode(node: GraphNodeInput): Promise<GraphNode> {
    return await invoke('storage_add_graph_node', { node })
  }
  
  static async findNeighbors(nodeId: string, depth?: number): Promise<GraphNode[]> {
    return await invoke('storage_find_neighbors', { nodeId, depth })
  }
  
  // 提示词服务
  static async createTemplate(template: PromptTemplateInput): Promise<PromptTemplate> {
    return await invoke('storage_create_prompt_template', { template })
  }
  
  static async optimizePrompt(prompt: string, context: OptimizationContext): Promise<string> {
    return await invoke('storage_optimize_prompt', { prompt, context })
  }
}
```

#### Tauri 命令接口层

##### 存储管理命令
```rust
// src-tauri/src/core/storage/commands.rs

// 存储管理器初始化
#[tauri::command]
pub async fn storage_initialize(config: StorageConfig) -> Result<(), String> {
    let manager = StorageManagerFactory::create(config).await
        .map_err(|e| e.to_string())?;
    // 存储到全局状态
    Ok(())
}

// 文档存储命令
#[tauri::command]
pub async fn storage_create_document(document: DocumentCreateInput) -> Result<Document, String> {
    let manager = get_storage_manager().await?;
    manager.documents.create(document).await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn storage_find_documents(query: Option<DocumentQuery>) -> Result<Vec<Document>, String> {
    let manager = get_storage_manager().await?;
    let query = query.unwrap_or_default();
    manager.documents.findMany(query, None).await
        .map_err(|e| e.to_string())
}

// 向量存储命令
#[tauri::command]
pub async fn storage_add_vector(vector: VectorInput) -> Result<Vector, String> {
    let manager = get_storage_manager().await?;
    manager.vectors.addVector(vector).await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn storage_search_similar(query: VectorSearchQuery) -> Result<Vec<VectorSearchResult>, String> {
    let manager = get_storage_manager().await?;
    manager.vectors.searchSimilar(query).await
        .map_err(|e| e.to_string())
}

// 图谱存储命令
#[tauri::command]
pub async fn storage_add_graph_node(node: GraphNodeInput) -> Result<GraphNode, String> {
    let manager = get_storage_manager().await?;
    manager.graphs.addNode(node).await
        .map_err(|e| e.to_string())
}

#[tauri::command]
pub async fn storage_query_graph(query: GraphQuery) -> Result<GraphQueryResult, String> {
    let manager = get_storage_manager().await?;
    manager.graphs.queryGraph(query).await
        .map_err(|e| e.to_string())
}

// 提示词存储命令
#[tauri::command]
pub async fn storage_create_prompt_template(template: PromptTemplateInput) -> Result<PromptTemplate, String> {
    let manager = get_storage_manager().await?;
    manager.prompts.createTemplate(template).await
        .map_err(|e| e.to_string())
}
```

#### Core 存储层调用

##### TypeScript 到 Rust FFI 调用
```typescript
// core/src/storage/manager/storageManager.ts
export class StorageManager implements IStorageManager {
  private rustManager?: any // Rust FFI 句柄
  
  async initialize(): Promise<void> {
    // 如果启用 Rust FFI
    if (this.config.useRustFFI) {
      // 调用 Rust 存储管理器
      this.rustManager = await this.initializeRustManager()
    }
    
    // 初始化各个存储模块
    await this.documents.initialize()
    await this.vectors.initialize()
    await this.graphs.initialize()
    await this.prompts.initialize()
  }
  
  // 事务管理通过 Rust FFI 实现高性能
  async beginTransaction(): Promise<void> {
    if (this.rustManager) {
      return await this.rustManager.beginTransaction()
    }
    // 降级到 TypeScript 实现
    return await this.fallbackBeginTransaction()
  }
}
```

##### Rust FFI 性能优化层
```rust
// src-tauri/src/core/storage/ffi.rs
use pyo3::prelude::*;

#[pyclass]
pub struct RustStorageManager {
    sqlite_conn: Option<rusqlite::Connection>,
    duckdb_conn: Option<duckdb::Connection>,
}

#[pymethods]
impl RustStorageManager {
    #[new]
    pub fn new(config: StorageConfig) -> PyResult<Self> {
        // 初始化高性能存储连接
        Ok(RustStorageManager {
            sqlite_conn: None,
            duckdb_conn: None,
        })
    }
    
    // 高性能批量插入
    pub fn batch_insert_documents(&mut self, documents: Vec<DocumentCreateInput>) -> PyResult<Vec<Document>> {
        // 使用 Rust 原生性能优化
        // 批量事务处理
        // 内存优化
        todo!()
    }
    
    // 高性能向量搜索
    pub fn vector_search(&self, query: VectorSearchQuery) -> PyResult<Vec<VectorSearchResult>> {
        // 使用 SIMD 优化的向量计算
        // 并行搜索算法
        // 内存映射优化
        todo!()
    }
}
```

#### 调用流程示例

##### 完整的文档创建流程
```typescript
// 1. 前端组件触发
const handleCreateDocument = async () => {
  try {
    // 2. Service 层调用
    const document = await StorageService.createDocument({
      title: '新文档',
      content: '文档内容',
      contentType: 'text/markdown'
    })
    
    // 3. 更新前端状态
    setDocuments(prev => [...prev, document])
  } catch (error) {
    // 4. 错误处理
    showErrorNotification(error.message)
  }
}

// 调用链路:
// React Component
//   → StorageService.createDocument()
//   → invoke('storage_create_document')
//   → Tauri Command Handler
//   → StorageManager.documents.create()
//   → LocalDocumentStorage.create()
//   → SQLite Database
```

##### 复杂的向量搜索流程
```typescript
// 1. 前端搜索请求
const handleVectorSearch = async (searchText: string) => {
  try {
    // 2. 文本向量化
    const vector = await EmbeddingService.embed(searchText)
    
    // 3. 向量搜索
    const results = await StorageService.searchSimilar({
      vector,
      topK: 10,
      threshold: 0.7,
      filters: { contentType: 'text/markdown' }
    })
    
    // 4. 结果处理和展示
    setSearchResults(results)
  } catch (error) {
    console.error('向量搜索失败:', error)
  }
}

// 调用链路:
// React Component
//   → EmbeddingService.embed() (可能调用外部API)
//   → StorageService.searchSimilar()
//   → invoke('storage_search_similar')
//   → Tauri Command Handler
//   → StorageManager.vectors.searchSimilar()
//   → VectorStorage.searchSimilar()
//   → 向量数据库引擎 (Qdrant/SQLite-VSS)
```

#### 错误处理和重试机制

##### 统一错误处理
```typescript
// web-app/src/utils/storageErrorHandler.ts
export class StorageErrorHandler {
  static async handleStorageError(error: any, operation: string): Promise<void> {
    console.error(`存储操作失败 [${operation}]:`, error)
    
    // 根据错误类型进行不同处理
    if (error.includes('connection')) {
      // 连接错误 - 尝试重连
      await this.retryConnection()
    } else if (error.includes('timeout')) {
      // 超时错误 - 提示用户
      showNotification('操作超时，请稍后重试', 'warning')
    } else {
      // 其他错误 - 记录日志
      await this.logError(error, operation)
    }
  }
  
  static async retryConnection(): Promise<void> {
    try {
      await invoke('storage_health_check')
      showNotification('连接已恢复', 'success')
    } catch (error) {
      showNotification('连接恢复失败', 'error')
    }
  }
}
```

#### 性能监控和调试

##### 调用性能监控
```typescript
// web-app/src/utils/performanceMonitor.ts
export class PerformanceMonitor {
  static async monitorStorageCall<T>(
    operation: string,
    call: () => Promise<T>
  ): Promise<T> {
    const startTime = performance.now()
    
    try {
      const result = await call()
      const duration = performance.now() - startTime
      
      // 记录性能指标
      console.log(`存储操作 [${operation}] 耗时: ${duration.toFixed(2)}ms`)
      
      // 如果耗时过长，记录警告
      if (duration > 1000) {
        console.warn(`存储操作 [${operation}] 耗时过长: ${duration.toFixed(2)}ms`)
      }
      
      return result
    } catch (error) {
      const duration = performance.now() - startTime
      console.error(`存储操作 [${operation}] 失败 (耗时: ${duration.toFixed(2)}ms):`, error)
      throw error
    }
  }
}

// 使用示例
const documents = await PerformanceMonitor.monitorStorageCall(
  'find_documents',
  () => StorageService.getDocuments({ limit: 100 })
)
```

### 统一配置系统

#### 主配置接口
```typescript
// core/src/storage/config/storageConfig.ts
export interface StorageConfig {
  engine: StorageEngine
  connectionString?: string
  
  // 子模块配置
  vectorConfig?: VectorConfig
  graphConfig?: GraphConfig
  documentConfig?: DocumentConfig
  promptConfig?: PromptConfig
  
  // 性能配置
  maxConnections?: number
  connectionTimeout?: number
  queryTimeout?: number
  
  // 事务配置
  transactionTimeout?: number
  maxRetries?: number
  
  // 缓存配置
  enableCache?: boolean
  cacheSize?: number
  cacheTTL?: number
}
```

#### 向量配置
```typescript
export interface VectorConfig {
  // 向量维度
  dimension: number
  
  // 距离算法
  distanceMetric: 'cosine' | 'euclidean' | 'dot_product' | 'manhattan'
  
  // 索引算法配置
  indexAlgorithm: 'hnsw' | 'ivf'
  
  // HNSW 参数
  hnswConfig?: {
    m: number              // 连接数
    efConstruction: number // 构建时搜索参数
    efSearch: number       // 搜索时参数
  }
  
  // IVF 参数
  ivfConfig?: {
    nlist: number          // 聚类中心数量
    nprobe: number         // 搜索的聚类数量
  }
  
  // 性能优化
  enableQuantization?: boolean
  quantizationType?: 'scalar' | 'product'
}
```

### 完整数据库架构

#### 核心表结构 (18+ 表)
```sql
-- 文档管理表
CREATE TABLE documents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT,
  content_type TEXT DEFAULT 'text/plain',
  file_path TEXT,
  file_size INTEGER DEFAULT 0,
  checksum TEXT,
  metadata TEXT DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- 向量表
CREATE TABLE vectors (
  id TEXT PRIMARY KEY,
  document_id TEXT,
  collection_name TEXT NOT NULL DEFAULT 'default',
  vector_data BLOB NOT NULL,
  dimension INTEGER NOT NULL,
  metadata TEXT DEFAULT '{}',
  created_at INTEGER NOT NULL,
  FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
);

-- 图节点表
CREATE TABLE graph_nodes (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  node_type TEXT DEFAULT 'entity',
  properties TEXT DEFAULT '{}',
  metadata TEXT DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- 图边表
CREATE TABLE graph_edges (
  id TEXT PRIMARY KEY,
  source_id TEXT NOT NULL,
  target_id TEXT NOT NULL,
  label TEXT NOT NULL,
  edge_type TEXT DEFAULT 'relation',
  weight REAL DEFAULT 1.0,
  properties TEXT DEFAULT '{}',
  metadata TEXT DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (source_id) REFERENCES graph_nodes(id) ON DELETE CASCADE,
  FOREIGN KEY (target_id) REFERENCES graph_nodes(id) ON DELETE CASCADE
);

-- 提示词模板表
CREATE TABLE prompt_templates (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  template TEXT NOT NULL,
  variables TEXT DEFAULT '[]',
  category TEXT DEFAULT 'general',
  tags TEXT DEFAULT '[]',
  version INTEGER DEFAULT 1,
  is_active BOOLEAN DEFAULT 1,
  metadata TEXT DEFAULT '{}',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- 提示词历史表
CREATE TABLE prompt_history (
  id TEXT PRIMARY KEY,
  template_id TEXT,
  prompt_text TEXT NOT NULL,
  variables_used TEXT DEFAULT '{}',
  context TEXT DEFAULT '{}',
  performance_score REAL,
  usage_count INTEGER DEFAULT 1,
  metadata TEXT DEFAULT '{}',
  created_at INTEGER NOT NULL,
  FOREIGN KEY (template_id) REFERENCES prompt_templates(id) ON DELETE SET NULL
);
```

#### 性能优化索引 (20+ 索引)
```sql
-- 文档索引
CREATE INDEX idx_documents_created_at ON documents(created_at);
CREATE INDEX idx_documents_updated_at ON documents(updated_at);
CREATE INDEX idx_documents_content_type ON documents(content_type);
CREATE INDEX idx_documents_file_path ON documents(file_path);

-- 向量索引
CREATE INDEX idx_vectors_document_id ON vectors(document_id);
CREATE INDEX idx_vectors_collection ON vectors(collection_name);
CREATE INDEX idx_vectors_dimension ON vectors(dimension);
CREATE INDEX idx_vectors_created_at ON vectors(created_at);

-- 图索引
CREATE INDEX idx_graph_nodes_label ON graph_nodes(label);
CREATE INDEX idx_graph_nodes_type ON graph_nodes(node_type);
CREATE INDEX idx_graph_nodes_created_at ON graph_nodes(created_at);
CREATE INDEX idx_graph_edges_source ON graph_edges(source_id);
CREATE INDEX idx_graph_edges_target ON graph_edges(target_id);
CREATE INDEX idx_graph_edges_label ON graph_edges(label);
CREATE INDEX idx_graph_edges_type ON graph_edges(edge_type);
CREATE INDEX idx_graph_edges_weight ON graph_edges(weight);

-- 提示词索引
CREATE INDEX idx_prompt_templates_name ON prompt_templates(name);
CREATE INDEX idx_prompt_templates_category ON prompt_templates(category);
CREATE INDEX idx_prompt_templates_active ON prompt_templates(is_active);
CREATE INDEX idx_prompt_history_template ON prompt_history(template_id);
CREATE INDEX idx_prompt_history_score ON prompt_history(performance_score);
CREATE INDEX idx_prompt_history_created ON prompt_history(created_at);
```

### 工厂模式实现

#### 存储管理器工厂
```typescript
export class StorageManagerFactory {
  private static instances = new Map<string, IStorageManager>()
  
  static async create(config: StorageConfig): Promise<IStorageManager> {
    const key = this.generateKey(config)
    
    if (this.instances.has(key)) {
      return this.instances.get(key)!
    }
    
    let manager: IStorageManager
    
    switch (config.engine) {
      case StorageEngine.SQLITE:
        manager = new SqliteStorageManager(config)
        break
      case StorageEngine.DUCKDB:
        manager = new DuckDBStorageManager(config)
        break
      case StorageEngine.QDRANT:
        manager = new QdrantStorageManager(config)
        break
      case StorageEngine.POSTGRESQL:
        manager = new PostgreSQLStorageManager(config)
        break
      case StorageEngine.MEMORY:
        manager = new MemoryStorageManager(config)
        break
      default:
        throw new Error(`不支持的存储引擎: ${config.engine}`)
    }
    
    await manager.initialize()
    this.instances.set(key, manager)
    return manager
  }
  
  static async closeAll(): Promise<void> {
    const promises = Array.from(this.instances.values()).map(manager => manager.close())
    await Promise.all(promises)
    this.instances.clear()
  }
  
  private static generateKey(config: StorageConfig): string {
    return `${config.engine}:${config.connectionString || 'default'}`
  }
}
```

### 架构实现状态

#### ✅ 已完成的架构设计
- **统一存储接口系统**: IStorageManager 及四大子模块接口
- **完整配置系统**: StorageConfig 支持5种存储引擎
- **数据库架构设计**: 18+ 表结构，20+ 性能索引
- **工厂模式实现**: StorageManagerFactory 支持多引擎切换
- **类型安全保障**: 完整的 TypeScript 类型定义

#### 🚧 进行中的实现
- **SQLite 存储实现**: LocalDocumentStorage 基础功能
- **存储管理器**: StorageManager 核心逻辑
- **配置系统**: 存储引擎配置管理

#### 📋 待实现功能
- **向量存储模块**: IVectorStorage 完整实现
- **图谱存储模块**: IGraphStorage 图算法支持
- **提示词存储**: IPromptStorage 智能优化
- **Rust FFI 集成**: 高性能存储引擎
- **多引擎支持**: DuckDB、Qdrant、PostgreSQL 实现

### 技术特性

#### **模块化设计**
每个存储模块独立实现，通过统一接口协作，支持灵活的功能组合和扩展。

#### **类型安全**
全面使用 TypeScript 类型系统，确保编译时类型检查和运行时安全。

#### **性能优化**
- 数据库索引优化
- 批量操作支持
- 连接池管理
- 缓存机制

#### **事务一致性**
支持跨模块事务管理，确保数据一致性和完整性。

#### **扩展性**
预留 Rust FFI 接口，支持高性能存储引擎集成和未来功能扩展。



