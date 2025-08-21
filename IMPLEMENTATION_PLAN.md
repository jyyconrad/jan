# Jan-DB 存储系统实现计划 - 架构重新设计

## 🚨 **重大架构发现**

### **现有架构分析结果**

经过全面分析，项目已经设计了**非常完整的存储架构**，但当前实现方案**没有有效利用**这些设计：

#### ✅ **已完成的架构设计**
1. **StorageConfig 配置系统** (`core/src/storage/config/storageConfig.ts`)
   - 支持 5 种存储引擎：DUCKDB, QDRANT, SQLITE, POSTGRESQL, MEMORY
   - 统一配置接口：BaseDBConfig, VectorConfig, GraphConfig, DocumentConfig
   - 详细参数配置：HNSW/IVF 向量算法，PageRank/Community Detection 图算法
   - 为每种引擎提供优化的默认配置

2. **StorageManager 接口体系** (`core/src/storage/manager/storageManager.ts`)
   - **IStorageManager**: 主接口，包含四个子管理器
   - **IDocumentStorage**: 文档存储接口 (CRUD, 全文搜索, 批量操作)
   - **IVectorStorage**: 向量存储接口 (相似性搜索, 索引管理, 统计信息)
   - **IGraphStorage**: 图存储接口 (图查询, 算法计算, 社区发现)
   - **IPromptStorage**: 提示词存储接口 (模板管理, 分类系统, 使用统计)
   - **事务管理**: Transaction 接口支持 ACID 操作
   - **批量操作**: BatchResult 接口支持高效批量处理
   - **Rust FFI**: 预留 RustStorageFFI 接口用于性能优化
   - **工厂模式**: StorageManagerFactory 和 BaseStorageManager 抽象基类

3. **DatabaseSchema 数据库设计** (`core/src/storage/schema/databaseSchema.ts`)
   - **18+ 表结构定义**：documents, vectors, graph_nodes, graph_edges, prompts 等
   - **完整索引策略**：20+ 预定义索引优化查询性能
   - **外键约束**：完整的关系约束和级联删除策略
   - **多模块支持**：文档、向量、图谱、提示词、系统管理

#### ❌ **当前实现问题**
1. **LocalDocumentStorage.ts** 直接实现，**没有遵循 IStorageManager 架构**
2. **自定义配置系统**，没有使用 StorageConfig 统一配置
3. **缺少工厂模式集成**，没有通过 StorageManagerFactory 创建
4. **接口不一致**，没有实现 IDocumentStorage 接口规范
5. **缺少其他存储模块**，只实现了文档存储，缺少向量、图谱、提示词

## 🎯 **重新设计的实现方案**

### **核心原则**

#### **🔥 数据库架构与调用关系（关键约束）**
- **前端禁止直接访问数据库**：所有数据库操作必须通过 Rust 后端进行
- **调用流程**：前端 TypeScript → Tauri invoke() → Rust Commands → 数据库引擎
- **SQLite 使用方式**：通过 Rust 的 rusqlite 库实现，而非前端直接调用
- **存储引擎统一管理**：所有存储引擎（SQLite/DuckDB/PostgreSQL）都通过 Rust 后端暴露接口

#### **架构设计原则**
- **遵循既定架构**：严格按照 IStorageManager 接口设计实现
- **使用统一配置**：集成 StorageConfig 配置系统
- **工厂模式创建**：通过 StorageManagerFactory 管理实例
- **完整接口实现**：实现所有四个子存储管理器
- **预留扩展接口**：为 Rust FFI 预留集成点

### **Phase 1: 架构重构 - 统一存储管理器** (当前阶段)

#### 任务 1.1: 重构 LocalDocumentStorage
**目标**: 将现有实现重构为符合 IDocumentStorage 接口

**文件修改**:
- `core/src/storage/implementations/LocalDocumentStorage.ts`
  - 实现 IDocumentStorage 接口
  - 使用 DocumentConfig 替代自定义配置
  - 集成 DatabaseSchema 表结构定义
  - 添加事务支持和批量操作

**验收标准**:
- ✅ 实现 IDocumentStorage 完整接口
- ✅ 使用 StorageConfig.DocumentConfig 配置
- ✅ 集成预定义的数据库表结构和索引
- ✅ 支持事务操作和批量处理
- ✅ 保持现有功能完整性（文件存储 + SQLite 元数据）

#### 任务 1.2: 实现 LocalVectorStorage
**目标**: 创建符合 IVectorStorage 接口的向量存储实现

**文件创建**:
- `core/src/storage/implementations/LocalVectorStorage.ts`
  - 实现 IVectorStorage 接口
  - 使用 VectorConfig 配置 (HNSW/IVF 算法)
  - 集成 vectors 表结构
  - 支持相似性搜索和批量操作

**存储策略**:
- 向量数据：`data/vectors/` 二进制文件存储
- 向量索引：SQLite vectors 表 + sqlite-vss 扩展
- 元数据关联：外键关联文档表

#### 任务 1.3: 实现 LocalGraphStorage
**目标**: 创建符合 IGraphStorage 接口的图存储实现

**文件创建**:
- `core/src/storage/implementations/LocalGraphStorage.ts`
  - 实现 IGraphStorage 接口
  - 使用 GraphConfig 配置 (PageRank/Community Detection)
  - 集成 graph_nodes, graph_edges 表结构
  - 支持图算法和社区发现

**存储策略**:
- 图数据：`data/graphs/` JSON 文件存储
- 节点关系：SQLite graph_nodes, graph_edges 表
- 算法缓存：SQLite 临时表和索引

#### 任务 1.4: 实现 LocalPromptStorage
**目标**: 创建符合 IPromptStorage 接口的提示词存储实现

**文件创建**:
- `core/src/storage/implementations/LocalPromptStorage.ts`
  - 实现 IPromptStorage 接口
  - 集成 prompts, prompt_categories 表结构
  - 支持模板管理和使用统计

**存储策略**:
- 提示词模板：`data/prompts/` 文件存储
- 分类元数据：SQLite prompts, prompt_categories 表
- 使用统计：SQLite prompt_usage 表

#### 任务 1.5: 实现 LocalStorageManager
**目标**: 创建符合 IStorageManager 接口的统一存储管理器

**文件创建**:
- `core/src/storage/implementations/LocalStorageManager.ts`
  - 实现 IStorageManager 接口
  - 集成四个子存储管理器
  - 实现事务管理和健康检查
  - 支持统计信息和性能监控

**核心功能**:
- 统一的存储管理入口
- 跨存储类型的事务一致性
- 性能监控和健康检查
- 配置管理和初始化

#### 任务 1.6: 更新 StorageManagerFactory
**目标**: 实现工厂模式的存储管理器创建

**文件修改**:
- `core/src/storage/manager/storageManager.ts`
  - 实现 StorageManagerFactory.createStorageManager()
  - 根据 StorageConfig 创建对应的存储管理器
  - 支持多种存储引擎切换

### **Phase 2: 集成测试和优化** 

#### 任务 2.1: 创建完整测试套件
**文件创建**:
- `core/src/storage/implementations/LocalDocumentStorage.test.ts`
- `core/src/storage/implementations/LocalVectorStorage.test.ts`
- `core/src/storage/implementations/LocalGraphStorage.test.ts`
- `core/src/storage/implementations/LocalPromptStorage.test.ts`
- `core/src/storage/implementations/LocalStorageManager.test.ts`

**测试覆盖**:
- 单元测试：每个接口方法的功能测试
- 集成测试：跨存储类型的关联操作
- 性能测试：批量操作和并发访问
- 错误处理：异常情况和数据一致性

#### 任务 2.2: Web 应用集成
**文件修改**:
- `web-app/src/providers/DataProvider.tsx`
  - 使用新的 StorageManager 接口
  - 集成四种存储类型的操作
- `web-app/src/services/assistants.ts`
  - 更新为使用统一的存储接口

### **Phase 3: Rust FFI 预留和性能优化**

#### 任务 3.1: Rust FFI 接口设计
**目标**: 为性能关键操作预留 Rust 实现接口

**文件创建**:
- `src-tauri/src/core/storage/ffi_bridge.rs`
  - 实现 RustStorageFFI 接口
  - 向量计算优化
  - 图算法性能优化

#### 任务 3.2: 性能监控和优化
**文件创建**:
- `core/src/storage/monitoring/PerformanceMonitor.ts`
  - 实时性能指标收集
  - 存储瓶颈识别
  - 自动优化建议

### **成功指标**
- ✅ 所有存储操作通过统一的 IStorageManager 接口
- ✅ StorageConfig 配置系统完全集成
- ✅ DatabaseSchema 表结构和索引全部应用
- ✅ 四个子存储管理器功能完整
- ✅ 事务管理和批量操作正常工作
- ✅ 测试覆盖率 > 80%
- ✅ Web 应用成功集成新的存储接口

### **技术债务清理**
- 移除现有的自定义配置系统
- 统一错误处理和日志记录
- 优化数据库连接和资源管理
- 完善文档和类型定义

## 🚀 **下一步行动**

**立即执行**: 开始重构 `LocalDocumentStorage.ts`，使其符合 `IDocumentStorage` 接口规范，并集成 `StorageConfig` 配置系统。

**关键决策**: 
- 保持现有文件存储策略（文件系统 + SQLite）
- 严格遵循既定的接口设计
- 优先保证功能完整性，后续优化性能
- 为 Rust FFI 预留清晰的集成点

---

**架构一致性检查**: 每个实现都必须通过接口兼容性验证，确保与既定架构设计完全一致。

