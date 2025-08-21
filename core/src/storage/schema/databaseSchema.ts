/**
 * 数据库表结构定义
 * 支持多数据库后端的统一表结构设计
 */

/**
 * 基础表字段
 */
export interface BaseTableFields {
  id: string;
  created_at: string;
  updated_at?: string;
}

/**
 * 文档表结构
 */
export interface DocumentTable extends BaseTableFields {
  title: string;
  content: string;
  content_type: string;
  file_path?: string;
  file_size?: number;
  file_hash?: string;
  collection_id?: string;
  metadata: string; // JSON string
  status: 'active' | 'archived' | 'deleted';
  language?: string;
  author?: string;
  source_url?: string;
  word_count?: number;
  character_count?: number;
  processing_status: 'pending' | 'processing' | 'completed' | 'failed';
  processing_error?: string;
}

/**
 * 文档块表结构
 */
export interface DocumentChunkTable extends BaseTableFields {
  document_id: string;
  content: string;
  chunk_index: number;
  start_position: number;
  end_position: number;
  token_count?: number;
  metadata: string; // JSON string
  embedding_id?: string;
}

/**
 * 集合表结构
 */
export interface CollectionTable extends BaseTableFields {
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  parent_id?: string;
  metadata: string; // JSON string
  document_count: number;
  is_system: boolean;
  sort_order: number;
}

/**
 * 标签表结构
 */
export interface TagTable extends BaseTableFields {
  name: string;
  color?: string;
  description?: string;
  category?: string;
  usage_count: number;
  is_system: boolean;
}

/**
 * 文档标签关联表结构
 */
export interface DocumentTagTable {
  document_id: string;
  tag_id: string;
  created_at: string;
}

/**
 * 向量表结构
 */
export interface VectorTable extends BaseTableFields {
  embedding: string; // JSON array of numbers
  dimensions: number;
  model_name: string;
  model_version?: string;
  source_id: string; // 关联的文档或块ID
  source_type: 'document' | 'chunk' | 'custom';
  metadata: string; // JSON string
  norm?: number;
  index_status: 'pending' | 'indexed' | 'failed';
}

/**
 * 向量索引表结构
 */
export interface VectorIndexTable extends BaseTableFields {
  name: string;
  index_type: 'hnsw' | 'ivf' | 'flat';
  dimensions: number;
  distance_metric: 'cosine' | 'euclidean' | 'dot_product';
  parameters: string; // JSON string
  status: 'building' | 'ready' | 'error';
  vector_count: number;
  memory_usage?: number;
}

/**
 * 知识图谱表结构
 */
export interface KnowledgeGraphTable extends BaseTableFields {
  name: string;
  description?: string;
  graph_type: 'document' | 'entity' | 'concept' | 'custom';
  metadata: string; // JSON string
  node_count: number;
  edge_count: number;
  is_directed: boolean;
  visualization_config: string; // JSON string
}

/**
 * 图节点表结构
 */
export interface GraphNodeTable extends BaseTableFields {
  graph_id: string;
  label: string;
  node_type: string;
  properties: string; // JSON string
  position_x?: number;
  position_y?: number;
  size?: number;
  color?: string;
  source_id?: string; // 关联的文档或实体ID
  source_type?: string;
  degree: number;
  pagerank_score?: number;
  centrality_score?: number;
}

/**
 * 图边表结构
 */
export interface GraphEdgeTable extends BaseTableFields {
  graph_id: string;
  source_node_id: string;
  target_node_id: string;
  edge_type: string;
  weight?: number;
  properties: string; // JSON string
  confidence_score?: number;
  source_text?: string; // 提取关系的原文
  extraction_method?: string;
}

/**
 * 提示词表结构
 */
export interface PromptTable extends BaseTableFields {
  title: string;
  content: string;
  description?: string;
  category_id?: string;
  tags: string; // JSON array of strings
  language: string;
  model_compatibility: string; // JSON array of strings
  parameters: string; // JSON string
  examples: string; // JSON array
  version: string;
  is_public: boolean;
  is_system: boolean;
  author?: string;
  usage_count: number;
  rating_sum: number;
  rating_count: number;
  last_used_at?: string;
}

/**
 * 提示词模板表结构
 */
export interface PromptTemplateTable extends BaseTableFields {
  name: string;
  description?: string;
  template: string;
  variables: string; // JSON array of variable definitions
  category_id?: string;
  is_system: boolean;
  usage_count: number;
  validation_schema?: string; // JSON schema for variables
}

/**
 * 提示词分类表结构
 */
export interface PromptCategoryTable extends BaseTableFields {
  name: string;
  description?: string;
  color?: string;
  icon?: string;
  parent_id?: string;
  sort_order: number;
  prompt_count: number;
}

/**
 * 提示词使用记录表结构
 */
export interface PromptUsageTable extends BaseTableFields {
  prompt_id: string;
  user_id?: string;
  context_id?: string;
  execution_time: number;
  success: boolean;
  error_message?: string;
  input_tokens?: number;
  output_tokens?: number;
  cost?: number;
  rating?: number;
  feedback?: string;
  metadata: string; // JSON string
}

/**
 * 系统配置表结构
 */
export interface SystemConfigTable extends BaseTableFields {
  key: string;
  value: string;
  value_type: 'string' | 'number' | 'boolean' | 'json';
  description?: string;
  is_system: boolean;
  is_encrypted: boolean;
}

/**
 * 数据迁移记录表结构
 */
export interface MigrationTable {
  version: string;
  description: string;
  executed_at: string;
  execution_time: number;
  success: boolean;
  error_message?: string;
}

/**
 * 备份记录表结构
 */
export interface BackupTable extends BaseTableFields {
  name: string;
  file_path: string;
  file_size: number;
  backup_type: 'full' | 'incremental' | 'schema';
  compression: 'none' | 'gzip' | 'bzip2';
  checksum: string;
  status: 'creating' | 'completed' | 'failed';
  metadata: string; // JSON string
}

/**
 * 性能监控表结构
 */
export interface PerformanceLogTable extends BaseTableFields {
  operation: string;
  table_name?: string;
  execution_time: number;
  memory_usage?: number;
  cpu_usage?: number;
  io_reads?: number;
  io_writes?: number;
  cache_hits?: number;
  cache_misses?: number;
  error_message?: string;
  metadata: string; // JSON string
}

/**
 * 数据库表定义映射
 */
export const TABLE_SCHEMAS = {
  // 文档相关表
  documents: 'documents',
  document_chunks: 'document_chunks',
  collections: 'collections',
  tags: 'tags',
  document_tags: 'document_tags',
  
  // 向量相关表
  vectors: 'vectors',
  vector_indices: 'vector_indices',
  
  // 图谱相关表
  knowledge_graphs: 'knowledge_graphs',
  graph_nodes: 'graph_nodes',
  graph_edges: 'graph_edges',
  
  // 提示词相关表
  prompts: 'prompts',
  prompt_templates: 'prompt_templates',
  prompt_categories: 'prompt_categories',
  prompt_usage: 'prompt_usage',
  
  // 系统表
  system_config: 'system_config',
  migrations: 'migrations',
  backups: 'backups',
  performance_logs: 'performance_logs'
} as const;

/**
 * 索引定义
 */
export interface IndexDefinition {
  name: string;
  table: string;
  columns: string[];
  unique?: boolean;
  partial?: string; // 部分索引条件
}

/**
 * 预定义索引
 */
export const PREDEFINED_INDICES: IndexDefinition[] = [
  // 文档表索引
  { name: 'idx_documents_collection_id', table: 'documents', columns: ['collection_id'] },
  { name: 'idx_documents_status', table: 'documents', columns: ['status'] },
  { name: 'idx_documents_created_at', table: 'documents', columns: ['created_at'] },
  { name: 'idx_documents_file_hash', table: 'documents', columns: ['file_hash'], unique: true },
  
  // 文档块表索引
  { name: 'idx_document_chunks_document_id', table: 'document_chunks', columns: ['document_id'] },
  { name: 'idx_document_chunks_embedding_id', table: 'document_chunks', columns: ['embedding_id'] },
  
  // 向量表索引
  { name: 'idx_vectors_source', table: 'vectors', columns: ['source_id', 'source_type'] },
  { name: 'idx_vectors_model', table: 'vectors', columns: ['model_name', 'model_version'] },
  { name: 'idx_vectors_dimensions', table: 'vectors', columns: ['dimensions'] },
  
  // 图节点表索引
  { name: 'idx_graph_nodes_graph_id', table: 'graph_nodes', columns: ['graph_id'] },
  { name: 'idx_graph_nodes_type', table: 'graph_nodes', columns: ['node_type'] },
  { name: 'idx_graph_nodes_source', table: 'graph_nodes', columns: ['source_id', 'source_type'] },
  
  // 图边表索引
  { name: 'idx_graph_edges_graph_id', table: 'graph_edges', columns: ['graph_id'] },
  { name: 'idx_graph_edges_source', table: 'graph_edges', columns: ['source_node_id'] },
  { name: 'idx_graph_edges_target', table: 'graph_edges', columns: ['target_node_id'] },
  { name: 'idx_graph_edges_type', table: 'graph_edges', columns: ['edge_type'] },
  
  // 提示词表索引
  { name: 'idx_prompts_category_id', table: 'prompts', columns: ['category_id'] },
  { name: 'idx_prompts_language', table: 'prompts', columns: ['language'] },
  { name: 'idx_prompts_public', table: 'prompts', columns: ['is_public'] },
  { name: 'idx_prompts_usage_count', table: 'prompts', columns: ['usage_count'] },
  
  // 提示词使用记录索引
  { name: 'idx_prompt_usage_prompt_id', table: 'prompt_usage', columns: ['prompt_id'] },
  { name: 'idx_prompt_usage_created_at', table: 'prompt_usage', columns: ['created_at'] },
  
  // 系统表索引
  { name: 'idx_system_config_key', table: 'system_config', columns: ['key'], unique: true },
  { name: 'idx_migrations_version', table: 'migrations', columns: ['version'], unique: true },
  { name: 'idx_performance_logs_operation', table: 'performance_logs', columns: ['operation'] },
  { name: 'idx_performance_logs_created_at', table: 'performance_logs', columns: ['created_at'] }
];

/**
 * 外键约束定义
 */
export interface ForeignKeyDefinition {
  name: string;
  table: string;
  column: string;
  referencedTable: string;
  referencedColumn: string;
  onDelete?: 'CASCADE' | 'SET NULL' | 'RESTRICT';
  onUpdate?: 'CASCADE' | 'SET NULL' | 'RESTRICT';
}

/**
 * 预定义外键约束
 */
export const FOREIGN_KEY_CONSTRAINTS: ForeignKeyDefinition[] = [
  // 文档相关外键
  {
    name: 'fk_documents_collection',
    table: 'documents',
    column: 'collection_id',
    referencedTable: 'collections',
    referencedColumn: 'id',
    onDelete: 'SET NULL'
  },
  {
    name: 'fk_document_chunks_document',
    table: 'document_chunks',
    column: 'document_id',
    referencedTable: 'documents',
    referencedColumn: 'id',
    onDelete: 'CASCADE'
  },
  {
    name: 'fk_document_tags_document',
    table: 'document_tags',
    column: 'document_id',
    referencedTable: 'documents',
    referencedColumn: 'id',
    onDelete: 'CASCADE'
  },
  {
    name: 'fk_document_tags_tag',
    table: 'document_tags',
    column: 'tag_id',
    referencedTable: 'tags',
    referencedColumn: 'id',
    onDelete: 'CASCADE'
  },
  
  // 集合层级关系
  {
    name: 'fk_collections_parent',
    table: 'collections',
    column: 'parent_id',
    referencedTable: 'collections',
    referencedColumn: 'id',
    onDelete: 'SET NULL'
  },
  
  // 图谱相关外键
  // 图谱相关外键
  {
    name: 'fk_graph_nodes_graph',
    table: 'graph_nodes',
    column: 'graph_id',
    referencedTable: 'knowledge_graphs',
    referencedColumn: 'id',
    onDelete: 'CASCADE'
  },
  {
    name: 'fk_graph_edges_graph',
    table: 'graph_edges',
    column: 'graph_id',
    referencedTable: 'knowledge_graphs',
    referencedColumn: 'id',
    onDelete: 'CASCADE'
  },
  {
    name: 'fk_graph_edges_source_node',
    table: 'graph_edges',
    column: 'source_node_id',
    referencedTable: 'graph_nodes',
    referencedColumn: 'id',
    onDelete: 'CASCADE'
  },
  {
    name: 'fk_graph_edges_target_node',
    table: 'graph_edges',
    column: 'target_node_id',
    referencedTable: 'graph_nodes',
    referencedColumn: 'id',
    onDelete: 'CASCADE'
  },
  
  // 提示词相关外键
  {
    name: 'fk_prompts_category',
    table: 'prompts',
    column: 'category_id',
    referencedTable: 'prompt_categories',
    referencedColumn: 'id',
    onDelete: 'SET NULL'
  },
  {
    name: 'fk_prompt_templates_category',
    table: 'prompt_templates',
    column: 'category_id',
    referencedTable: 'prompt_categories',
    referencedColumn: 'id',
    onDelete: 'SET NULL'
  },
  {
    name: 'fk_prompt_categories_parent',
    table: 'prompt_categories',
    column: 'parent_id',
    referencedTable: 'prompt_categories',
    referencedColumn: 'id',
    onDelete: 'SET NULL'
  },
  {
    name: 'fk_prompt_usage_prompt',
    table: 'prompt_usage',
    column: 'prompt_id',
    referencedTable: 'prompts',
    referencedColumn: 'id',
    onDelete: 'CASCADE'
  }
];

/**
 * 数据库表创建顺序
 * 根据外键依赖关系确定创建顺序
 */
export const TABLE_CREATION_ORDER = [
  // 基础表（无外键依赖）
  'collections',
  'tags',
  'knowledge_graphs',
  'prompt_categories',
  'system_config',
  'migrations',
  
  // 依赖基础表的表
  'documents',
  'prompts',
  'prompt_templates',
  'graph_nodes',
  'backups',
  'performance_logs',
  
  // 依赖多个表的关联表
  'document_chunks',
  'document_tags',
  'vectors',
  'vector_indices',
  'graph_edges',
  'prompt_usage'
] as const;

/**
 * 数据库表删除顺序（与创建顺序相反）
 */
export const TABLE_DELETION_ORDER = [...TABLE_CREATION_ORDER].reverse();

/**
 * 表结构版本
 */
export const SCHEMA_VERSION = '1.0.0';

/**
 * 表结构变更历史
 */
export const SCHEMA_MIGRATIONS = [
  {
    version: '1.0.0',
    description: '初始数据库表结构',
    timestamp: '2025-01-01T00:00:00Z'
  }
] as const;
