/**
 * 向量存储类型定义
 * 用于管理向量数据和语义搜索功能
 */

/**
 * 向量类型枚举
 */
export enum VectorType {
  DOCUMENT = 'document',
  CHUNK = 'chunk',
  QUERY = 'query',
  CUSTOM = 'custom'
}

/**
 * 向量状态枚举
 */
export enum VectorStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  READY = 'ready',
  FAILED = 'failed',
  OUTDATED = 'outdated'
}

/**
 * 嵌入模型类型枚举
 */
export enum EmbeddingModel {
  TEXT_EMBEDDING_ADA_002 = 'text-embedding-ada-002',
  TEXT_EMBEDDING_3_SMALL = 'text-embedding-3-small',
  TEXT_EMBEDDING_3_LARGE = 'text-embedding-3-large',
  BGE_SMALL_EN_V1_5 = 'bge-small-en-v1.5',
  BGE_BASE_EN_V1_5 = 'bge-base-en-v1.5',
  BGE_LARGE_EN_V1_5 = 'bge-large-en-v1.5',
  M3E_BASE = 'm3e-base',
  M3E_LARGE = 'm3e-large',
  CUSTOM = 'custom'
}

/**
 * 向量实体类型
 * @stored
 */
export type Vector = {
  /** 向量唯一标识符 */
  id: string
  /** 对象类型标识 */
  object: string
  /** 向量类型 */
  type: VectorType
  /** 向量状态 */
  status: VectorStatus
  /** 关联的源ID（文档ID、分块ID等） */
  source_id: string
  /** 向量维度 */
  dimension: number
  /** 向量数据（浮点数组） */
  embedding: number[]
  /** 使用的嵌入模型 */
  model: EmbeddingModel
  /** 原始文本内容 */
  content: string
  /** 内容哈希值 */
  content_hash: string
  /** 创建时间戳 */
  created: number
  /** 更新时间戳 */
  updated: number
  /** 向量元数据 */
  metadata: VectorMetadata
}

/**
 * 向量元数据类型
 */
export type VectorMetadata = {
  /** 内容长度 */
  content_length: number
  /** 内容语言 */
  language?: string
  /** 向量化耗时（毫秒） */
  processing_time?: number
  /** 向量范数 */
  norm?: number
  /** 相关标签 */
  tags?: string[]
  /** 扩展属性 */
  extra?: Record<string, unknown>
}

/**
 * 嵌入配置类型
 */
export type EmbeddingConfig = {
  /** 嵌入模型 */
  model: EmbeddingModel
  /** 模型参数 */
  model_params?: Record<string, unknown>
  /** 批处理大小 */
  batch_size?: number
  /** 最大文本长度 */
  max_text_length?: number
  /** 是否标准化向量 */
  normalize?: boolean
  /** API配置（如果使用外部API） */
  api_config?: EmbeddingApiConfig
}

/**
 * 嵌入API配置类型
 */
export type EmbeddingApiConfig = {
  /** API端点 */
  endpoint: string
  /** API密钥 */
  api_key?: string
  /** 请求超时时间（毫秒） */
  timeout?: number
  /** 重试次数 */
  max_retries?: number
  /** 请求头 */
  headers?: Record<string, string>
}

/**
 * 向量索引类型
 * @stored
 */
export type VectorIndex = {
  /** 索引唯一标识符 */
  id: string
  /** 对象类型标识 */
  object: string
  /** 索引名称 */
  name: string
  /** 索引描述 */
  description?: string
  /** 索引类型 */
  index_type: VectorIndexType
  /** 向量维度 */
  dimension: number
  /** 距离度量方式 */
  metric: DistanceMetric
  /** 索引中向量数量 */
  vector_count: number
  /** 索引配置 */
  config: VectorIndexConfig
  /** 创建时间戳 */
  created: number
  /** 更新时间戳 */
  updated: number
  /** 索引状态 */
  status: VectorIndexStatus
  /** 索引元数据 */
  metadata?: Record<string, unknown>
}

/**
 * 向量索引类型枚举
 */
export enum VectorIndexType {
  FLAT = 'flat',
  IVF_FLAT = 'ivf_flat',
  IVF_PQ = 'ivf_pq',
  HNSW = 'hnsw',
  ANNOY = 'annoy',
  SCANN = 'scann'
}

/**
 * 距离度量方式枚举
 */
export enum DistanceMetric {
  COSINE = 'cosine',
  EUCLIDEAN = 'euclidean',
  DOT_PRODUCT = 'dot_product',
  MANHATTAN = 'manhattan'
}

/**
 * 向量索引状态枚举
 */
export enum VectorIndexStatus {
  BUILDING = 'building',
  READY = 'ready',
  UPDATING = 'updating',
  ERROR = 'error'
}

/**
 * 向量索引配置类型
 */
export type VectorIndexConfig = {
  /** HNSW参数 */
  hnsw_params?: HNSWParams
  /** IVF参数 */
  ivf_params?: IVFParams
  /** 构建参数 */
  build_params?: Record<string, unknown>
  /** 搜索参数 */
  search_params?: Record<string, unknown>
}

/**
 * HNSW索引参数
 */
export type HNSWParams = {
  /** 每层最大连接数 */
  m?: number
  /** 构建时的候选数 */
  ef_construction?: number
  /** 搜索时的候选数 */
  ef_search?: number
  /** 最大层数 */
  max_level?: number
}

/**
 * IVF索引参数
 */
export type IVFParams = {
  /** 聚类中心数量 */
  nlist?: number
  /** 搜索的聚类数量 */
  nprobe?: number
  /** 训练样本数量 */
  train_size?: number
}

/**
 * 向量搜索查询类型
 */
export type VectorSearchQuery = {
  /** 查询向量 */
  vector: number[]
  /** 返回结果数量 */
  top_k: number
  /** 搜索参数 */
  search_params?: Record<string, unknown>
  /** 过滤条件 */
  filter?: VectorFilter
  /** 是否包含向量数据 */
  include_vectors?: boolean
  /** 是否包含元数据 */
  include_metadata?: boolean
}

/**
 * 向量过滤条件类型
 */
export type VectorFilter = {
  /** 向量类型过滤 */
  type?: VectorType[]
  /** 源ID过滤 */
  source_ids?: string[]
  /** 标签过滤 */
  tags?: string[]
  /** 时间范围过滤 */
  created_range?: [number, number]
  /** 自定义元数据过滤 */
  metadata_filter?: Record<string, unknown>
}

/**
 * 向量搜索结果类型
 */
export type VectorSearchResult = {
  /** 向量信息 */
  vector: Vector
  /** 相似度分数 */
  score: number
  /** 距离值 */
  distance: number
}

/**
 * 向量搜索响应类型
 */
export type VectorSearchResponse = {
  /** 搜索结果列表 */
  results: VectorSearchResult[]
  /** 搜索耗时（毫秒） */
  search_time: number
  /** 总匹配数量 */
  total_count: number
  /** 查询参数 */
  query_params: VectorSearchQuery
}

/**
 * 向量批量操作类型
 */
export type VectorBatchOperation = {
  /** 操作类型 */
  operation: 'insert' | 'update' | 'delete'
  /** 向量列表 */
  vectors: Vector[]
  /** 批量大小 */
  batch_size?: number
  /** 是否异步执行 */
  async?: boolean
}

/**
 * 向量统计信息类型
 */
export type VectorStats = {
  /** 总向量数 */
  total_vectors: number
  /** 各类型向量数量 */
  vectors_by_type: Record<VectorType, number>
  /** 各状态向量数量 */
  vectors_by_status: Record<VectorStatus, number>
  /** 各模型向量数量 */
  vectors_by_model: Record<EmbeddingModel, number>
  /** 平均向量维度 */
  average_dimension: number
  /** 索引数量 */
  index_count: number
  /** 最近更新时间 */
  last_updated: number
}
