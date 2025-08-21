//! 数据库管理器 - 基于 tauri-plugin-sql

use anyhow::Result;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use tauri::{AppHandle, Manager};
use tauri_plugin_sql::{Migration, MigrationKind};
use uuid::Uuid;

use crate::config::{DatabaseConfig, JanDBConfig};

/// 数据库管理器
pub struct DatabaseManager {
    app_handle: AppHandle,
    config: DatabaseConfig,
}

/// 文档记录
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DocumentRecord {
    pub id: String,
    pub title: String,
    pub content: String,
    pub file_path: Option<String>,
    pub file_type: Option<String>,
    pub file_size: Option<i64>,
    pub tags: Option<String>, // JSON 字符串
    pub metadata: Option<String>, // JSON 字符串
    pub created_at: chrono::DateTime<chrono::Utc>,
    pub updated_at: chrono::DateTime<chrono::Utc>,
}

/// 向量记录
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VectorRecord {
    pub id: String,
    pub document_id: String,
    pub chunk_index: i32,
    pub content: String,
    pub vector_id: Option<String>, // Qdrant 中的向量 ID
    pub created_at: chrono::DateTime<chrono::Utc>,
}

/// 图节点记录
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GraphNodeRecord {
    pub id: String,
    pub node_type: String,
    pub name: String,
    pub properties: Option<String>, // JSON 字符串
    pub neo4j_id: Option<String>, // Neo4j 中的节点 ID
    pub created_at: chrono::DateTime<chrono::Utc>,
}

/// 图关系记录
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GraphRelationRecord {
    pub id: String,
    pub from_node_id: String,
    pub to_node_id: String,
    pub relation_type: String,
    pub properties: Option<String>, // JSON 字符串
    pub neo4j_id: Option<String>, // Neo4j 中的关系 ID
    pub created_at: chrono::DateTime<chrono::Utc>,
}

impl DatabaseManager {
    /// 创建新的数据库管理器
    pub fn new(app_handle: AppHandle, config: DatabaseConfig) -> Self {
        Self { app_handle, config }
    }

    /// 初始化数据库
    pub async fn initialize(&self) -> Result<()> {
        // 获取数据库连接
        let db = tauri_plugin_sql::Builder::default()
            .add_migrations(&self.config.url, self.get_migrations())
            .build();

        // 注册插件
        self.app_handle.plugin(db)?;

        tracing::info!("数据库初始化完成: {}", self.config.url);
        Ok(())
    }

    /// 获取数据库迁移
    fn get_migrations(&self) -> Vec<Migration> {
        vec![
            // 文档表
            Migration {
                version: 1,
                description: "创建文档表",
                sql: r#"
                    CREATE TABLE IF NOT EXISTS documents (
                        id TEXT PRIMARY KEY,
                        title TEXT NOT NULL,
                        content TEXT NOT NULL,
                        file_path TEXT,
                        file_type TEXT,
                        file_size INTEGER,
                        tags TEXT, -- JSON
                        metadata TEXT, -- JSON
                        created_at TEXT NOT NULL,
                        updated_at TEXT NOT NULL
                    );
                    
                    CREATE INDEX IF NOT EXISTS idx_documents_title ON documents(title);
                    CREATE INDEX IF NOT EXISTS idx_documents_created_at ON documents(created_at);
                    CREATE INDEX IF NOT EXISTS idx_documents_file_type ON documents(file_type);
                "#,
                kind: MigrationKind::Up,
            },
            // 向量表
            Migration {
                version: 2,
                description: "创建向量表",
                sql: r#"
                    CREATE TABLE IF NOT EXISTS vectors (
                        id TEXT PRIMARY KEY,
                        document_id TEXT NOT NULL,
                        chunk_index INTEGER NOT NULL,
                        content TEXT NOT NULL,
                        vector_id TEXT, -- Qdrant 向量 ID
                        created_at TEXT NOT NULL,
                        FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
                    );
                    
                    CREATE INDEX IF NOT EXISTS idx_vectors_document_id ON vectors(document_id);
                    CREATE INDEX IF NOT EXISTS idx_vectors_vector_id ON vectors(vector_id);
                "#,
                kind: MigrationKind::Up,
            },
            // 图节点表
            Migration {
                version: 3,
                description: "创建图节点表",
                sql: r#"
                    CREATE TABLE IF NOT EXISTS graph_nodes (
                        id TEXT PRIMARY KEY,
                        node_type TEXT NOT NULL,
                        name TEXT NOT NULL,
                        properties TEXT, -- JSON
                        neo4j_id TEXT, -- Neo4j 节点 ID
                        created_at TEXT NOT NULL
                    );
                    
                    CREATE INDEX IF NOT EXISTS idx_graph_nodes_type ON graph_nodes(node_type);
                    CREATE INDEX IF NOT EXISTS idx_graph_nodes_name ON graph_nodes(name);
                    CREATE INDEX IF NOT EXISTS idx_graph_nodes_neo4j_id ON graph_nodes(neo4j_id);
                "#,
                kind: MigrationKind::Up,
            },
            // 图关系表
            Migration {
                version: 4,
                description: "创建图关系表",
                sql: r#"
                    CREATE TABLE IF NOT EXISTS graph_relations (
                        id TEXT PRIMARY KEY,
                        from_node_id TEXT NOT NULL,
                        to_node_id TEXT NOT NULL,
                        relation_type TEXT NOT NULL,
                        properties TEXT, -- JSON
                        neo4j_id TEXT, -- Neo4j 关系 ID
                        created_at TEXT NOT NULL,
                        FOREIGN KEY (from_node_id) REFERENCES graph_nodes(id) ON DELETE CASCADE,
                        FOREIGN KEY (to_node_id) REFERENCES graph_nodes(id) ON DELETE CASCADE
                    );
                    
                    CREATE INDEX IF NOT EXISTS idx_graph_relations_from ON graph_relations(from_node_id);
                    CREATE INDEX IF NOT EXISTS idx_graph_relations_to ON graph_relations(to_node_id);
                    CREATE INDEX IF NOT EXISTS idx_graph_relations_type ON graph_relations(relation_type);
                    CREATE INDEX IF NOT EXISTS idx_graph_relations_neo4j_id ON graph_relations(neo4j_id);
                "#,
                kind: MigrationKind::Up,
            },
            // 全文搜索支持 (SQLite FTS5)
            Migration {
                version: 5,
                description: "创建全文搜索表",
                sql: r#"
                    CREATE VIRTUAL TABLE IF NOT EXISTS documents_fts USING fts5(
                        id,
                        title,
                        content,
                        content='documents',
                        content_rowid='rowid'
                    );
                    
                    -- 创建触发器保持 FTS 表同步
                    CREATE TRIGGER IF NOT EXISTS documents_ai AFTER INSERT ON documents BEGIN
                        INSERT INTO documents_fts(rowid, id, title, content) 
                        VALUES (new.rowid, new.id, new.title, new.content);
                    END;
                    
                    CREATE TRIGGER IF NOT EXISTS documents_ad AFTER DELETE ON documents BEGIN
                        INSERT INTO documents_fts(documents_fts, rowid, id, title, content) 
                        VALUES('delete', old.rowid, old.id, old.title, old.content);
                    END;
                    
                    CREATE TRIGGER IF NOT EXISTS documents_au AFTER UPDATE ON documents BEGIN
                        INSERT INTO documents_fts(documents_fts, rowid, id, title, content) 
                        VALUES('delete', old.rowid, old.id, old.title, old.content);
                        INSERT INTO documents_fts(rowid, id, title, content) 
                        VALUES (new.rowid, new.id, new.title, new.content);
                    END;
                "#,
                kind: MigrationKind::Up,
            },
        ]
    }

    /// 创建文档
    pub async fn create_document(&self, document: &DocumentRecord) -> Result<()> {
        let db = self.app_handle.state::<tauri_plugin_sql::TauriSql>();
        
        db.execute(
            &self.config.url,
            "INSERT INTO documents (id, title, content, file_path, file_type, file_size, tags, metadata, created_at, updated_at) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
            &[
                &document.id,
                &document.title,
                &document.content,
                &document.file_path,
                &document.file_type,
                &document.file_size.map(|s| s.to_string()),
                &document.tags,
                &document.metadata,
                &document.created_at.to_rfc3339(),
                &document.updated_at.to_rfc3339(),
            ],
        ).await?;

        tracing::info!("创建文档成功: {}", document.id);
        Ok(())
    }

    /// 获取文档
    pub async fn get_document(&self, id: &str) -> Result<Option<DocumentRecord>> {
        let db = self.app_handle.state::<tauri_plugin_sql::TauriSql>();
        
        let result = db.select(
            &self.config.url,
            "SELECT * FROM documents WHERE id = ?",
            &[id],
        ).await?;

        if result.is_empty() {
            return Ok(None);
        }

        let row = &result[0];
        let document = DocumentRecord {
            id: row.get("id").unwrap_or_default(),
            title: row.get("title").unwrap_or_default(),
            content: row.get("content").unwrap_or_default(),
            file_path: row.get("file_path"),
            file_type: row.get("file_type"),
            file_size: row.get("file_size").and_then(|s: String| s.parse().ok()),
            tags: row.get("tags"),
            metadata: row.get("metadata"),
            created_at: chrono::DateTime::parse_from_rfc3339(&row.get::<String>("created_at").unwrap_or_default())?.with_timezone(&chrono::Utc),
            updated_at: chrono::DateTime::parse_from_rfc3339(&row.get::<String>("updated_at").unwrap_or_default())?.with_timezone(&chrono::Utc),
        };

        Ok(Some(document))
    }

    /// 更新文档
    pub async fn update_document(&self, document: &DocumentRecord) -> Result<()> {
        let db = self.app_handle.state::<tauri_plugin_sql::TauriSql>();
        
        db.execute(
            &self.config.url,
            "UPDATE documents SET title = ?, content = ?, file_path = ?, file_type = ?, file_size = ?, tags = ?, metadata = ?, updated_at = ? WHERE id = ?",
            &[
                &document.title,
                &document.content,
                &document.file_path,
                &document.file_type,
                &document.file_size.map(|s| s.to_string()),
                &document.tags,
                &document.metadata,
                &document.updated_at.to_rfc3339(),
                &document.id,
            ],
        ).await?;

        tracing::info!("更新文档成功: {}", document.id);
        Ok(())
    }

    /// 删除文档
    pub async fn delete_document(&self, id: &str) -> Result<()> {
        let db = self.app_handle.state::<tauri_plugin_sql::TauriSql>();
        
        db.execute(
            &self.config.url,
            "DELETE FROM documents WHERE id = ?",
            &[id],
        ).await?;

        tracing::info!("删除文档成功: {}", id);
        Ok(())
    }

    /// 搜索文档（全文搜索）
    pub async fn search_documents(&self, query: &str, limit: Option<i32>) -> Result<Vec<DocumentRecord>> {
        let db = self.app_handle.state::<tauri_plugin_sql::TauriSql>();
        let limit = limit.unwrap_or(50);
        
        let results = db.select(
            &self.config.url,
            "SELECT d.* FROM documents d 
             JOIN documents_fts fts ON d.id = fts.id 
             WHERE documents_fts MATCH ? 
             ORDER BY rank 
             LIMIT ?",
            &[query, &limit.to_string()],
        ).await?;

        let mut documents = Vec::new();
        for row in results {
            let document = DocumentRecord {
                id: row.get("id").unwrap_or_default(),
                title: row.get("title").unwrap_or_default(),
                content: row.get("content").unwrap_or_default(),
                file_path: row.get("file_path"),
                file_type: row.get("file_type"),
                file_size: row.get("file_size").and_then(|s: String| s.parse().ok()),
                tags: row.get("tags"),
                metadata: row.get("metadata"),
                created_at: chrono::DateTime::parse_from_rfc3339(&row.get::<String>("created_at").unwrap_or_default())?.with_timezone(&chrono::Utc),
                updated_at: chrono::DateTime::parse_from_rfc3339(&row.get::<String>("updated_at").unwrap_or_default())?.with_timezone(&chrono::Utc),
            };
            documents.push(document);
        }

        Ok(documents)
    }

    /// 列出所有文档
    pub async fn list_documents(&self, limit: Option<i32>, offset: Option<i32>) -> Result<Vec<DocumentRecord>> {
        let db = self.app_handle.state::<tauri_plugin_sql::TauriSql>();
        let limit = limit.unwrap_or(50);
        let offset = offset.unwrap_or(0);
        
        let results = db.select(
            &self.config.url,
            "SELECT * FROM documents ORDER BY created_at DESC LIMIT ? OFFSET ?",
            &[&limit.to_string(), &offset.to_string()],
        ).await?;

        let mut documents = Vec::new();
        for row in results {
            let document = DocumentRecord {
                id: row.get("id").unwrap_or_default(),
                title: row.get("title").unwrap_or_default(),
                content: row.get("content").unwrap_or_default(),
                file_path: row.get("file_path"),
                file_type: row.get("file_type"),
                file_size: row.get("file_size").and_then(|s: String| s.parse().ok()),
                tags: row.get("tags"),
                metadata: row.get("metadata"),
                created_at: chrono::DateTime::parse_from_rfc3339(&row.get::<String>("created_at").unwrap_or_default())?.with_timezone(&chrono::Utc),
                updated_at: chrono::DateTime::parse_from_rfc3339(&row.get::<String>("updated_at").unwrap_or_default())?.with_timezone(&chrono::Utc),
            };
            documents.push(document);
        }

        Ok(documents)
    }

    /// 创建向量记录
    pub async fn create_vector(&self, vector: &VectorRecord) -> Result<()> {
        let db = self.app_handle.state::<tauri_plugin_sql::TauriSql>();
        
        db.execute(
            &self.config.url,
            "INSERT INTO vectors (id, document_id, chunk_index, content, vector_id, created_at)
             VALUES (?, ?, ?, ?, ?, ?)",
            &[
                &vector.id,
                &vector.document_id,
                &vector.chunk_index.to_string(),
                &vector.content,
                &vector.vector_id,
                &vector.created_at.to_rfc3339(),
            ],
        ).await?;

        tracing::info!("创建向量记录成功: {}", vector.id);
        Ok(())
    }

    /// 获取文档的向量记录
    pub async fn get_document_vectors(&self, document_id: &str) -> Result<Vec<VectorRecord>> {
        let db = self.app_handle.state::<tauri_plugin_sql::TauriSql>();
        
        let results = db.select(
            &self.config.url,
            "SELECT * FROM vectors WHERE document_id = ? ORDER BY chunk_index",
            &[document_id],
        ).await?;

        let mut vectors = Vec::new();
        for row in results {
            let vector = VectorRecord {
                id: row.get("id").unwrap_or_default(),
                document_id: row.get("document_id").unwrap_or_default(),
                chunk_index: row.get::<String>("chunk_index").unwrap_or_default().parse().unwrap_or(0),
                content: row.get("content").unwrap_or_default(),
                vector_id: row.get("vector_id"),
                created_at: chrono::DateTime::parse_from_rfc3339(&row.get::<String>("created_at").unwrap_or_default())?.with_timezone(&chrono::Utc),
            };
            vectors.push(vector);
        }

        Ok(vectors)
    }

    /// 删除向量记录
    pub async fn delete_vectors_by_document(&self, document_id: &str) -> Result<()> {
        let db = self.app_handle.state::<tauri_plugin_sql::TauriSql>();
        
        db.execute(
            &self.config.url,
            "DELETE FROM vectors WHERE document_id = ?",
            &[document_id],
        ).await?;

        tracing::info!("删除文档向量记录成功: {}", document_id);
        Ok(())
    }

    /// 创建图节点
    pub async fn create_graph_node(&self, node: &GraphNodeRecord) -> Result<()> {
        let db = self.app_handle.state::<tauri_plugin_sql::TauriSql>();
        
        db.execute(
            &self.config.url,
            "INSERT INTO graph_nodes (id, node_type, name, properties, neo4j_id, created_at)
             VALUES (?, ?, ?, ?, ?, ?)",
            &[
                &node.id,
                &node.node_type,
                &node.name,
                &node.properties,
                &node.neo4j_id,
                &node.created_at.to_rfc3339(),
            ],
        ).await?;

        tracing::info!("创建图节点成功: {}", node.id);
        Ok(())
    }

    /// 创建图关系
    pub async fn create_graph_relation(&self, relation: &GraphRelationRecord) -> Result<()> {
        let db = self.app_handle.state::<tauri_plugin_sql::TauriSql>();
        
        db.execute(
            &self.config.url,
            "INSERT INTO graph_relations (id, from_node_id, to_node_id, relation_type, properties, neo4j_id, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?)",
            &[
                &relation.id,
                &relation.from_node_id,
                &relation.to_node_id,
                &relation.relation_type,
                &relation.properties,
                &relation.neo4j_id,
                &relation.created_at.to_rfc3339(),
            ],
        ).await?;

        tracing::info!("创建图关系成功: {}", relation.id);
        Ok(())
    }

    /// 获取节点的所有关系
    pub async fn get_node_relations(&self, node_id: &str) -> Result<Vec<GraphRelationRecord>> {
        let db = self.app_handle.state::<tauri_plugin_sql::TauriSql>();
        
        let results = db.select(
            &self.config.url,
            "SELECT * FROM graph_relations WHERE from_node_id = ? OR to_node_id = ?",
            &[node_id, node_id],
        ).await?;

        let mut relations = Vec::new();
        for row in results {
            let relation = GraphRelationRecord {
                id: row.get("id").unwrap_or_default(),
                from_node_id: row.get("from_node_id").unwrap_or_default(),
                to_node_id: row.get("to_node_id").unwrap_or_default(),
                relation_type: row.get("relation_type").unwrap_or_default(),
                properties: row.get("properties"),
                neo4j_id: row.get("neo4j_id"),
                created_at: chrono::DateTime::parse_from_rfc3339(&row.get::<String>("created_at").unwrap_or_default())?.with_timezone(&chrono::Utc),
            };
            relations.push(relation);
        }

        Ok(relations)
    }

    /// 获取数据库统计信息
    pub async fn get_stats(&self) -> Result<HashMap<String, i64>> {
        let db = self.app_handle.state::<tauri_plugin_sql::TauriSql>();
        let mut stats = HashMap::new();

        // 文档数量
        let doc_count = db.select(
            &self.config.url,
            "SELECT COUNT(*) as count FROM documents",
            &[],
        ).await?;
        if let Some(row) = doc_count.first() {
            stats.insert("documents".to_string(), row.get::<String>("count").unwrap_or_default().parse().unwrap_or(0));
        }

        // 向量数量
        let vector_count = db.select(
            &self.config.url,
            "SELECT COUNT(*) as count FROM vectors",
            &[],
        ).await?;
        if let Some(row) = vector_count.first() {
            stats.insert("vectors".to_string(), row.get::<String>("count").unwrap_or_default().parse().unwrap_or(0));
        }

        // 图节点数量
        let node_count = db.select(
            &self.config.url,
            "SELECT COUNT(*) as count FROM graph_nodes",
            &[],
        ).await?;
        if let Some(row) = node_count.first() {
            stats.insert("graph_nodes".to_string(), row.get::<String>("count").unwrap_or_default().parse().unwrap_or(0));
        }

        // 图关系数量
        let relation_count = db.select(
            &self.config.url,
            "SELECT COUNT(*) as count FROM graph_relations",
            &[],
        ).await?;
        if let Some(row) = relation_count.first() {
            stats.insert("graph_relations".to_string(), row.get::<String>("count").unwrap_or_default().parse().unwrap_or(0));
        }

        Ok(stats)
    }
}

