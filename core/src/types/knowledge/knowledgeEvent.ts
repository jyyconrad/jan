/**
 * 知识库事件系统类型定义
 * 支持文档、向量、图谱、提示词等模块的事件驱动架构
 */

// ==================== 基础事件类型 ====================

/**
 * 事件严重级别
 */
export enum EventSeverity {
  INFO = 'info',
  WARNING = 'warning', 
  ERROR = 'error',
  CRITICAL = 'critical'
}

/**
 * 事件状态
 */
export enum EventStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled'
}

/**
 * 基础事件接口
 */
export interface BaseEvent {
  /** 事件唯一标识符 */
  id: string
  /** 事件类型 */
  type: string
  /** 事件时间戳 */
  timestamp: Date
  /** 事件来源 */
  source: string
  /** 事件严重级别 */
  severity: EventSeverity
  /** 事件状态 */
  status: EventStatus
  /** 事件消息 */
  message: string
  /** 事件元数据 */
  metadata?: Record<string, any>
  /** 关联的用户ID */
  userId?: string
  /** 事件持续时间(毫秒) */
  duration?: number
  /** 错误信息 */
  error?: string
  /** 事件标签 */
  tags?: string[]
}

// ==================== 文档事件类型 ====================

/**
 * 文档事件类型枚举
 */
export enum DocumentEventType {
  // 文档生命周期
  DOCUMENT_CREATED = 'document.created',
  DOCUMENT_UPDATED = 'document.updated',
  DOCUMENT_DELETED = 'document.deleted',
  DOCUMENT_RESTORED = 'document.restored',
  
  // 文档处理
  DOCUMENT_PARSING_STARTED = 'document.parsing.started',
  DOCUMENT_PARSING_COMPLETED = 'document.parsing.completed',
  DOCUMENT_PARSING_FAILED = 'document.parsing.failed',
  
  // 文档索引
  DOCUMENT_INDEXING_STARTED = 'document.indexing.started',
  DOCUMENT_INDEXING_COMPLETED = 'document.indexing.completed',
  DOCUMENT_INDEXING_FAILED = 'document.indexing.failed',
  
  // 文档搜索
  DOCUMENT_SEARCHED = 'document.searched',
  DOCUMENT_SEARCH_FAILED = 'document.search.failed',
  
  // 集合操作
  COLLECTION_CREATED = 'collection.created',
  COLLECTION_UPDATED = 'collection.updated',
  COLLECTION_DELETED = 'collection.deleted'
}

/**
 * 文档事件数据
 */
export interface DocumentEventData {
  documentId?: string
  collectionId?: string
  fileName?: string
  fileSize?: number
  mimeType?: string
  chunkCount?: number
  processingTime?: number
  searchQuery?: string
  searchResults?: number
}

/**
 * 文档事件
 */
export interface DocumentEvent extends BaseEvent {
  type: DocumentEventType
  data: DocumentEventData
}

// ==================== 向量事件类型 ====================

/**
 * 向量事件类型枚举
 */
export enum VectorEventType {
  // 向量生成
  VECTOR_EMBEDDING_STARTED = 'vector.embedding.started',
  VECTOR_EMBEDDING_COMPLETED = 'vector.embedding.completed',
  VECTOR_EMBEDDING_FAILED = 'vector.embedding.failed',
  
  // 向量存储
  VECTOR_STORED = 'vector.stored',
  VECTOR_UPDATED = 'vector.updated',
  VECTOR_DELETED = 'vector.deleted',
  
  // 向量搜索
  VECTOR_SEARCH_STARTED = 'vector.search.started',
  VECTOR_SEARCH_COMPLETED = 'vector.search.completed',
  VECTOR_SEARCH_FAILED = 'vector.search.failed',
  
  // 向量索引
  VECTOR_INDEX_CREATED = 'vector.index.created',
  VECTOR_INDEX_UPDATED = 'vector.index.updated',
  VECTOR_INDEX_DELETED = 'vector.index.deleted',
  
  // 批量操作
  VECTOR_BATCH_OPERATION_STARTED = 'vector.batch.started',
  VECTOR_BATCH_OPERATION_COMPLETED = 'vector.batch.completed',
  VECTOR_BATCH_OPERATION_FAILED = 'vector.batch.failed'
}

/**
 * 向量事件数据
 */
export interface VectorEventData {
  vectorId?: string
  documentId?: string
  modelName?: string
  dimensions?: number
  similarity?: number
  searchQuery?: string
  resultCount?: number
  batchSize?: number
  indexName?: string
  embeddingTime?: number
}

/**
 * 向量事件
 */
export interface VectorEvent extends BaseEvent {
  type: VectorEventType
  data: VectorEventData
}

// ==================== 图谱事件类型 ====================

/**
 * 图谱事件类型枚举
 */
export enum GraphEventType {
  // 图谱构建
  GRAPH_CONSTRUCTION_STARTED = 'graph.construction.started',
  GRAPH_CONSTRUCTION_COMPLETED = 'graph.construction.completed',
  GRAPH_CONSTRUCTION_FAILED = 'graph.construction.failed',
  
  // 节点操作
  GRAPH_NODE_CREATED = 'graph.node.created',
  GRAPH_NODE_UPDATED = 'graph.node.updated',
  GRAPH_NODE_DELETED = 'graph.node.deleted',
  
  // 边操作
  GRAPH_EDGE_CREATED = 'graph.edge.created',
  GRAPH_EDGE_UPDATED = 'graph.edge.updated',
  GRAPH_EDGE_DELETED = 'graph.edge.deleted',
  
  // 图谱查询
  GRAPH_QUERY_EXECUTED = 'graph.query.executed',
  GRAPH_QUERY_FAILED = 'graph.query.failed',
  
  // 图谱分析
  GRAPH_ANALYSIS_STARTED = 'graph.analysis.started',
  GRAPH_ANALYSIS_COMPLETED = 'graph.analysis.completed',
  GRAPH_ANALYSIS_FAILED = 'graph.analysis.failed'
}

/**
 * 图谱事件数据
 */
export interface GraphEventData {
  graphId?: string
  nodeId?: string
  edgeId?: string
  nodeType?: string
  edgeType?: string
  relationshipType?: string
  queryType?: string
  queryResult?: any
  nodeCount?: number
  edgeCount?: number
  analysisType?: string
  analysisResult?: any
}

/**
 * 图谱事件
 */
export interface GraphEvent extends BaseEvent {
  type: GraphEventType
  data: GraphEventData
}

// ==================== 提示词事件类型 ====================

/**
 * 提示词事件类型枚举
 */
export enum PromptEventType {
  // 提示词管理
  PROMPT_CREATED = 'prompt.created',
  PROMPT_UPDATED = 'prompt.updated',
  PROMPT_DELETED = 'prompt.deleted',
  PROMPT_RESTORED = 'prompt.restored',
  
  // 提示词使用
  PROMPT_EXECUTED = 'prompt.executed',
  PROMPT_EXECUTION_FAILED = 'prompt.execution.failed',
  
  // 模板操作
  PROMPT_TEMPLATE_CREATED = 'prompt.template.created',
  PROMPT_TEMPLATE_UPDATED = 'prompt.template.updated',
  PROMPT_TEMPLATE_DELETED = 'prompt.template.deleted',
  
  // 分类管理
  PROMPT_CATEGORY_CREATED = 'prompt.category.created',
  PROMPT_CATEGORY_UPDATED = 'prompt.category.updated',
  PROMPT_CATEGORY_DELETED = 'prompt.category.deleted',
  
  // 智能推荐
  PROMPT_RECOMMENDATION_GENERATED = 'prompt.recommendation.generated',
  PROMPT_RECOMMENDATION_FAILED = 'prompt.recommendation.failed'
}

/**
 * 提示词事件数据
 */
export interface PromptEventData {
  promptId?: string
  templateId?: string
  categoryId?: string
  promptTitle?: string
  executionTime?: number
  inputTokens?: number
  outputTokens?: number
  modelUsed?: string
  recommendationCount?: number
  usageCount?: number
}

/**
 * 提示词事件
 */
export interface PromptEvent extends BaseEvent {
  type: PromptEventType
  data: PromptEventData
}

// ==================== 系统事件类型 ====================

/**
 * 系统事件类型枚举
 */
export enum SystemEventType {
  // 系统生命周期
  SYSTEM_STARTED = 'system.started',
  SYSTEM_STOPPED = 'system.stopped',
  SYSTEM_RESTARTED = 'system.restarted',
  
  // 数据库操作
  DATABASE_CONNECTED = 'database.connected',
  DATABASE_DISCONNECTED = 'database.disconnected',
  DATABASE_MIGRATION_STARTED = 'database.migration.started',
  DATABASE_MIGRATION_COMPLETED = 'database.migration.completed',
  DATABASE_MIGRATION_FAILED = 'database.migration.failed',
  
  // 备份恢复
  BACKUP_STARTED = 'backup.started',
  BACKUP_COMPLETED = 'backup.completed',
  BACKUP_FAILED = 'backup.failed',
  
  RESTORE_STARTED = 'restore.started',
  RESTORE_COMPLETED = 'restore.completed',
  RESTORE_FAILED = 'restore.failed',
  
  // 性能监控
  PERFORMANCE_WARNING = 'performance.warning',
  PERFORMANCE_CRITICAL = 'performance.critical',
  
  // 配置变更
  CONFIG_UPDATED = 'config.updated',
  CONFIG_RELOAD_REQUIRED = 'config.reload.required'
}

/**
 * 系统事件数据
 */
export interface SystemEventData {
  component?: string
  version?: string
  configKey?: string
  configValue?: any
  backupSize?: number
  backupPath?: string
  migrationVersion?: string
  performanceMetric?: string
  performanceValue?: number
  threshold?: number
}

/**
 * 系统事件
 */
export interface SystemEvent extends BaseEvent {
  type: SystemEventType
  data: SystemEventData
}

// ==================== 事件联合类型 ====================

/**
 * 所有知识库事件的联合类型
 */
export type KnowledgeEvent =
  | DocumentEvent
  | VectorEvent
  | GraphEvent
  | PromptEvent
  | SystemEvent

/**
 * 所有事件类型的联合类型
 */
export type EventType =
  | DocumentEventType
  | VectorEventType
  | GraphEventType
  | PromptEventType
  | SystemEventType

// ==================== 事件处理器接口 ====================

/**
 * 事件处理器接口
 */
export interface EventHandler<T extends BaseEvent = BaseEvent> {
  /** 处理器名称 */
  name: string
  /** 支持的事件类型 */
  eventTypes: string[]
  /** 处理事件 */
  handle(event: T): Promise<void>
  /** 处理器优先级 */
  priority?: number
  /** 是否异步处理 */
  async?: boolean
}

/**
 * 事件监听器配置
 */
export interface EventListenerConfig {
  /** 事件类型模式 */
  eventPattern: string | RegExp
  /** 处理器 */
  handler: EventHandler
  /** 是否只监听一次 */
  once?: boolean
  /** 过滤条件 */
  filter?: (event: BaseEvent) => boolean
}

/**
 * 事件发布器接口
 */
export interface EventPublisher {
  /** 发布事件 */
  publish(event: BaseEvent): Promise<void>
  /** 批量发布事件 */
  publishBatch(events: BaseEvent[]): Promise<void>
  /** 添加事件监听器 */
  addListener(config: EventListenerConfig): void
  /** 移除事件监听器 */
  removeListener(handlerName: string): void
  /** 获取事件历史 */
  getEventHistory(filter?: EventFilter): Promise<BaseEvent[]>
}

/**
 * 事件过滤器
 */
export interface EventFilter {
  /** 事件类型 */
  eventTypes?: string[]
  /** 事件来源 */
  sources?: string[]
  /** 严重级别 */
  severities?: EventSeverity[]
  /** 事件状态 */
  statuses?: EventStatus[]
  /** 时间范围 */
  timeRange?: {
    start: Date
    end: Date
  }
  /** 用户ID */
  userId?: string
  /** 标签 */
  tags?: string[]
  /** 限制数量 */
  limit?: number
  /** 偏移量 */
  offset?: number
}

/**
 * 事件统计信息
 */
export interface EventStatistics {
  /** 总事件数 */
  totalEvents: number
  /** 按类型统计 */
  eventsByType: Record<string, number>
  /** 按严重级别统计 */
  eventsBySeverity: Record<EventSeverity, number>
  /** 按状态统计 */
  eventsByStatus: Record<EventStatus, number>
  /** 按来源统计 */
  eventsBySource: Record<string, number>
  /** 时间范围 */
  timeRange: {
    start: Date
    end: Date
  }
  /** 平均处理时间 */
  averageProcessingTime?: number
}

// ==================== 事件工厂函数 ====================

/**
 * 创建文档事件
 */
export function createDocumentEvent(
  type: DocumentEventType,
  data: DocumentEventData,
  options?: Partial<Omit<BaseEvent, 'type'>>
): DocumentEvent {
  return {
    id: options?.id || crypto.randomUUID(),
    type,
    timestamp: options?.timestamp || new Date(),
    source: options?.source || 'document-manager',
    severity: options?.severity || EventSeverity.INFO,
    status: options?.status || EventStatus.COMPLETED,
    message: options?.message || `Document event: ${type}`,
    data,
    metadata: options?.metadata,
    userId: options?.userId,
    duration: options?.duration,
    error: options?.error,
    tags: options?.tags
  }
}

/**
 * 创建向量事件
 */
export function createVectorEvent(
  type: VectorEventType,
  data: VectorEventData,
  options?: Partial<Omit<BaseEvent, 'type'>>
): VectorEvent {
  return {
    id: options?.id || crypto.randomUUID(),
    type,
    timestamp: options?.timestamp || new Date(),
    source: options?.source || 'vector-manager',
    severity: options?.severity || EventSeverity.INFO,
    status: options?.status || EventStatus.COMPLETED,
    message: options?.message || `Vector event: ${type}`,
    data,
    metadata: options?.metadata,
    userId: options?.userId,
    duration: options?.duration,
    error: options?.error,
    tags: options?.tags
  }
}

/**
 * 创建图谱事件
 */
export function createGraphEvent(
  type: GraphEventType,
  data: GraphEventData,
  options?: Partial<Omit<BaseEvent, 'type'>>
): GraphEvent {
  return {
    id: options?.id || crypto.randomUUID(),
    type,
    timestamp: options?.timestamp || new Date(),
    source: options?.source || 'graph-manager',
    severity: options?.severity || EventSeverity.INFO,
    status: options?.status || EventStatus.COMPLETED,
    message: options?.message || `Graph event: ${type}`,
    data,
    metadata: options?.metadata,
    userId: options?.userId,
    duration: options?.duration,
    error: options?.error,
    tags: options?.tags
  }
}

/**
 * 创建提示词事件
 */
export function createPromptEvent(
  type: PromptEventType,
  data: PromptEventData,
  options?: Partial<Omit<BaseEvent, 'type'>>
): PromptEvent {
  return {
    id: options?.id || crypto.randomUUID(),
    type,
    timestamp: options?.timestamp || new Date(),
    source: options?.source || 'prompt-manager',
    severity: options?.severity || EventSeverity.INFO,
    status: options?.status || EventStatus.COMPLETED,
    message: options?.message || `Prompt event: ${type}`,
    data,
    metadata: options?.metadata,
    userId: options?.userId,
    duration: options?.duration,
    error: options?.error,
    tags: options?.tags
  }
}

/**
 * 创建系统事件
 */
export function createSystemEvent(
  type: SystemEventType,
  data: SystemEventData,
  options?: Partial<Omit<BaseEvent, 'type'>>
): SystemEvent {
  return {
    id: options?.id || crypto.randomUUID(),
    type,
    timestamp: options?.timestamp || new Date(),
    source: options?.source || 'system',
    severity: options?.severity || EventSeverity.INFO,
    status: options?.status || EventStatus.COMPLETED,
    message: options?.message || `System event: ${type}`,
    data,
    metadata: options?.metadata,
    userId: options?.userId,
    duration: options?.duration,
    error: options?.error,
    tags: options?.tags
  }
}


