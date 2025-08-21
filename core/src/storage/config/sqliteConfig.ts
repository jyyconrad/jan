/**
 * SQLite 存储配置
 * 提供高性能的本地存储解决方案
 */

import { BaseDBConfig, StorageEngine, PerformanceConfig, BackupConfig } from './storageConfig'

// ==================== SQLite 特定配置 ====================

/**
 * SQLite 特定配置
 */
export interface SQLiteConfig extends BaseDBConfig {
  engine: StorageEngine.SQLITE
  /** 是否启用全文搜索(FTS5) */
  enableFTS5?: boolean
  /** SQLite 特定设置 */
  sqliteSettings?: Record<string, string | number>
  /** 是否启用 JSON 扩展 */
  enableJSON?: boolean
  /** 是否启用数学扩展 */
  enableMath?: boolean
  /** 是否启用向量扩展(sqlite-vec) */
  enableVector?: boolean
  /** 向量扩展配置 */
  vectorConfig?: SQLiteVectorConfig
}

/**
 * SQLite 向量配置
 */
export interface SQLiteVectorConfig {
  /** 默认向量维度 */
  defaultDimensions: number
  /** 默认距离度量 */
  defaultMetric: 'cosine' | 'euclidean' | 'dot'
  /** 向量索引类型 */
  indexType: 'flat' | 'hnsw'
  /** HNSW 参数 */
  hnswParams?: {
    efConstruction: number
    maxConnections: number
    ef?: number
  }
}

// ==================== 默认配置 ====================

/**
 * 默认 SQLite 配置
 */
export const DEFAULT_SQLITE_CONFIG: SQLiteConfig = {
  engine: StorageEngine.SQLITE,
  dbPath: './data/knowledge.sqlite',
  inMemory: false,
  poolSize: 3,
  queryTimeout: 15000,
  enableFTS5: true,
  enableJSON: true,
  enableMath: false,
  enableVector: true,
  sqliteSettings: {
    'journal_mode': 'WAL',
    'synchronous': 'NORMAL',
    'cache_size': -2000, // 2MB cache
    'temp_store': 'MEMORY',
    'mmap_size': 268435456, // 256MB mmap
    'page_size': 4096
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
  },
  performance: {
    memoryLimit: 512,
    threads: 2,
    batchSize: 500,
    cacheSize: 128,
    enableParallel: true,
    enableWAL: true
  },
  backup: {
    autoBackup: true,
    backupInterval: 12,
    retentionCount: 5,
    backupDir: './data/backups',
    compress: true
  }
}

