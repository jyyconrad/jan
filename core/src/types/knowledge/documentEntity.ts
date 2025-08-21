/**
 * 文档实体类型定义
 * 用于管理各种文档、学习资料等知识内容
 */

/**
 * 文档类型枚举
 */
export enum DocumentType {
  PDF = 'pdf',
  WORD = 'word',
  MARKDOWN = 'markdown',
  TEXT = 'text',
  CODE = 'code',
  WEB_PAGE = 'web_page',
  IMAGE = 'image',
  VIDEO = 'video',
  AUDIO = 'audio'
}

/**
 * 文档状态枚举
 */
export enum DocumentStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  INDEXED = 'indexed',
  FAILED = 'failed',
  ARCHIVED = 'archived'
}

/**
 * 文档标签类型
 * @stored
 */
export type Tag = {
  /** 标签唯一标识符 */
  id: string
  /** 标签名称 */
  name: string
  /** 标签颜色（十六进制） */
  color?: string
  /** 标签描述 */
  description?: string
  /** 创建时间戳 */
  created: number
  /** 更新时间戳 */
  updated: number
  /** 使用次数统计 */
  usage_count: number
}

/**
 * 文档集合类型
 * @stored
 */
export type Collection = {
  /** 集合唯一标识符 */
  id: string
  /** 对象类型标识 */
  object: string
  /** 集合名称 */
  name: string
  /** 集合描述 */
  description?: string
  /** 集合图标 */
  icon?: string
  /** 父集合ID（支持层级结构） */
  parent_id?: string
  /** 集合标签 */
  tags: string[]
  /** 文档数量 */
  document_count: number
  /** 创建时间戳 */
  created: number
  /** 更新时间戳 */
  updated: number
  /** 集合配置 */
  settings: CollectionSettings
  /** 扩展元数据 */
  metadata?: Record<string, unknown>
}

/**
 * 集合配置类型
 */
export type CollectionSettings = {
  /** 是否自动索引新文档 */
  auto_index?: boolean
  /** 文档分块大小 */
  chunk_size?: number
  /** 分块重叠大小 */
  chunk_overlap?: number
  /** 向量化模型 */
  embedding_model?: string
  /** 是否启用全文搜索 */
  enable_full_text_search?: boolean
  /** 是否启用语义搜索 */
  enable_semantic_search?: boolean
}

/**
 * 文档实体类型
 * @stored
 */
export type Document = {
  /** 文档唯一标识符 */
  id: string
  /** 对象类型标识 */
  object: string
  /** 文档标题 */
  title: string
  /** 文档类型 */
  type: DocumentType
  /** 文档状态 */
  status: DocumentStatus
  /** 文件路径或URL */
  source: string
  /** 文件大小（字节） */
  size: number
  /** 文档内容摘要 */
  summary?: string
  /** 所属集合ID */
  collection_id: string
  /** 文档标签 */
  tags: string[]
  /** 创建时间戳 */
  created: number
  /** 更新时间戳 */
  updated: number
  /** 最后访问时间戳 */
  last_accessed?: number
  /** 文档元数据 */
  metadata: DocumentMetadata
  /** 处理配置 */
  processing_config?: DocumentProcessingConfig
  /** 扩展属性 */
  extra?: Record<string, unknown>
}

/**
 * 文档元数据类型
 */
export type DocumentMetadata = {
  /** 文件名 */
  filename: string
  /** MIME类型 */
  mime_type: string
  /** 文档语言 */
  language?: string
  /** 作者信息 */
  author?: string
  /** 创建日期 */
  creation_date?: string
  /** 修改日期 */
  modification_date?: string
  /** 页数（适用于PDF等） */
  page_count?: number
  /** 字符数 */
  char_count?: number
  /** 词数 */
  word_count?: number
  /** 文档版本 */
  version?: string
  /** 文档哈希值 */
  hash?: string
  /** 编码格式 */
  encoding?: string
}

/**
 * 文档处理配置类型
 */
export type DocumentProcessingConfig = {
  /** 是否提取文本 */
  extract_text?: boolean
  /** 是否提取图片 */
  extract_images?: boolean
  /** 是否提取表格 */
  extract_tables?: boolean
  /** 是否进行OCR */
  enable_ocr?: boolean
  /** 分块策略 */
  chunking_strategy?: ChunkingStrategy
  /** 自定义分块参数 */
  custom_chunk_params?: Record<string, unknown>
}

/**
 * 分块策略枚举
 */
export enum ChunkingStrategy {
  FIXED_SIZE = 'fixed_size',
  SENTENCE = 'sentence',
  PARAGRAPH = 'paragraph',
  SEMANTIC = 'semantic',
  CUSTOM = 'custom'
}

/**
 * 文档分块类型
 * @stored
 */
export type DocumentChunk = {
  /** 分块唯一标识符 */
  id: string
  /** 所属文档ID */
  document_id: string
  /** 分块序号 */
  chunk_index: number
  /** 分块内容 */
  content: string
  /** 分块标题（如果有） */
  title?: string
  /** 分块在原文档中的位置 */
  start_offset: number
  /** 分块结束位置 */
  end_offset: number
  /** 分块字符数 */
  char_count: number
  /** 分块词数 */
  word_count: number
  /** 分块向量ID */
  vector_id?: string
  /** 创建时间戳 */
  created: number
  /** 分块元数据 */
  metadata?: Record<string, unknown>
}

/**
 * 文档搜索结果类型
 */
export type DocumentSearchResult = {
  /** 文档信息 */
  document: Document
  /** 匹配的分块 */
  chunks: DocumentChunk[]
  /** 相似度分数 */
  score: number
  /** 匹配类型 */
  match_type: 'full_text' | 'semantic' | 'hybrid'
  /** 高亮信息 */
  highlights?: string[]
}

/**
 * 文档统计信息类型
 */
export type DocumentStats = {
  /** 总文档数 */
  total_documents: number
  /** 各类型文档数量 */
  documents_by_type: Record<DocumentType, number>
  /** 各状态文档数量 */
  documents_by_status: Record<DocumentStatus, number>
  /** 总存储大小 */
  total_size: number
  /** 总分块数 */
  total_chunks: number
  /** 最近更新时间 */
  last_updated: number
}
