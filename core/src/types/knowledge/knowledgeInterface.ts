/**
 * 知识库统一接口定义
 * 提供知识库各模块的统一操作接口
 */

import { Document, DocumentSearchResult, DocumentStats, DocumentChunk, Collection, Tag } from './documentEntity'
import { Vector, VectorSearchResult, VectorSearchQuery, EmbeddingModel } from './vectorEntity'
import { KnowledgeGraph, GraphNode, GraphEdge, GraphQuery, GraphQueryResult } from './graphEntity'
import { Prompt, PromptSearchResult, PromptUsageStats, PromptVersion } from './promptEntity'

/**
 * 知识库操作结果类型
 */
export type ResponseResult<T = unknown> = {
  /** 操作是否成功 */
  success: boolean
  /** 返回数据 */
  data?: T
  /** 错误信息 */
  error?: string
  /** 错误代码 */
  error_code?: string
  /** 操作耗时（毫秒） */
  execution_time?: number
  /** 附加元数据 */
  metadata?: Record<string, unknown>
}
export interface ResponseSuccess<T = unknown> extends ResponseResult<T>
{
  success:true
}

/**
 * 分页参数类型
 */
export type PaginationParams = {
  /** 页码（从1开始） */
  page?: number
  /** 每页数量 */
  limit?: number
  /** 偏移量 */
  offset?: number
}

/**
 * 排序参数类型
 */
export type SortParams = {
  /** 排序字段 */
  field: string
  /** 排序方向 */
  order: 'asc' | 'desc'
}

/**
 * 过滤参数类型
 */
export type FilterParams = {
  /** 过滤字段 */
  field: string
  /** 操作符 */
  operator: 'eq' | 'ne' | 'gt' | 'lt' | 'gte' | 'lte' | 'in' | 'contains' | 'starts_with' | 'ends_with'
  /** 过滤值 */
  value: unknown
}

/**
 * 查询选项类型
 */
export type QueryOptions = {
  /** 分页参数 */
  pagination?: PaginationParams
  /** 排序参数 */
  sort?: SortParams[]
  /** 过滤参数 */
  filters?: FilterParams[]
  /** 包含字段 */
  include?: string[]
  /** 排除字段 */
  exclude?: string[]
}

/**
 * 文档管理接口
 */
export interface IDocumentManager {
  /**
   * 创建文档（主要用于在应用中编写内容、直接文件并保存
   */
  createDocument(document: Omit<Document, 'id' | 'created' | 'updated'>): Promise<ResponseResult<Document>>

  /**
   * 上传文档
   */
  uploadDocument(file:File): Promise<ResponseResult<Document>>

  /**
   * 获取文档
   */
  getDocument(id: string): Promise<ResponseResult<Document>>

  /**
   * 更新文档
   */
  updateDocument(id: string, updates: Partial<Document>): Promise<ResponseResult<Document>>

  /**
   * 删除文档
   */
  deleteDocument(id: string): Promise<ResponseResult<boolean>>

  /**
   * 搜索文档
   */
  searchDocuments(query: string, options?: QueryOptions): Promise<ResponseResult<DocumentSearchResult[]>>

  /**
   * 获取文档列表
   */
  listDocuments(options?: QueryOptions): Promise<ResponseResult<Document[]>>

  /**
   * 获取文档分块
   */
  getDocumentChunks(documentId: string): Promise<ResponseResult<DocumentChunk[]>>

  /**
   * 处理文档
   */
  processDocument(id: string): Promise<ResponseResult<boolean>>

  /**
   * 获取文档统计
   */
  getDocumentStats(): Promise<ResponseResult<DocumentStats>>
}

/**
 * 集合管理接口
 */
export interface ICollectionManager {
  /**
   * 创建集合
   */
  createCollection(collection: Omit<Collection, 'id' | 'created' | 'updated' | 'document_count'>): Promise<ResponseResult<Collection>>

  /**
   * 获取集合
   */
  getCollection(id: string): Promise<ResponseResult<Collection>>

  /**
   * 更新集合
   */
  updateCollection(id: string, updates: Partial<Collection>): Promise<ResponseResult<Collection>>

  /**
   * 删除集合
   */
  deleteCollection(id: string): Promise<ResponseResult<boolean>>

  /**
   * 获取集合列表
   */
  listCollections(options?: QueryOptions): Promise<ResponseResult<Collection[]>>

  /**
   * 获取集合中的文档
   */
  getCollectionDocuments(collectionId: string, options?: QueryOptions): Promise<ResponseResult<Document[]>>
}

/**
 * 标签管理接口
 */
export interface ITagManager {
  /**
   * 创建标签
   */
  createTag(tag: Omit<Tag, 'id' | 'created' | 'updated' | 'usage_count'>): Promise<ResponseResult<Tag>>

  /**
   * 获取标签
   */
  getTag(id: string): Promise<ResponseResult<Tag>>

  /**
   * 更新标签
   */
  updateTag(id: string, updates: Partial<Tag>): Promise<ResponseResult<Tag>>

  /**
   * 删除标签
   */
  deleteTag(id: string): Promise<ResponseResult<boolean>>

  /**
   * 获取标签列表
   */
  listTags(options?: QueryOptions): Promise<ResponseResult<Tag[]>>

  /**
   * 搜索标签
   */
  searchTags(query: string): Promise<ResponseResult<Tag[]>>
}

/**
 * 向量管理接口
 */
export interface IVectorManager {
  /**
   * 创建向量
   */
  createVector(vector: Omit<Vector, 'id' | 'created' | 'updated'>): Promise<ResponseResult<Vector>>

  /**
   * 获取向量
   */
  getVector(id: string): Promise<ResponseResult<Vector>>

  /**
   * 删除向量
   */
  deleteVector(id: string): Promise<ResponseResult<boolean>>

  /**
   * 向量搜索
   */
  searchVectors(params: VectorSearchQuery): Promise<ResponseResult<VectorSearchResult[]>>

  /**
   * 批量创建向量
   */
  createVectorsBatch(vectors: Omit<Vector, 'id' | 'created' | 'updated'>[]): Promise<ResponseResult<Vector[]>>

  /**
   * 获取嵌入模型列表
   */
  listEmbeddingModels(): Promise<ResponseResult<EmbeddingModel[]>>

  /**
   * 生成文本嵌入
   */
  generateEmbedding(text: string, modelId?: string): Promise<ResponseResult<number[]>>
}

/**
 * 知识图谱管理接口
 */
export interface IGraphManager {
  /**
   * 创建知识图谱
   */
  createGraph(graph: Omit<KnowledgeGraph, 'id' | 'created' | 'updated' | 'node_count' | 'edge_count' | 'stats'>): Promise<ResponseResult<KnowledgeGraph>>

  /**
   * 获取知识图谱
   */
  getGraph(id: string): Promise<ResponseResult<KnowledgeGraph>>

  /**
   * 更新知识图谱
   */
  updateGraph(id: string, updates: Partial<KnowledgeGraph>): Promise<ResponseResult<KnowledgeGraph>>

  /**
   * 删除知识图谱
   */
  deleteGraph(id: string): Promise<ResponseResult<boolean>>

  /**
   * 添加节点
   */
  addNode(graphId: string, node: Omit<GraphNode, 'id' | 'created' | 'updated'>): Promise<ResponseResult<GraphNode>>

  /**
   * 添加边
   */
  addEdge(graphId: string, edge: Omit<GraphEdge, 'id' | 'created' | 'updated'>): Promise<ResponseResult<GraphEdge>>

  /**
   * 删除节点
   */
  removeNode(graphId: string, nodeId: string): Promise<ResponseResult<boolean>>

  /**
   * 删除边
   */
  removeEdge(graphId: string, edgeId: string): Promise<ResponseResult<boolean>>

  /**
   * 查询图谱
   */
  queryGraph(graphId: string, query: GraphQuery): Promise<ResponseResult<GraphQueryResult>>

  /**
   * 获取图谱列表
   */
  listGraphs(options?: QueryOptions): Promise<ResponseResult<KnowledgeGraph[]>>
}

/**
 * 提示词管理接口
 */
export interface IPromptManager {
   /**
    * 创建提示词
    */
   createPrompt(prompt: Omit<Prompt, 'id' | 'created' | 'updated' | 'usage_stats'>): Promise<ResponseResult<Prompt>>
 
   /**
    * 获取提示词
    */
   getPrompt(id: string): Promise<ResponseResult<Prompt>>
 
   /**
    * 更新提示词
    */
   updatePrompt(id: string, updates: Partial<Prompt>): Promise<ResponseResult<Prompt>>
 
   /**
    * 删除提示词
    */
   deletePrompt(id: string): Promise<ResponseResult<boolean>>
 
   /**
    * 获取提示词列表
    */
   listPrompts(options?: QueryOptions): Promise<ResponseResult<Prompt[]>>
 
   /**
    * 搜索提示词
    */
   searchPrompts(query: string, options?: QueryOptions): Promise<ResponseResult<PromptSearchResult[]>>
 
   /**
    * 执行提示词
    */
   executePrompt(id: string, variables: Record<string, unknown>): Promise<ResponseResult<string>>
 
   /**
    * 获取提示词使用统计
    */
   getPromptStats(id: string): Promise<ResponseResult<PromptUsageStats>>
 
   /**
    * 创建提示词版本
    */
   createPromptVersion(promptId: string, version: Omit<PromptVersion, 'id' | 'prompt_id' | 'created' | 'is_current'>): Promise<ResponseResult<PromptVersion>>
 
   /**
    * 获取提示词版本列表
    */
   getPromptVersions(promptId: string): Promise<ResponseResult<PromptVersion[]>>
 
   /**
    * 切换到指定版本
    */
   switchToVersion(promptId: string, versionId: string): Promise<ResponseResult<boolean>>
 }
 
 /**
  * 知识库主接口
  * 整合所有子模块的功能
  */
 export interface IKnowledgeBase {
   /** 文档管理器 */
   documents: IDocumentManager
   /** 集合管理器 */
   collections: ICollectionManager
   /** 标签管理器 */
   tags: ITagManager
   /** 向量管理器 */
   vectors: IVectorManager
   /** 知识图谱管理器 */
   graphs: IGraphManager
   /** 提示词管理器 */
   prompts: IPromptManager
 
   /**
    * 初始化知识库
    */
   initialize(): Promise<ResponseResult<boolean>>
 
   /**
    * 关闭知识库连接
    */
   close(): Promise<ResponseResult<boolean>>
 
   /**
    * 获取知识库状态
    */
   getStatus(): Promise<ResponseResult<KnowledgeBaseStatus>>
 
   /**
    * 备份知识库
    */
   backup(path: string): Promise<ResponseResult<boolean>>
 
   /**
    * 恢复知识库
    */
   restore(path: string): Promise<ResponseResult<boolean>>
 }
/**
 * 知识库状态类型
 */
export type KnowledgeBaseStatus = {
  /** 是否已连接 */
  connected: boolean
  /** 数据库版本 */
  version: string
  /** 总文档数 */
  total_documents: number
  /** 总向量数 */
  total_vectors: number
  /** 总图谱数 */
  total_graphs: number
  /** 存储使用情况（字节） */
  storage_used: number
  /** 最后更新时间 */
  last_updated: number
}



