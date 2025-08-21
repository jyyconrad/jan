//! Jan-DB 配置系统
//! 基于官方插件的简化配置设计

use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use anyhow::Result;

/// Jan-DB 主配置结构
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct JanDBConfig {
    /// 核心数据库配置 - 使用 tauri-plugin-sql
    pub database: DatabaseConfig,
    
    /// 向量存储配置 - 使用 Qdrant
    pub vector: Option<VectorConfig>,
    
    /// 图数据库配置 - 使用 Neo4j
    pub graph: Option<GraphConfig>,
    
    /// 文件存储配置 - 使用 tauri-plugin-fs
    pub files: FileConfig,
    
    /// 应用配置
    pub app: AppConfig,
}

/// 数据库配置 - 基于 tauri-plugin-sql
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DatabaseConfig {
    /// 数据库连接 URL
    /// 格式: "sqlite:./data/jan.db" | "postgres://user:pass@host:port/db"
    pub url: String,
    
    /// 连接池配置
    pub pool: Option<PoolConfig>,
    
    /// 查询超时时间（毫秒）
    pub query_timeout: Option<u64>,
}

/// 连接池配置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PoolConfig {
    /// 最大连接数
    pub max_connections: Option<u32>,
    
    /// 最小连接数
    pub min_connections: Option<u32>,
    
    /// 获取连接超时时间（毫秒）
    pub acquire_timeout: Option<u64>,
}

/// 向量存储配置 - 基于 Qdrant
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct VectorConfig {
    /// Qdrant 服务地址
    pub url: String,
    
    /// API 密钥（可选）
    pub api_key: Option<String>,
    
    /// 默认集合名称
    pub collection: String,
    
    /// 请求超时时间（毫秒）
    pub timeout: Option<u64>,
    
    /// 向量维度
    pub dimension: u32,
    
    /// 距离度量方式
    pub distance: VectorDistance,
}

/// 向量距离度量方式
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum VectorDistance {
    Cosine,
    Euclidean,
    Dot,
}

/// 图数据库配置 - 基于 Neo4j
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GraphConfig {
    /// Neo4j 连接 URL
    pub url: String,
    
    /// 用户名
    pub username: String,
    
    /// 密码
    pub password: String,
    
    /// 数据库名称（可选，默认为 "neo4j"）
    pub database: Option<String>,
    
    /// 连接超时时间（毫秒）
    pub timeout: Option<u64>,
}

/// 文件存储配置 - 基于 tauri-plugin-fs
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FileConfig {
    /// 数据根目录
    pub data_dir: PathBuf,
    
    /// 上传文件目录
    pub uploads_dir: PathBuf,
    
    /// 备份目录
    pub backups_dir: PathBuf,
    
    /// 临时文件目录
    pub temp_dir: PathBuf,
    
    /// 最大文件大小（字节）
    pub max_file_size: Option<u64>,
}

/// 应用配置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AppConfig {
    /// 应用名称
    pub name: String,
    
    /// 版本号
    pub version: String,
    
    /// 日志级别
    pub log_level: LogLevel,
    
    /// 是否启用开发模式
    pub dev_mode: bool,
    
    /// 服务端口（如果启用 API 服务）
    pub port: Option<u16>,
}

/// 日志级别
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum LogLevel {
    Error,
    Warn,
    Info,
    Debug,
    Trace,
}

impl Default for JanDBConfig {
    fn default() -> Self {
        Self {
            database: DatabaseConfig::default(),
            vector: Some(VectorConfig::default()),
            graph: None, // 图数据库默认不启用
            files: FileConfig::default(),
            app: AppConfig::default(),
        }
    }
}

impl Default for DatabaseConfig {
    fn default() -> Self {
        Self {
            url: "sqlite:./data/jan.db".to_string(),
            pool: Some(PoolConfig::default()),
            query_timeout: Some(30000), // 30秒
        }
    }
}

impl Default for PoolConfig {
    fn default() -> Self {
        Self {
            max_connections: Some(10),
            min_connections: Some(1),
            acquire_timeout: Some(30000), // 30秒
        }
    }
}

impl Default for VectorConfig {
    fn default() -> Self {
        Self {
            url: "http://localhost:6333".to_string(),
            api_key: None,
            collection: "jan_vectors".to_string(),
            timeout: Some(30000), // 30秒
            dimension: 1536, // OpenAI embedding 维度
            distance: VectorDistance::Cosine,
        }
    }
}

impl Default for FileConfig {
    fn default() -> Self {
        Self {
            data_dir: PathBuf::from("./data"),
            uploads_dir: PathBuf::from("./data/uploads"),
            backups_dir: PathBuf::from("./data/backups"),
            temp_dir: PathBuf::from("./data/temp"),
            max_file_size: Some(100 * 1024 * 1024), // 100MB
        }
    }
}

impl Default for AppConfig {
    fn default() -> Self {
        Self {
            name: "Jan-DB".to_string(),
            version: "0.1.0".to_string(),
            log_level: LogLevel::Info,
            dev_mode: false,
            port: None,
        }
    }
}

/// 配置管理器
pub struct ConfigManager {
    config: JanDBConfig,
}

impl ConfigManager {
    /// 从文件加载配置
    pub fn load_from_file<P: AsRef<std::path::Path>>(path: P) -> Result<Self> {
        let content = std::fs::read_to_string(path)?;
        let config: JanDBConfig = toml::from_str(&content)?;
        Ok(Self { config })
    }
    
    /// 从默认位置加载配置
    pub fn load_default() -> Result<Self> {
        let config_path = Self::default_config_path();
        
        if config_path.exists() {
            Self::load_from_file(config_path)
        } else {
            // 如果配置文件不存在，创建默认配置
            let config = JanDBConfig::default();
            let manager = Self { config };
            manager.save_to_file(config_path)?;
            Ok(manager)
        }
    }
    
    /// 保存配置到文件
    pub fn save_to_file<P: AsRef<std::path::Path>>(&self, path: P) -> Result<()> {
        let content = toml::to_string_pretty(&self.config)?;
        
        // 确保目录存在
        if let Some(parent) = path.as_ref().parent() {
            std::fs::create_dir_all(parent)?;
        }
        
        std::fs::write(path, content)?;
        Ok(())
    }
    
    /// 获取配置
    pub fn config(&self) -> &JanDBConfig {
        &self.config
    }
    
    /// 获取可变配置
    pub fn config_mut(&mut self) -> &mut JanDBConfig {
        &mut self.config
    }
    
    /// 验证配置
    pub fn validate(&self) -> Result<()> {
        // 验证数据库 URL
        if self.config.database.url.is_empty() {
            anyhow::bail!("数据库 URL 不能为空");
        }
        
        // 验证向量配置
        if let Some(vector) = &self.config.vector {
            if vector.url.is_empty() {
                anyhow::bail!("向量数据库 URL 不能为空");
            }
            if vector.collection.is_empty() {
                anyhow::bail!("向量集合名称不能为空");
            }
            if vector.dimension == 0 {
                anyhow::bail!("向量维度必须大于 0");
            }
        }
        
        // 验证图数据库配置
        if let Some(graph) = &self.config.graph {
            if graph.url.is_empty() {
                anyhow::bail!("图数据库 URL 不能为空");
            }
            if graph.username.is_empty() {
                anyhow::bail!("图数据库用户名不能为空");
            }
        }
        
        // 验证文件配置
        if !self.config.files.data_dir.is_absolute() {
            // 相对路径是允许的，但需要确保目录可以创建
        }
        
        Ok(())
    }
    
    /// 获取默认配置文件路径
    fn default_config_path() -> PathBuf {
        PathBuf::from("./config/jan-db.toml")
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;
    
    #[test]
    fn test_default_config() {
        let config = JanDBConfig::default();
        assert_eq!(config.database.url, "sqlite:./data/jan.db");
        assert!(config.vector.is_some());
        assert!(config.graph.is_none());
    }
    
    #[test]
    fn test_config_serialization() {
        let config = JanDBConfig::default();
        let toml_str = toml::to_string(&config).unwrap();
        let deserialized: JanDBConfig = toml::from_str(&toml_str).unwrap();
        
        assert_eq!(config.database.url, deserialized.database.url);
    }
    
    #[test]
    fn test_config_manager() {
        let temp_dir = tempdir().unwrap();
        let config_path = temp_dir.path().join("test-config.toml");
        
        // 创建配置管理器
        let manager = ConfigManager {
            config: JanDBConfig::default(),
        };
        
        // 保存配置
        manager.save_to_file(&config_path).unwrap();
        
        // 加载配置
        let loaded_manager = ConfigManager::load_from_file(&config_path).unwrap();
        
        assert_eq!(
            manager.config.database.url,
            loaded_manager.config.database.url
        );
    }
    
    #[test]
    fn test_config_validation() {
        let mut config = JanDBConfig::default();
        let manager = ConfigManager { config: config.clone() };
        
        // 默认配置应该有效
        assert!(manager.validate().is_ok());
        
        // 测试无效配置
        config.database.url = String::new();
        let invalid_manager = ConfigManager { config };
        assert!(invalid_manager.validate().is_err());
    }
}
