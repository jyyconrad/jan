//! 存储相关的 Tauri 命令
//! 基于 tauri-plugin-sql 和 tauri-plugin-fs 实现统一的存储接口

use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use tauri::{command, AppHandle, State};
use uuid::Uuid;

use super::database::{DatabaseManager, DocumentRecord, VectorRecord, GraphNodeRecord, GraphRelationRecord};
use crate::config::JanDBConfig;

/// 文档创建请求
#[derive(Debug, Deserialize)]
pub struct CreateDocumentRequest {
    pub title: String,
    pub content: String,
    pub file_path: Option<String>,
    pub file_type: Option<String>,
    pub file_size: Option<i64>,
    pub tags: Option<Vec<String>>,
    pub metadata: Option<serde_json::Value>,
}

/// 文档更新请求
#[derive(Debug, Deserialize)]
pub struct UpdateDocumentRequest {
    pub title: Option<String>,
    pub content: Option<String>,
    pub file_path: Option<String>,
    pub file_type: Option<String>,
    pub file_size: Option<i64>,
    pub tags: Option<Vec<String>>,
    pub metadata: Option<serde_json::Value>,
}

/// 查询选项
#[derive(Debug, Deserialize)]
pub struct QueryOptions {
    pub limit: Option<i32>,
    pub offset: Option<i32>,
    pub sort_by: Option<String>,
    pub sort_order: Option<String>, // "asc" | "desc"
    pub filters: Option<serde_json::Value>,
}

/// 向量创建请求
#[derive(Debug, Deserialize)]
pub struct CreateVectorRequest {
    pub document_id: String,
    pub chunk_index: i32,
    pub content: String,
    pub vector_id: Option<String>,
}

/// 图节点创建请求
#[derive(Debug, Deserialize)]
pub struct CreateGraphNodeRequest {
    pub node_type: String,
    pub name: String,
    pub properties: Option<serde_json::Value>,
    pub neo4j_id: Option<String>,
}

/// 图关系创建请求
#[derive(Debug, Deserialize)]
pub struct CreateGraphRelationRequest {
    pub from_node_id: String,
    pub to_node_id: String,
    pub relation_type: String,
    pub properties: Option<serde_json::Value>,
    pub neo4j_id: Option<String>,
}

/// 通用响应结构
#[derive(Debug, Serialize)]
pub struct ApiResponse<T> {
    pub success: bool,
    pub data: Option<T>,
    pub error: Option<String>,
}

impl<T> ApiResponse<T> {
    pub fn success(data: T) -> Self {
        Self {
            success: true,
            data: Some(data),
            error: None,
        }
    }

    pub fn error(message: String) -> Self {
        Self {
            success: false,
            data: None,
            error: Some(message),
        }
    }
}

/// 分页响应结构
#[derive(Debug, Serialize)]
pub struct PaginatedResponse<T> {
    pub items: Vec<T>,
    pub total: i64,
    pub limit: i32,
    pub offset: i32,
}

// ==================== 文档相关命令 ====================

/// 创建文档
#[command]
pub async fn create_document(
    app_handle: AppHandle,
    config: State<'_, JanDBConfig>,
    request: CreateDocumentRequest,
) -> Result<ApiResponse<DocumentRecord>, String> {
    let db_manager = DatabaseManager::new(app_handle, config.database.clone());
    
    let document = DocumentRecord {
        id: Uuid::new_v4().to_string(),
        title: request.title,
        content: request.content,
        file_path: request.file_path,
        file_type: request.file_type,
        file_size: request.file_size,
        tags: request.tags.map(|tags| serde_json::to_string(&tags).unwrap_or_default()),
        metadata: request.metadata.map(|meta| serde_json::to_string(&meta).unwrap_or_default()),
        created_at: chrono::Utc::now(),
        updated_at: chrono::Utc::now(),
    };

    match db_manager.create_document(&document).await {
        Ok(_) => Ok(ApiResponse::success(document)),
        Err(e) => Ok(ApiResponse::error(format!("创建文档失败: {}", e))),
    }
}

/// 获取文档
#[command]
pub async fn get_document(
    app_handle: AppHandle,
    config: State<'_, JanDBConfig>,
    id: String,
) -> Result<ApiResponse<DocumentRecord>, String> {
    let db_manager = DatabaseManager::new(app_handle, config.database.clone());
    
    match db_manager.get_document(&id).await {
        Ok(Some(document)) => Ok(ApiResponse::success(document)),
        Ok(None) => Ok(ApiResponse::error("文档不存在".to_string())),
        Err(e) => Ok(ApiResponse::error(format!("获取文档失败: {}", e))),
    }
}

/// 更新文档
#[command]
pub async fn update_document(
    app_handle: AppHandle,
    config: State<'_, JanDBConfig>,
    id: String,
    request: UpdateDocumentRequest,
) -> Result<ApiResponse<DocumentRecord>, String> {
    let db_manager = DatabaseManager::new(app_handle, config.database.clone());
    
    // 先获取现有文档
    let mut document = match db_manager.get_document(&id).await {
        Ok(Some(doc)) => doc,
        Ok(None) => return Ok(ApiResponse::error("文档不存在".to_string())),
        Err(e) => return Ok(ApiResponse::error(format!("获取文档失败: {}", e))),
    };

    // 更新字段
    if let Some(title) = request.title {
        document.title = title;
    }
    if let Some(content) = request.content {
        document.content = content;
    }
    if let Some(file_path) = request.file_path {
        document.file_path = Some(file_path);
    }
    if let Some(file_type) = request.file_type {
        document.file_type = Some(file_type);
    }
    if let Some(file_size) = request.file_size {
        document.file_size = Some(file_size);
    }
    if let Some(tags) = request.tags {
        document.tags = Some(serde_json::to_string(&tags).unwrap_or_default());
    }
    if let Some(metadata) = request.metadata {
        document.metadata = Some(serde_json::to_string(&metadata).unwrap_or_default());
    }
    document.updated_at = chrono::Utc::now();

    match db_manager.update_document(&document).await {
        Ok(_) => Ok(ApiResponse::success(document)),
        Err(e) => Ok(ApiResponse::error(format!("更新文档失败: {}", e))),
    }
}

/// 删除文档
#[command]
pub async fn delete_document(
    app_handle: AppHandle,
    config: State<'_, JanDBConfig>,
    id: String,
) -> Result<ApiResponse<bool>, String> {
    let db_manager = DatabaseManager::new(app_handle, config.database.clone());
    
    match db_manager.delete_document(&id).await {
        Ok(_) => Ok(ApiResponse::success(true)),
        Err(e) => Ok(ApiResponse::error(format!("删除文档失败: {}", e))),
    }
}

/// 列出文档
#[command]
pub async fn list_documents(
    app_handle: AppHandle,
    config: State<'_, JanDBConfig>,
    options: Option<QueryOptions>,
) -> Result<ApiResponse<PaginatedResponse<DocumentRecord>>, String> {
    let db_manager = DatabaseManager::new(app_handle, config.database.clone());
    
    let limit = options.as_ref().and_then(|o| o.limit).unwrap_or(50);
    let offset = options.as_ref().and_then(|o| o.offset).unwrap_or(0);
    
    match db_manager.list_documents(Some(limit), Some(offset)).await {
        Ok(documents) => {
            let response = PaginatedResponse {
                items: documents.clone(),
                total: documents.len() as i64, // 这里需要实际的总数查询
                limit,
                offset,
            };
            Ok(ApiResponse::success(response))
        },
        Err(e) => Ok(ApiResponse::error(format!("列出文档失败: {}", e))),
    }
}

/// 搜索文档
#[command]
pub async fn search_documents(
    app_handle: AppHandle,
    config: State<'_, JanDBConfig>,
    query: String,
    options: Option<QueryOptions>,
) -> Result<ApiResponse<PaginatedResponse<DocumentRecord>>, String> {
    let db_manager = DatabaseManager::new(app_handle, config.database.clone());
    
    let limit = options.as_ref().and_then(|o| o.limit).unwrap_or(50);
    
    match db_manager.search_documents(&query, Some(limit)).await {
        Ok(documents) => {
            let response = PaginatedResponse {
                items: documents.clone(),
                total: documents.len() as i64,
                limit,
                offset: 0,
            };
            Ok(ApiResponse::success(response))
        },
        Err(e) => Ok(ApiResponse::error(format!("搜索文档失败: {}", e))),
    }
}

// ==================== 向量相关命令 ====================

/// 创建向量记录
#[command]
pub async fn create_vector(
    app_handle: AppHandle,
    config: State<'_, JanDBConfig>,
    request: CreateVectorRequest,
) -> Result<ApiResponse<VectorRecord>, String> {
    let db_manager = DatabaseManager::new(app_handle, config.database.clone());
    
    let vector = VectorRecord {
        id: Uuid::new_v4().to_string(),
        document_id: request.document_id,
        chunk_index: request.chunk_index,
        content: request.content,
        vector_id: request.vector_id,
        created_at: chrono::Utc::now(),
    };

    match db_manager.create_vector(&vector).await {
        Ok(_) => Ok(ApiResponse::success(vector)),
        Err(e) => Ok(ApiResponse::error(format!("创建向量记录失败: {}", e))),
    }
}

/// 获取文档的向量记录
#[command]
pub async fn get_document_vectors(
    app_handle: AppHandle,
    config: State<'_, JanDBConfig>,
    document_id: String,
) -> Result<ApiResponse<Vec<VectorRecord>>, String> {
    let db_manager = DatabaseManager::new(app_handle, config.database.clone());
    
    match db_manager.get_document_vectors(&document_id).await {
        Ok(vectors) => Ok(ApiResponse::success(vectors)),
        Err(e) => Ok(ApiResponse::error(format!("获取向量记录失败: {}", e))),
    }
}

/// 删除文档的向量记录
#[command]
pub async fn delete_document_vectors(
    app_handle: AppHandle,
    config: State<'_, JanDBConfig>,
    document_id: String,
) -> Result<ApiResponse<bool>, String> {
    let db_manager = DatabaseManager::new(app_handle, config.database.clone());
    
    match db_manager.delete_vectors_by_document(&document_id).await {
        Ok(_) => Ok(ApiResponse::success(true)),
        Err(e) => Ok(ApiResponse::error(format!("删除向量记录失败: {}", e))),
    }
}

// ==================== 图相关命令 ====================

/// 创建图节点
#[command]
pub async fn create_graph_node(
    app_handle: AppHandle,
    config: State<'_, JanDBConfig>,
    request: CreateGraphNodeRequest,
) -> Result<ApiResponse<GraphNodeRecord>, String> {
    let db_manager = DatabaseManager::new(app_handle, config.database.clone());
    
    let node = GraphNodeRecord {
        id: Uuid::new_v4().to_string(),
        node_type: request.node_type,
        name: request.name,
        properties: request.properties.map(|props| serde_json::to_string(&props).unwrap_or_default()),
        neo4j_id: request.neo4j_id,
        created_at: chrono::Utc::now(),
    };

    match db_manager.create_graph_node(&node).await {
        Ok(_) => Ok(ApiResponse::success(node)),
        Err(e) => Ok(ApiResponse::error(format!("创建图节点失败: {}", e))),
    }
}

/// 创建图关系
#[command]
pub async fn create_graph_relation(
    app_handle: AppHandle,
    config: State<'_, JanDBConfig>,
    request: CreateGraphRelationRequest,
) -> Result<ApiResponse<GraphRelationRecord>, String> {
    let db_manager = DatabaseManager::new(app_handle, config.database.clone());
    
    let relation = GraphRelationRecord {
        id: Uuid::new_v4().to_string(),
        from_node_id: request.from_node_id,
        to_node_id: request.to_node_id,
        relation_type: request.relation_type,
        properties: request.properties.map(|props| serde_json::to_string(&props).unwrap_or_default()),
        neo4j_id: request.neo4j_id,
        created_at: chrono::Utc::now(),
    };

    match db_manager.create_graph_relation(&relation).await {
        Ok(_) => Ok(ApiResponse::success(relation)),
        Err(e) => Ok(ApiResponse::error(format!("创建图关系失败: {}", e))),
    }
}

/// 获取节点关系
#[command]
pub async fn get_node_relations(
    app_handle: AppHandle,
    config: State<'_, JanDBConfig>,
    node_id: String,
) -> Result<ApiResponse<Vec<GraphRelationRecord>>, String> {
    let db_manager = DatabaseManager::new(app_handle, config.database.clone());
    
    match db_manager.get_node_relations(&node_id).await {
        Ok(relations) => Ok(ApiResponse::success(relations)),
        Err(e) => Ok(ApiResponse::error(format!("获取节点关系失败: {}", e))),
    }
}

/// 列出图节点
#[command]
pub async fn list_graph_nodes(
    app_handle: AppHandle,
    config: State<'_, JanDBConfig>,
    options: Option<QueryOptions>,
) -> Result<ApiResponse<PaginatedResponse<GraphNodeRecord>>, String> {
    let db_manager = DatabaseManager::new(app_handle, config.database.clone());
    
    let limit = options.as_ref().and_then(|o| o.limit).unwrap_or(50);
    let offset = options.as_ref().and_then(|o| o.offset).unwrap_or(0);
    
    match db_manager.list_graph_nodes(Some(limit), Some(offset)).await {
        Ok(nodes) => {
            let response = PaginatedResponse {
                items: nodes.clone(),
                total: nodes.len() as i64,
                limit,
                offset,
            };
            Ok(ApiResponse::success(response))
        },
        Err(e) => Ok(ApiResponse::error(format!("列出图节点失败: {}", e))),
    }
}

// ==================== 系统管理命令 ====================

/// 初始化数据库
#[command]
pub async fn initialize_database(
    app_handle: AppHandle,
    config: State<'_, JanDBConfig>,
) -> Result<ApiResponse<bool>, String> {
    let db_manager = DatabaseManager::new(app_handle, config.database.clone());
    
    match db_manager.initialize().await {
        Ok(_) => Ok(ApiResponse::success(true)),
        Err(e) => Ok(ApiResponse::error(format!("初始化数据库失败: {}", e))),
    }
}

/// 获取存储统计信息
#[command]
pub async fn get_storage_stats(
    app_handle: AppHandle,
    config: State<'_, JanDBConfig>,
) -> Result<ApiResponse<HashMap<String, serde_json::Value>>, String> {
    let db_manager = DatabaseManager::new(app_handle, config.database.clone());
    
    let mut stats = HashMap::new();
    
    // 获取文档统计
    match db_manager.list_documents(None, None).await {
        Ok(documents) => {
            stats.insert("document_count".to_string(), serde_json::Value::Number(serde_json::Number::from(documents.len())));
        },
        Err(_) => {
            stats.insert("document_count".to_string(), serde_json::Value::Number(serde_json::Number::from(0)));
        }
    }
    
    // 获取向量统计
    match db_manager.list_graph_nodes(None, None).await {
        Ok(nodes) => {
            stats.insert("graph_node_count".to_string(), serde_json::Value::Number(serde_json::Number::from(nodes.len())));
        },
        Err(_) => {
            stats.insert("graph_node_count".to_string(), serde_json::Value::Number(serde_json::Number::from(0)));
        }
    }
    
    stats.insert("engine".to_string(), serde_json::Value::String(config.database.engine.clone()));
    stats.insert("uptime".to_string(), serde_json::Value::Number(serde_json::Number::from(0))); // TODO: 实现实际的运行时间统计
    
    Ok(ApiResponse::success(stats))
}

/// 健康检查
#[command]
pub async fn health_check(
    app_handle: AppHandle,
    config: State<'_, JanDBConfig>,
) -> Result<ApiResponse<HashMap<String, serde_json::Value>>, String> {
    let db_manager = DatabaseManager::new(app_handle, config.database.clone());
    
    let mut health = HashMap::new();
    let mut checks = Vec::new();
    
    // 检查数据库连接
    match db_manager.list_documents(Some(1), Some(0)).await {
        Ok(_) => {
            checks.push(serde_json::json!({
                "name": "database_connection",
                "status": "pass",
                "message": "数据库连接正常"
            }));
        },
        Err(e) => {
            checks.push(serde_json::json!({
                "name": "database_connection",
                "status": "fail",
                "message": format!("数据库连接失败: {}", e)
            }));
        }
    }
    
    let overall_status = if checks.iter().all(|check| check["status"] == "pass") {
        "healthy"
    } else {
        "unhealthy"
    };
    
    health.insert("status".to_string(), serde_json::Value::String(overall_status.to_string()));
    health.insert("checks".to_string(), serde_json::Value::Array(checks));
    
    Ok(ApiResponse::success(health))
}


