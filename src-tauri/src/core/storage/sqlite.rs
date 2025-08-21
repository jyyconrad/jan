//! SQLite 存储引擎实现
//! 提供高性能的本地知识库存储解决方案

use std::collections::HashMap;
use std::path::Path;
use std::sync::{Arc, Mutex};
use std::time::Duration;

use rusqlite::{
    Connection, OpenFlags, Result as SqliteResult, Row, Transaction,
    params, named_params, OptionalExtension
};
use serde::{Deserialize, Serialize};
use tokio::sync::RwLock;
use anyhow::{Result, Context, anyhow};

// ==================== 配置结构 ====================

/// SQLite 配置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SQLiteConfig {
    /// 数据库文件路径
    pub db_path: String,
    /// 是否为内存数据库
    pub in_memory: bool,
    /// 连接池大小
    pub pool_size: usize,
    /// 查询超时时间(毫秒)
    pub query_timeout: u64,
    /// 是否启用 FTS5
    pub enable_fts5: bool,
    /// 是否启用 JSON 扩展
    pub enable_json: bool,
    /// 是否启用向量扩展
    pub enable_vector: bool,
    /// SQLite 特定设置
    pub sqlite_settings: HashMap<String, String>,
    /// 向量配置
    pub vector_config: Option<VectorConfig>,
}

/// 向量配置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VectorConfig {
    /// 默认向量维度
    pub default_dimensions: usize,
    /// 默认距离度量
    pub default_metric: String,
    /// 索引类型
    pub index_type: String,
    /// HNSW 参数
    pub hnsw_params: Option<HnswParams>,
}

/// HNSW 参数
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HnswParams {
    pub ef_construction: usize,
    pub max_connections: usize,
    pub ef: Option<usize>,
}

// ==================== 连接池 ====================

/// SQLite 连接池
pub struct SQLiteConnectionPool {
    connections: Arc<RwLock<Vec<Arc<Mutex<Connection>>>>>,
    config: SQLiteConfig,
    max_size: usize,
}

impl SQLiteConnectionPool {
    /// 创建新的连接池
    pub async fn new(config: SQLiteConfig) -> Result<Self> {
        let max_size = config.pool_size;
        let mut connections = Vec::with_capacity(max_size);

        // 创建初始连接
        for _ in 0..max_size {
            let conn = Self::create_connection(&config).await?;
            connections.push(Arc::new(Mutex::new(conn)));
        }

        Ok(Self {
            connections: Arc::new(RwLock::new(connections)),
            config,
            max_size,
        })
    }

    /// 创建单个连接
    async fn create_connection(config: &SQLiteConfig) -> Result<Connection> {
        let path = if config.in_memory {
            ":memory:"
        } else {
            &config.db_path
        };

        // 设置连接标志
        let flags = OpenFlags::SQLITE_OPEN_READ_WRITE
            | OpenFlags::SQLITE_OPEN_CREATE
            | OpenFlags::SQLITE_OPEN_NO_MUTEX;

        let conn = Connection::open_with_flags(path, flags)
            .context("Failed to open SQLite connection")?;

        // 配置连接
        Self::configure_connection(&conn, config)?;

        Ok(conn)
    }

    /// 配置连接
    fn configure_connection(conn: &Connection, config: &SQLiteConfig) -> Result<()> {
        // 设置 SQLite 参数
        for (key, value) in &config.sqlite_settings {
            let pragma_sql = format!("PRAGMA {} = {}", key, value);
            conn.execute(&pragma_sql, [])
                .with_context(|| format!("Failed to set pragma: {}", key))?;
        }

        // 启用外键约束
        conn.execute("PRAGMA foreign_keys = ON", [])?;

        // 设置查询超时
        conn.busy_timeout(Duration::from_millis(config.query_timeout))?;

        Ok(())
    }

    /// 获取连接
    pub async fn get_connection(&self) -> Result<Arc<Mutex<Connection>>> {
        let connections = self.connections.read().await;
        
        // 寻找可用连接
        for conn in connections.iter() {
            if let Ok(guard) = conn.try_lock() {
                drop(guard); // 立即释放锁
                return Ok(conn.clone());
            }
        }

        // 如果没有可用连接，创建新连接（如果未达到最大数量）
        drop(connections);
        let mut connections = self.connections.write().await;
        
        if connections.len() < self.max_size {
            let new_conn = Self::create_connection(&self.config).await?;
            let conn_arc = Arc::new(Mutex::new(new_conn));
            connections.push(conn_arc.clone());
            Ok(conn_arc)
        } else {
            // 等待连接可用
            Err(anyhow!("No available connections in pool"))
        }
    }
}

// ==================== 存储引擎 ====================

/// SQLite 存储引擎
pub struct SQLiteStorageEngine {
    pool: SQLiteConnectionPool,
    config: SQLiteConfig,
    initialized: bool,
}

impl SQLiteStorageEngine {
    /// 创建新的存储引擎
    pub async fn new(config: SQLiteConfig) -> Result<Self> {
        let pool = SQLiteConnectionPool::new(config.clone()).await?;
        
        Ok(Self {
            pool,
            config,
            initialized: false,
        })
    }

    /// 初始化存储引擎
    pub async fn initialize(&mut self) -> Result<()> {
        if self.initialized {
            return Ok(());
        }

        // 创建基础表结构
        self.create_base_tables().await?;

        // 初始化扩展
        if self.config.enable_fts5 {
            self.initialize_fts5().await?;
        }

        if self.config.enable_vector {
            self.initialize_vector_extension().await?;
        }

        self.initialized = true;
        Ok(())
    }

    /// 创建基础表结构
    async fn create_base_tables(&self) -> Result<()> {
        let conn = self.pool.get_connection().await?;
        let conn = conn.lock().unwrap();

        // 文档表
        conn.execute(
            r#"
            CREATE TABLE IF NOT EXISTS documents (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                content TEXT NOT NULL,
                metadata TEXT, -- JSON格式的元数据
                embedding BLOB, -- 向量嵌入
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
            "#,
            [],
        )?;

        // 知识图谱节点表
        conn.execute(
            r#"
            CREATE TABLE IF NOT EXISTS kg_nodes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                node_id TEXT UNIQUE NOT NULL,
                node_type TEXT NOT NULL,
                properties TEXT, -- JSON格式的属性
                embedding BLOB,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            )
            "#,
            [],
        )?;

        // 知识图谱边表
        conn.execute(
            r#"
            CREATE TABLE IF NOT EXISTS kg_edges (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                edge_id TEXT UNIQUE NOT NULL,
                source_node_id TEXT NOT NULL,
                target_node_id TEXT NOT NULL,
                edge_type TEXT NOT NULL,
                properties TEXT, -- JSON格式的属性
                weight REAL DEFAULT 1.0,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (source_node_id) REFERENCES kg_nodes(node_id),
                FOREIGN KEY (target_node_id) REFERENCES kg_nodes(node_id)
            )
            "#,
            [],
        )?;

        // 向量索引表
        if self.config.enable_vector {
            conn.execute(
                r#"
                CREATE TABLE IF NOT EXISTS vector_index (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    entity_id TEXT NOT NULL,
                    entity_type TEXT NOT NULL, -- 'document' 或 'node'
                    vector BLOB NOT NULL,
                    dimensions INTEGER NOT NULL,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
                "#,
                [],
            )?;

            // 创建向量索引
            conn.execute(
                "CREATE INDEX IF NOT EXISTS idx_vector_entity ON vector_index(entity_id, entity_type)",
                [],
            )?;
        }

        // 创建其他索引
        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_documents_title ON documents(title)",
            [],
        )?;

        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_kg_nodes_type ON kg_nodes(node_type)",
            [],
        )?;

        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_kg_edges_source ON kg_edges(source_node_id)",
            [],
        )?;

        conn.execute(
            "CREATE INDEX IF NOT EXISTS idx_kg_edges_target ON kg_edges(target_node_id)",
            [],
        )?;

        Ok(())
    }

    /// 初始化 FTS5 全文搜索
    async fn initialize_fts5(&self) -> Result<()> {
        let conn = self.pool.get_connection().await?;
        let conn = conn.lock().unwrap();

        // 创建文档全文搜索表
        conn.execute(
            r#"
            CREATE VIRTUAL TABLE IF NOT EXISTS documents_fts USING fts5(
                title, content, 
                content='documents', 
                content_rowid='id'
            )
            "#,
            [],
        )?;

        // 创建触发器保持 FTS 表同步
        conn.execute(
            r#"
            CREATE TRIGGER IF NOT EXISTS documents_fts_insert AFTER INSERT ON documents BEGIN
                INSERT INTO documents_fts(rowid, title, content) 
                VALUES (new.id, new.title, new.content);
            END
            "#,
            [],
        )?;

        conn.execute(
            r#"
            CREATE TRIGGER IF NOT EXISTS documents_fts_delete AFTER DELETE ON documents BEGIN
                DELETE FROM documents_fts WHERE rowid = old.id;
            END
            "#,
            [],
        )?;

        conn.execute(
            r#"
            CREATE TRIGGER IF NOT EXISTS documents_fts_update AFTER UPDATE ON documents BEGIN
                DELETE FROM documents_fts WHERE rowid = old.id;
                INSERT INTO documents_fts(rowid, title, content) 
                VALUES (new.id, new.title, new.content);
            END
            "#,
            [],
        )?;

        Ok(())
    }

    /// 初始化向量扩展
    async fn initialize_vector_extension(&self) -> Result<()> {
        // 这里会初始化 sqlite-vec 扩展
        // 由于 sqlite-vec 是外部扩展，需要动态加载
        println!("初始化向量扩展...");
        Ok(())
    }

    /// 执行查询
    pub async fn execute_query(&self, sql: &str, params: &[&dyn rusqlite::ToSql]) -> Result<Vec<HashMap<String, rusqlite::types::Value>>> {
        let conn = self.pool.get_connection().await?;
        let conn = conn.lock().unwrap();

        let mut stmt = conn.prepare(sql)?;
        let column_names: Vec<String> = stmt.column_names().iter().map(|s| s.to_string()).collect();
        
        let rows = stmt.query_map(params, |row| {
            let mut map = HashMap::new();
            for (i, column_name) in column_names.iter().enumerate() {
                let value: rusqlite::types::Value = row.get(i)?;
                map.insert(column_name.clone(), value);
            }
            Ok(map)
        })?;

        let mut results = Vec::new();
        for row in rows {
            results.push(row?);
        }

        Ok(results)
    }

    /// 执行事务
    pub async fn execute_transaction<F, R>(&self, f: F) -> Result<R>
    where
        F: FnOnce(&Transaction) -> Result<R> + Send,
        R: Send,
    {
        let conn = self.pool.get_connection().await?;
        let mut conn = conn.lock().unwrap();

        let tx = conn.transaction()?;
        let result = f(&tx)?;
        tx.commit()?;

        Ok(result)
    }

    /// 插入文档
    pub async fn insert_document(&self, title: &str, content: &str, metadata: Option<&str>, embedding: Option<&[f32]>) -> Result<i64> {
        let conn = self.pool.get_connection().await?;
        let conn = conn.lock().unwrap();

        let embedding_blob = embedding.map(|e| {
            e.iter().flat_map(|f| f.to_le_bytes().to_vec()).collect::<Vec<u8>>()
        });

        let mut stmt = conn.prepare(
            "INSERT INTO documents (title, content, metadata, embedding) VALUES (?1, ?2, ?3, ?4)"
        )?;

        let id = stmt.insert(params![title, content, metadata, embedding_blob])?;
        Ok(id)
    }

    /// 搜索文档
    pub async fn search_documents(&self, query: &str, limit: Option<usize>) -> Result<Vec<Document>> {
        let conn = self.pool.get_connection().await?;
        let conn = conn.lock().unwrap();

        let sql = if self.config.enable_fts5 {
            format!(
                r#"
                SELECT d.id, d.title, d.content, d.metadata, d.created_at, d.updated_at
                FROM documents d
                JOIN documents_fts fts ON d.id = fts.rowid
                WHERE documents_fts MATCH ?1
                ORDER BY bm25(documents_fts)
                {}
                "#,
                limit.map(|l| format!("LIMIT {}", l)).unwrap_or_default()
            )
        } else {
            format!(
                r#"
                SELECT id, title, content, metadata, created_at, updated_at
                FROM documents
                WHERE title LIKE ?1 OR content LIKE ?1
                {}
                "#,
                limit.map(|l| format!("LIMIT {}", l)).unwrap_or_default()
            )
        };

        let search_term = if self.config.enable_fts5 {
            query.to_string()
        } else {
            format!("%{}%", query)
        };

        let mut stmt = conn.prepare(&sql)?;
        let rows = stmt.query_map([&search_term], |row| {
            Ok(Document {
                id: row.get(0)?,
                title: row.get(1)?,
                content: row.get(2)?,
                metadata: row.get(3)?,
                created_at: row.get(4)?,
                updated_at: row.get(5)?,
            })
        })?;

        let mut documents = Vec::new();
        for row in rows {
            documents.push(row?);
        }

        Ok(documents)
    }

    /// 向量相似性搜索
    pub async fn vector_search(&self, query_vector: &[f32], limit: Option<usize>) -> Result<Vec<VectorSearchResult>> {
        if !self.config.enable_vector {
            return Err(anyhow!("Vector search is not enabled"));
        }

        let conn = self.pool.get_connection().await?;
        let conn = conn.lock().unwrap();

        // 这里会实现向量相似性搜索
        // 由于 sqlite-vec 扩展的具体 API 可能不同，这里提供一个基本框架
        let sql = format!(
            r#"
            SELECT entity_id, entity_type,
                   vector_distance(vector, ?1) as distance
            FROM vector_index
            ORDER BY distance ASC
            {}
            "#,
            limit.map(|l| format!("LIMIT {}", l)).unwrap_or_default()
        );

        // 将向量转换为 BLOB
        let query_blob: Vec<u8> = query_vector.iter()
            .flat_map(|f| f.to_le_bytes().to_vec())
            .collect();

        let mut stmt = conn.prepare(&sql)?;
        let rows = stmt.query_map([&query_blob], |row| {
            Ok(VectorSearchResult {
                entity_id: row.get(0)?,
                entity_type: row.get(1)?,
                distance: row.get(2)?,
            })
        })?;

        let mut results = Vec::new();
        for row in rows {
            results.push(row?);
        }

        Ok(results)
    }

    /// 获取统计信息
    pub async fn get_statistics(&self) -> Result<SQLiteStatistics> {
        let conn = self.pool.get_connection().await?;
        let conn = conn.lock().unwrap();

        // 获取表数量
        let table_count: i64 = conn.query_row(
            "SELECT COUNT(*) FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'",
            [],
            |row| row.get(0)
        )?;

        // 获取数据库大小
        let db_size: i64 = conn.query_row(
            "SELECT page_count * page_size FROM pragma_page_count(), pragma_page_size()",
            [],
            |row| row.get(0)
        ).unwrap_or(0);

        // 获取文档数量
        let document_count: i64 = conn.query_row(
            "SELECT COUNT(*) FROM documents",
            [],
            |row| row.get(0)
        ).unwrap_or(0);

        // 获取节点数量
        let node_count: i64 = conn.query_row(
            "SELECT COUNT(*) FROM kg_nodes",
            [],
            |row| row.get(0)
        ).unwrap_or(0);

        // 获取边数量
        let edge_count: i64 = conn.query_row(
            "SELECT COUNT(*) FROM kg_edges",
            [],
            |row| row.get(0)
        ).unwrap_or(0);

        Ok(SQLiteStatistics {
            tables: table_count as usize,
            total_size: db_size as usize,
            document_count: document_count as usize,
            node_count: node_count as usize,
            edge_count: edge_count as usize,
            is_initialized: self.initialized,
        })
    }

    /// 关闭连接
    pub async fn close(&self) -> Result<()> {
        // 连接池会在 Drop 时自动关闭连接
        Ok(())
    }
}

// ==================== 数据结构 ====================

/// 文档结构
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Document {
    pub id: i64,
    pub title: String,
    pub content: String,
    pub metadata: Option<String>,
    pub created_at: String,
    pub updated_at: String,
}

/// 向量搜索结果
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VectorSearchResult {
    pub entity_id: String,
    pub entity_type: String,
    pub distance: f64,
}

/// SQLite 统计信息
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SQLiteStatistics {
    pub tables: usize,
    pub total_size: usize,
    pub document_count: usize,
    pub node_count: usize,
    pub edge_count: usize,
    pub is_initialized: bool,
}

// ==================== 默认配置 ====================

impl Default for SQLiteConfig {
    fn default() -> Self {
        let mut sqlite_settings = HashMap::new();
        sqlite_settings.insert("journal_mode".to_string(), "WAL".to_string());
        sqlite_settings.insert("synchronous".to_string(), "NORMAL".to_string());
        sqlite_settings.insert("cache_size".to_string(), "-2000".to_string());
        sqlite_settings.insert("temp_store".to_string(), "MEMORY".to_string());
        sqlite_settings.insert("mmap_size".to_string(), "268435456".to_string());
        sqlite_settings.insert("page_size".to_string(), "4096".to_string());

        Self {
            db_path: "./data/knowledge.sqlite".to_string(),
            in_memory: false,
            pool_size: 3,
            query_timeout: 15000,
            enable_fts5: true,
            enable_json: true,
            enable_vector: true,
            sqlite_settings,
            vector_config: Some(VectorConfig {
                default_dimensions: 1536,
                default_metric: "cosine".to_string(),
                index_type: "hnsw".to_string(),
                hnsw_params: Some(HnswParams {
                    ef_construction: 200,
                    max_connections: 16,
                    ef: Some(100),
                }),
            }),
        }
    }
}

// ==================== 工具函数 ====================

/// 创建 SQLite 存储引擎
pub async fn create_sqlite_engine(config: Option<SQLiteConfig>) -> Result<SQLiteStorageEngine> {
    let config = config.unwrap_or_default();
    let mut engine = SQLiteStorageEngine::new(config).await?;
    engine.initialize().await?;
    Ok(engine)
}

/// 验证 SQLite 配置
pub fn validate_sqlite_config(config: &SQLiteConfig) -> Vec<String> {
    let mut errors = Vec::new();

    if config.db_path.is_empty() && !config.in_memory {
        errors.push("必须指定数据库路径或启用内存模式".to_string());
    }

    if config.pool_size == 0 {
        errors.push("连接池大小必须大于 0".to_string());
    }

    if config.query_timeout < 1000 {
        errors.push("查询超时时间不能少于 1000ms".to_string());
    }

    if let Some(vector_config) = &config.vector_config {
        if vector_config.default_dimensions == 0 {
            errors.push("向量维度必须大于 0".to_string());
        }

        if let Some(hnsw_params) = &vector_config.hnsw_params {
            if hnsw_params.ef_construction == 0 {
                errors.push("HNSW efConstruction 必须大于 0".to_string());
            }
            if hnsw_params.max_connections == 0 {
                errors.push("HNSW maxConnections 必须大于 0".to_string());
            }
        }
    }

    errors
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn test_sqlite_engine_creation() {
        let config = SQLiteConfig {
            in_memory: true,
            ..Default::default()
        };

        let engine = SQLiteStorageEngine::new(config).await;
        assert!(engine.is_ok());
    }

    #[tokio::test]
    async fn test_config_validation() {
        let config = SQLiteConfig {
            db_path: "".to_string(),
            in_memory: false,
            pool_size: 0,
            query_timeout: 500,
            ..Default::default()
        };

        let errors = validate_sqlite_config(&config);
        assert!(!errors.is_empty());
        assert!(errors.len() >= 3);
    }
}

