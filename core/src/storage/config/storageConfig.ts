/**
 * 通用存储配置抽象
 * 支持多种数据库后端的统一配置接口
 * 
 * 设计理念：
 * 1. 抽象存储层，支持多种后端（DuckDB、SQLite、PostgreSQL等）
 * 2. 统一的配置接口，便于切换数据库
 * 3. 性能优先，核心操作通过 Rust FFI 实现
 * 4. 类型安全，完整的 TypeScript 类型定义
 */

// ==================== 存储引擎枚举 ====================

/**
 * 存储引擎类型
 */
export enum StorageEngine {
  DUCKDB = 'duckdb',
  QDRANT = 'qdrant',
  SQLITE = 'sqlite',
  POSTGRESQL = 'postgresql'
}

/**
 * 距离度量类型
 */
export enum DistanceMetric {
  COSINE = 'cosine',
  EUCLIDEAN = 'euclidean',
  MANHATTAN = 'manhattan',
  DOT_PRODUCT = 'dot'
}

/**
 * 向量索引类型
 */
export enum VectorIndexType {
  HNSW = 'hnsw',
  IVF = 'ivf',
  FLAT = 'flat'
}

/**
 * 图算法类型
 */
export enum GraphAlgorithmType {
  PAGERANK = 'pagerank',
  COMMUNITY_DETECTION = 'community_detection',
  SHORTEST_PATH = 'shortest_path',
  CENTRALITY = 'centrality'
}

// ==================== 基础配置接口 ====================

/**
 * 基础数据库配置
 */
export interface BaseDBConfig {
  /** 存储引擎类型 */
  engine: StorageEngine
  /** 数据库文件路径 */
  dbPath: string
  /** 是否启用内存模式 */
  inMemory?: boolean
  /** 连接池大小 */
  poolSize?: number
  /** 查询超时时间(毫秒) */
  queryTimeout?: number
  /** 性能配置 */
  performance?: PerformanceConfig
  /** 备份配置 */
  backup?: BackupConfig
}

/**
 * 向量存储配置
 */
export interface VectorConfig {
  /** 是否启用向量搜索 */
  enabled: boolean
  /** 默认向量维度 */
  defaultDimensions: number
  /** 默认距离度量 */
  defaultMetric: DistanceMetric
  /** 索引类型 */
  indexType: VectorIndexType
  /** HNSW 参数 */
  hnswParams?: HNSWParams
  /** IVF 参数 */
  ivfParams?: IVFParams
  /** 批处理大小 */
  batchSize?: number
  /** 向量缓存大小 */
  cacheSize?: number
}

/**
 * 图存储配置
 */
export interface GraphConfig {
  /** 是否启用图存储 */
  enabled: boolean
  /** 最大节点数 */
  maxNodes?: number
  /** 最大边数 */
  maxEdges?: number
  /** 是否启用图索引 */
  enableIndex?: boolean
  /** 图算法配置 */
  algorithms?: GraphAlgorithmConfig
  /** 图缓存配置 */
  cache?: GraphCacheConfig
}

/**
 * 文档存储配置
 */
export interface DocumentConfig {
  /** 是否启用全文搜索 */
  enableFullTextSearch: boolean
  /** 支持的文档格式 */
  supportedFormats: string[]
  /** 最大文档大小(MB) */
  maxDocumentSize: number
  /** 文档分块配置 */
  chunking?: ChunkingConfig
  /** 文档索引配置 */
  indexing?: DocumentIndexConfig
}

// ==================== 详细参数配置 ====================

/**
 * HNSW 参数
 */
export interface HNSWParams {
  /** 构建时的候选数量 */
  efConstruction: number
  /** 最大连接数 */
  maxConnections: number
  /** 搜索时的候选数量 */
  ef?: number
  /** 随机种子 */
  seed?: number
}

/**
 * IVF 参数
 */
export interface IVFParams {
  /** 聚类中心数量 */
  nLists: number
  /** 搜索时检查的聚类数量 */
  nProbes: number
  /** 训练样本数量 */
  trainingSamples?: number
}

/**
 * 图算法配置
 */
export interface GraphAlgorithmConfig {
  /** 启用的算法类型 */
  enabledAlgorithms: GraphAlgorithmType[]
  /** PageRank 参数 */
  pageRankParams?: {
    dampingFactor: number
    maxIterations: number
    tolerance: number
  }
  /** 社区检测参数 */
  communityDetectionParams?: {
    resolution: number
    randomSeed?: number
  }
}

/**
 * 图缓存配置
 */
export interface GraphCacheConfig {
  /** 节点缓存大小 */
  nodeCacheSize: number
  /** 边缓存大小 */
  edgeCacheSize: number
  /** 路径缓存大小 */
  pathCacheSize: number
  /** 缓存过期时间(秒) */
  ttl: number
}

/**
 * 文档分块配置
 */
export interface ChunkingConfig {
  /** 分块策略 */
  strategy: 'fixed' | 'semantic' | 'recursive'
  /** 分块大小 */
  chunkSize: number
  /** 分块重叠 */
  chunkOverlap: number
  /** 最小分块大小 */
  minChunkSize: number
}

/**
 * 文档索引配置
 */
export interface DocumentIndexConfig {
  /** 是否启用内容索引 */
  enableContentIndex: boolean
  /** 是否启用元数据索引 */
  enableMetadataIndex: boolean
  /** 索引更新策略 */
  updateStrategy: 'immediate' | 'batch' | 'scheduled'
  /** 批处理大小 */
  batchSize?: number
}

/**
 * 性能配置
 */
export interface PerformanceConfig {
  /** 内存限制(MB) */
  memoryLimit?: number
  /** 线程数 */
  threads?: number
  /** 批处理大小 */
  batchSize?: number
  /** 缓存大小(MB) */
  cacheSize?: number
  /** 是否启用并行处理 */
  enableParallel?: boolean
  /** 是否启用预写日志 */
  enableWAL?: boolean
  /** 检查点间隔(秒) */
  checkpointInterval?: number
}

/**
 * 备份配置
 */
export interface BackupConfig {
  /** 是否启用自动备份 */
  autoBackup: boolean
  /** 备份间隔(小时) */
  backupInterval: number
  /** 备份保留数量 */
  retentionCount: number
  /** 备份目录 */
  backupDir: string
  /** 压缩备份 */
  compress: boolean
  /** 增量备份 */
  incremental?: boolean
}

// ==================== 完整存储配置 ====================

/**
 * 完整存储配置
 */
export interface StorageConfig {
  /** 基础数据库配置 */
  database: BaseDBConfig
  /** 向量存储配置 */
  vector: VectorConfig
  /** 图存储配置 */
  graph: GraphConfig
  /** 文档存储配置 */
  document: DocumentConfig
}

/**
 * DuckDB 特定配置
 */
export interface DuckDBConfig extends BaseDBConfig {
  engine: StorageEngine.DUCKDB
  /** 是否启用VSS扩展 */
  enableVSS?: boolean
  /** DuckDB特定设置 */
  duckdbSettings?: Record<string, string | number | boolean>
  /** 扩展配置 */
  extensions?: string[]
}

/**
 * SQLite 特定配置
 */
export interface SQLiteConfig extends BaseDBConfig {
  engine: StorageEngine.SQLITE
  /** 是否启用FTS5全文搜索 */
  enableFTS5?: boolean
  /** 是否启用JSON扩展 */
  enableJSON?: boolean
  /** 是否启用数学扩展 */
  enableMath?: boolean
  /** 是否启用向量扩展 */
  enableVector?: boolean
  /** SQLite特定设置 */
  sqliteSettings?: Record<string, string | number | boolean>
  /** 向量配置 */
  vectorConfig?: SQLiteVectorConfig
}

/**
 * SQLite 向量配置
 */
export interface SQLiteVectorConfig {
  /** 默认向量维度 */
  defaultDimensions: number
  /** 默认距离度量 */
  defaultMetric: string
  /** 索引类型 */
  indexType: string
  /** HNSW 参数 */
  hnswParams?: SQLiteHNSWParams
}

/**
 * SQLite HNSW 参数
 */
export interface SQLiteHNSWParams {
  /** 构建时的候选数量 */
  efConstruction: number
  /** 最大连接数 */
  maxConnections: number
  /** 搜索时的候选数量 */
  ef?: number
}

/**
 * PostgreSQL 特定配置
 */
export interface PostgreSQLConfig extends BaseDBConfig {
  engine: StorageEngine.POSTGRESQL
  /** 主机地址 */
  host: string
  /** 端口 */
  port: number
  /** 数据库名 */
  database: string
  /** 用户名 */
  username: string
  /** 密码 */
  password: string
  /** 是否启用pgvector */
  enablePgVector?: boolean
}

// ==================== 默认配置 ====================

/**
 * 默认向量配置
 */
export const DEFAULT_VECTOR_CONFIG: VectorConfig = {
  enabled: true,
  defaultDimensions: 1536,
  defaultMetric: DistanceMetric.COSINE,
  indexType: VectorIndexType.HNSW,
  hnswParams: {
    efConstruction: 200,
    maxConnections: 16,
    ef: 100
  },
  batchSize: 1000,
  cacheSize: 256
}

/**
 * 默认图配置
 */
export const DEFAULT_GRAPH_CONFIG: GraphConfig = {
  enabled: true,
  maxNodes: 1000000,
  maxEdges: 10000000,
  enableIndex: true,
  algorithms: {
    enabledAlgorithms: [
      GraphAlgorithmType.PAGERANK,
      GraphAlgorithmType.COMMUNITY_DETECTION,
      GraphAlgorithmType.SHORTEST_PATH
    ],
    pageRankParams: {
      dampingFactor: 0.85,
      maxIterations: 100,
      tolerance: 1e-6
    }
  },
  cache: {
    nodeCacheSize: 10000,
    edgeCacheSize: 50000,
    pathCacheSize: 1000,
    ttl: 3600
  }
}

/**
 * 默认文档配置
 */
export const DEFAULT_DOCUMENT_CONFIG: DocumentConfig = {
  enableFullTextSearch: true,
  supportedFormats: ['txt', 'md', 'pdf', 'docx', 'html'],
  maxDocumentSize: 100,
  chunking: {
    strategy: 'semantic',
    chunkSize: 1000,
    chunkOverlap: 200,
    minChunkSize: 100
  },
  indexing: {
    enableContentIndex: true,
    enableMetadataIndex: true,
    updateStrategy: 'batch',
    batchSize: 100
  }
}

/**
 * 默认性能配置
 */
export const DEFAULT_PERFORMANCE_CONFIG: PerformanceConfig = {
  memoryLimit: 1024,
  threads: 4,
  batchSize: 1000,
  cacheSize: 256,
  enableParallel: true,
  enableWAL: true,
  checkpointInterval: 300
}

/**
 * 默认备份配置
 */
export const DEFAULT_BACKUP_CONFIG: BackupConfig = {
  autoBackup: true,
  backupInterval: 24,
  retentionCount: 7,
  backupDir: './data/backups',
  compress: true,
  incremental: true
}

/**
 * 默认 DuckDB 配置
 */
export const DEFAULT_DUCKDB_CONFIG: DuckDBConfig = {
  engine: StorageEngine.DUCKDB,
  dbPath: './data/knowledge.db',
  inMemory: false,
  poolSize: 5,
  queryTimeout: 30000,
  performance: DEFAULT_PERFORMANCE_CONFIG,
  backup: DEFAULT_BACKUP_CONFIG,
  enableVSS: true,
  extensions: ['vss', 'fts'],
  duckdbSettings: {
    'memory_limit': '1GB',
    'threads': 4,
    'enable_progress_bar': false
  }
}

/**
 * 默认 SQLite 配置
 */
export const DEFAULT_SQLITE_CONFIG: SQLiteConfig = {
  engine: StorageEngine.SQLITE,
  dbPath: './data/knowledge.sqlite',
  inMemory: false,
  poolSize: 3,
  queryTimeout: 15000,
  performance: DEFAULT_PERFORMANCE_CONFIG,
  backup: DEFAULT_BACKUP_CONFIG,
  enableFTS5: true,
  enableJSON: true,
  enableMath: false,
  enableVector: true,
  sqliteSettings: {
    'journal_mode': 'WAL',
    'synchronous': 'NORMAL',
    'cache_size': -2000,
    'temp_store': 'MEMORY',
    'mmap_size': 268435456,
    'page_size': 4096,
    'foreign_keys': 'ON',
    'auto_vacuum': 'INCREMENTAL'
  },
  vectorConfig: {
    defaultDimensions: 1536,
    defaultMetric: 'cosine',
    indexType: 'hnsw',
    hnswParams: {
      efConstruction: 200,
      maxConnections: 16,
      ef: 100
    }
  }
}

/**
 * 默认完整存储配置
 */
export const DEFAULT_STORAGE_CONFIG: StorageConfig = {
  database: DEFAULT_DUCKDB_CONFIG,
  vector: DEFAULT_VECTOR_CONFIG,
  graph: DEFAULT_GRAPH_CONFIG,
  document: DEFAULT_DOCUMENT_CONFIG
}

// ==================== 配置验证函数 ====================

/**
 * 验证存储配置
 */
export function validateStorageConfig(config: StorageConfig): string[] {
  const errors: string[] = []

  // 验证数据库配置
  errors.push(...validateDatabaseConfig(config.database))

  // 验证向量配置
  if (config.vector.enabled) {
    errors.push(...validateVectorConfig(config.vector))
  }

  // 验证图配置
  if (config.graph.enabled) {
    errors.push(...validateGraphConfig(config.graph))
  }

  // 验证文档配置
  errors.push(...validateDocumentConfig(config.document))

  return errors
}

/**
 * 验证数据库配置
 */
export function validateDatabaseConfig(config: BaseDBConfig): string[] {
  const errors: string[] = []

  if (!config.dbPath && !config.inMemory) {
    errors.push('必须指定 dbPath 或启用 inMemory 模式')
  }

  if (config.poolSize && config.poolSize < 1) {
    errors.push('连接池大小必须大于 0')
  }

  if (config.queryTimeout && config.queryTimeout < 1000) {
    errors.push('查询超时时间不能少于 1000ms')
  }

  return errors
}

/**
 * 验证 SQLite 配置
 */
export function validateSQLiteConfig(config: SQLiteConfig): string[] {
  const errors: string[] = []

  // 基础验证
  errors.push(...validateDatabaseConfig(config))

  // SQLite 特定验证
  if (!config.dbPath && !config.inMemory) {
    errors.push('SQLite 必须指定数据库路径或启用内存模式')
  }

  if (config.poolSize && (config.poolSize < 1 || config.poolSize > 10)) {
    errors.push('SQLite 连接池大小应在 1-10 之间')
  }

  // 向量配置验证
  if (config.enableVector && config.vectorConfig) {
    const vectorConfig = config.vectorConfig
    
    if (vectorConfig.defaultDimensions < 1 || vectorConfig.defaultDimensions > 4096) {
      errors.push('向量维度应在 1-4096 之间')
    }

    if (!['cosine', 'euclidean', 'dot'].includes(vectorConfig.defaultMetric)) {
      errors.push('不支持的距离度量类型')
    }

    if (vectorConfig.hnswParams) {
      const hnsw = vectorConfig.hnswParams
      if (hnsw.efConstruction < 10 || hnsw.efConstruction > 1000) {
        errors.push('HNSW efConstruction 应在 10-1000 之间')
      }
      if (hnsw.maxConnections < 2 || hnsw.maxConnections > 128) {
        errors.push('HNSW maxConnections 应在 2-128 之间')
      }
      if (hnsw.ef && (hnsw.ef < 10 || hnsw.ef > 1000)) {
        errors.push('HNSW ef 应在 10-1000 之间')
      }
    }
  }

  return errors
}

/**
 * 验证向量配置
 */
export function validateVectorConfig(config: VectorConfig): string[] {
  const errors: string[] = []

  if (config.defaultDimensions < 1) {
    errors.push('向量维度必须大于 0')
  }

  if (config.hnswParams) {
    if (config.hnswParams.efConstruction < 1) {
      errors.push('HNSW efConstruction 必须大于 0')
    }
    if (config.hnswParams.maxConnections < 1) {
      errors.push('HNSW maxConnections 必须大于 0')
    }
  }

  return errors
}

/**
 * 验证图配置
 */
export function validateGraphConfig(config: GraphConfig): string[] {
  const errors: string[] = []

  if (config.maxNodes && config.maxNodes < 1) {
    errors.push('最大节点数必须大于 0')
  }

  if (config.maxEdges && config.maxEdges < 1) {
    errors.push('最大边数必须大于 0')
  }

  if (config.cache) {
    if (config.cache.nodeCacheSize < 1) {
      errors.push('节点缓存大小必须大于 0')
    }
    if (config.cache.edgeCacheSize < 1) {
      errors.push('边缓存大小必须大于 0')
    }
    if (config.cache.ttl < 1) {
      errors.push('缓存过期时间必须大于 0')
    }
  }

  return errors
}

/**
 * 验证文档配置
 */
export function validateDocumentConfig(config: DocumentConfig): string[] {
  const errors: string[] = []

  if (config.maxDocumentSize < 1) {
    errors.push('最大文档大小必须大于 0')
  }

  if (config.supportedFormats.length === 0) {
    errors.push('必须至少支持一种文档格式')
  }

  if (config.chunking) {
    if (config.chunking.chunkSize < 1) {
      errors.push('分块大小必须大于 0')
    }
    if (config.chunking.chunkOverlap < 0) {
      errors.push('分块重叠不能为负数')
    }
    if (config.chunking.chunkOverlap >= config.chunking.chunkSize) {
      errors.push('分块重叠必须小于分块大小')
    }
  }

  return errors
}

// ==================== 配置工厂函数 ====================

/**
 * 创建 DuckDB 配置
 */
export function createDuckDBConfig(overrides?: Partial<DuckDBConfig>): DuckDBConfig {
  return {
    ...DEFAULT_DUCKDB_CONFIG,
    ...overrides
  }
}

/**
 * 创建 SQLite 配置
 */
export function createSQLiteConfig(overrides?: Partial<SQLiteConfig>): SQLiteConfig {
  const baseConfig: SQLiteConfig = {
    engine: StorageEngine.SQLITE,
    dbPath: './data/knowledge.sqlite',
    inMemory: false,
    poolSize: 3,
    queryTimeout: 15000,
    performance: DEFAULT_PERFORMANCE_CONFIG,
    backup: DEFAULT_BACKUP_CONFIG,
    enableFTS5: true,
    sqliteSettings: {
      'journal_mode': 'WAL',
      'synchronous': 'NORMAL',
      'cache_size': -2000,
      'temp_store': 'MEMORY'
    }
  }

  return {
    ...baseConfig,
    ...overrides
  }
}
/**
 * 创建 PostgreSQL 配置
 */
export function createPostgreSQLConfig(
  connectionParams: {
    host: string
    port: number
    database: string
    username: string
    password: string
  },
  overrides?: Partial<PostgreSQLConfig>
): PostgreSQLConfig {
  const baseConfig: PostgreSQLConfig = {
    engine: StorageEngine.POSTGRESQL,
    dbPath: '', // PostgreSQL 不使用文件路径
    ...connectionParams,
    poolSize: 10,
    queryTimeout: 30000,
    performance: DEFAULT_PERFORMANCE_CONFIG,
    backup: DEFAULT_BACKUP_CONFIG,
    enablePgVector: true
  }

  return {
    ...baseConfig,
    ...overrides
  }
}

/**
 * 创建完整存储配置
 */
export function createStorageConfig(
  databaseConfig: BaseDBConfig,
  overrides?: {
    vector?: Partial<VectorConfig>
    graph?: Partial<GraphConfig>
    document?: Partial<DocumentConfig>
  }
): StorageConfig {
  return {
    database: databaseConfig,
    vector: {
      ...DEFAULT_VECTOR_CONFIG,
      ...overrides?.vector
    },
    graph: {
      ...DEFAULT_GRAPH_CONFIG,
      ...overrides?.graph
    },
    document: {
      ...DEFAULT_DOCUMENT_CONFIG,
      ...overrides?.document
    }
  }
}







