/**
 * 本地文档存储实现
 * 采用混合存储策略：文件系统存储内容 + SQLite存储元数据
 * 实现 IDocumentStorage 接口规范
 */

import * as fs from 'fs/promises';
import * as path from 'path';
import * as crypto from 'crypto';
import {
  Document,
  DocumentChunk,
  Collection,
  Tag,
  DocumentType,
  DocumentStatus,
  DocumentSearchResult,
  DocumentStats,
  DocumentMetadata,
  QueryOptions
} from '../../types/knowledge';

import { StorageConfig } from '../config/storageConfig';
import { StorageBase } from '../manager/StorageBase';
import { PluginSqlStorage } from '../manager/SQLiteStorage';
import { aw } from 'vitest/dist/chunks/reporters.nr4dxCkA.js';

/**
 * 本地文档存储配置
 */
export interface LocalDocumentStorageConfig extends StorageConfig {
  /** 数据库文件路径 */
  dbPath: string;
  /** 文件存储根目录 */
  filesRoot: string;
  /** 是否启用全文搜索 */
  enableFullTextSearch: boolean;
  /** 最大文件大小（字节） */
  maxFileSize: number;
  /** 支持的文件类型 */
  supportedTypes: DocumentType[];
}

/**
 * 文件存储信息
 */
interface FileStorageInfo {
  /** 相对路径 */
  relativePath: string;
  /** 绝对路径 */
  absolutePath: string;
  /** 文件哈希 */
  hash: string;
}

/**
 /**
  * 本地文档存储实现类
  */
export class LocalDocumentStorage {

  private config: LocalDocumentStorageConfig;
  private initialized = false;
  private storage: StorageBase= {} as any;

  constructor(config: LocalDocumentStorageConfig) {
    this.config = config;
    this.initialize();
  }

  /**
   * 初始化存储
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    // 确保文件目录存在
    await this.ensureDirectories();

    this.storage = new PluginSqlStorage(this.config);

    this.initialized = true;
  }

  /**
   * 关闭存储连接
   */
  async close(): Promise<void> {
    if (this.initialized) {
      this.initialized = false;
    }
  }
  /**
   * 创建文档
   */
  async createDocument(
    document: Omit<Document, 'id' | 'created' | 'updated'>,
    content: Buffer | string
  ): Promise<Document> {
    await this.ensureInitialized();

    const id = this.generateId();
    const now = Date.now();

    // 存储文件内容
    const fileInfo = await this.storeFile(id, document.type, content);

    // 计算文档元数据
    const metadata = await this.extractMetadata(content, document.type, fileInfo.hash);

    const fullDocument: Document = {
      ...document,
      id,
      created: now,
      updated: now,
      source: fileInfo.relativePath,
      size: Buffer.isBuffer(content) ? content.length : Buffer.byteLength(content, 'utf8'),
      metadata: { ...document.metadata, ...metadata },
      status: DocumentStatus.INDEXED
    };

    this.storage.insert('documents', fullDocument);

    // 如果启用全文搜索，插入FTS表
    if (this.config.enableFullTextSearch) {
      await this.indexDocumentForFullTextSearch(fullDocument, content);
    }

    return fullDocument;
  }

  /**
   * 获取文档
   */
  async getDocument(id: string): Promise<Document | null> {
    await this.ensureInitialized();

    return this.storage.get<Document>('documents', 'id = ?', [id]);

  }
  async getDocumentChunks(documentId: string) :Promise<DocumentChunk[] | null>{
       await this.ensureInitialized();
       const sql=`        SELECT * FROM document_chunk
        WHERE document_id = ?`;
       return this.storage.query<DocumentChunk>(sql,[documentId]);
  }



  /**
   * 获取文档内容
   */
  async getDocumentContent(id: string): Promise<string | null> {
    await this.ensureInitialized();

    const document = await this.getDocument(id);
    if (!document) return null;

    try {
      const filePath = path.join(this.config.filesRoot, document.source);
      const content = await fs.readFile(filePath, 'utf8');

      // 更新最后访问时间
      await this.updateLastAccessed(id);

      return content;
    } catch (error) {
      console.error(`Failed to read document content for ${id}:`, error);
      return null;
    }
  }

  /**
   * 更新文档
   */
  async updateDocument(id: string, updates: Partial<Document>): Promise<Document | null> {
    await this.ensureInitialized();

    const existing = await this.getDocument(id);
    if (!existing) return null;

    const updated: Document = {
      ...existing,
      ...updates,
      id, // 确保ID不被更改
      updated: Date.now()
    };
    this.storage.update('documents', updated, 'id = ?', [id]);
    return updated;
  }

  /**
   * 删除文档
   */
  async deleteDocument(id: string): Promise<boolean> {
    await this.ensureInitialized();

    const document = await this.getDocument(id);
    if (!document) return false;

    // 删除文件
    try {
      const filePath = path.join(this.config.filesRoot, document.source);
      await fs.unlink(filePath);
    } catch (error) {
      console.warn(`Failed to delete file for document ${id}:`, error);
    }

    // 删除数据库记录
    this.storage.delete('documents', 'id = ?', [id]);

    return true;
  }

  /**
   * 搜索文档
   */
  async searchDocuments(
    query: string,
    options: QueryOptions = {}
  ): Promise<DocumentSearchResult[]> {
    await this.ensureInitialized();

    const { pagination = {} } = options;
    const { limit = 10, offset = 0 } = pagination;
    const results: DocumentSearchResult[] = [];
    const searchPattern = `%${query}%`;


    // 基础文本搜索
    const rows = await this.storage.query<Document>(`
        SELECT * FROM documents
        WHERE title LIKE ? OR summary LIKE ?
        ORDER BY updated DESC
        LIMIT ? OFFSET ?
      `, [searchPattern, searchPattern, limit, offset]);

    rows.forEach(row => {
      results.push({
        document: row,
        chunks: [],
        score: 1.0,
        match_type: 'full_text',
        highlights: []
      });
    });

    return results;
  }

  /**
   * 列出文档
   */
  async listDocuments(options: QueryOptions = {}): Promise<Document[]> {
    await this.ensureInitialized();

    const {
        pagination,
        sort,
        filters,
        include,
        exclude
    } = options;

    let query = 'SELECT * FROM documents WHERE 1=1';
    const params: any[] = [];

    // 应用过滤器
    if (filters){
      filters.forEach(filter=>{
        query += ` AND ${filter.field} `;
        switch(filter.operator){
          case 'eq':
            query += '=';
            break;
          case 'ne':
            query += '!=';
            break;
          case 'gt':
            query += '>';
            break;
          case 'lt':
            query += '<';
            break;
            break
          case 'gte':
            query += '>=';
            break;
          case 'lte':
            query += '<=';
            break;
          case 'in':
          case 'contains':
          case 'starts_with':
          case 'ends_with':
            break;
        }
        params.push(filter.value);
      })
    }

    // 排序
    sort?.forEach((sortItem,index)=>{
      if(index===0){
        query += ' ORDER BY ';
      }
      query += `${sortItem.field} ${sortItem.order.toUpperCase()}`
      if(index<sort.length){
        query+=','
      }
    })
    query += ' LIMIT ? OFFSET ?';
    params.push(pagination?.limit||50, pagination?.offset||0);
    return this.storage.query<Document>(query,params);
  }

  /**
   * 获取文档统计信息
   */
  // async getDocumentStats(): Promise<DocumentStats> {
  //   await this.ensureInitialized();
  // }

  /**
   * 私有方法：确保初始化
   */
  private async ensureInitialized(): Promise<void> {
    if (!this.initialized) {
      await this.initialize();
    }
  }

  /**
   * 私有方法：确保目录存在
   */
  private async ensureDirectories(): Promise<void> {
    const dirs = [
      this.config.filesRoot,
      path.join(this.config.filesRoot, 'documents'),
      path.join(this.config.filesRoot, 'images'),
      path.join(this.config.filesRoot, 'media')
    ];

    for (const dir of dirs) {
      try {
        await fs.mkdir(dir, { recursive: true });
      } catch (error) {
        console.error(`Failed to create directory ${dir}:`, error);
      }
    }
  }

  /**
   * 私有方法：创建数据库表
   */
  private createTables(): void {
    // 文档表
    this.storage.execute(`
      CREATE TABLE IF NOT EXISTS documents (
        id TEXT PRIMARY KEY,
        object TEXT NOT NULL,
        title TEXT NOT NULL,
        type TEXT NOT NULL,
        status TEXT NOT NULL,
        source TEXT NOT NULL,
        size INTEGER NOT NULL,
        summary TEXT,
        collection_id TEXT NOT NULL,
        tags TEXT NOT NULL DEFAULT '[]',
        created INTEGER NOT NULL,
        updated INTEGER NOT NULL,
        last_accessed INTEGER,
        metadata TEXT NOT NULL DEFAULT '{}',
        processing_config TEXT,
        extra TEXT
      )
    `);

    // 创建索引
    this.storage.execute(`
      CREATE INDEX IF NOT EXISTS idx_documents_collection ON documents(collection_id);
      CREATE INDEX IF NOT EXISTS idx_documents_type ON documents(type);
      CREATE INDEX IF NOT EXISTS idx_documents_status ON documents(status);
      CREATE INDEX IF NOT EXISTS idx_documents_created ON documents(created);
      CREATE INDEX IF NOT EXISTS idx_documents_updated ON documents(updated);
    `);

    // 全文搜索表（如果启用）
    if (this.config.enableFullTextSearch) {
      // this.db.exec(`
      //   CREATE VIRTUAL TABLE IF NOT EXISTS document_fts USING fts5(
      //     document_id,
      //     title,
      //     content,
      //     summary,
      //     content='documents',
      //     content_rowid='rowid'
      //   );
      // `);
    }
    if(this.config.vector.enabled){
      this.storage.createVectorTable('document_vec',this.config.vector.defaultDimensions);
    }
  }

  /**
   * 私有方法：存储文件
   */
  private async storeFile(
    documentId: string,
    type: DocumentType,
    content: Buffer | string
  ): Promise<FileStorageInfo> {
    const buffer = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');
    const hash = crypto.createHash('sha256').update(buffer).digest('hex');

    // 根据类型确定子目录
    const subDir = this.getSubDirectoryForType(type);
    const filename = `${documentId}.${this.getExtensionForType(type)}`;
    const relativePath = path.join(subDir, filename);
    const absolutePath = path.join(this.config.filesRoot, relativePath);

    // 确保目录存在
    await fs.mkdir(path.dirname(absolutePath), { recursive: true });

    // 写入文件
    await fs.writeFile(absolutePath, buffer);

    return {
      relativePath,
      absolutePath,
      hash
    };
  }

  /**
   * 私有方法：生成文档ID
   */
  private generateId(): string {
    return crypto.randomUUID();
  }

  /**
   * 私有方法：提取文档元数据
   */
  private async extractMetadata(
    content: Buffer | string,
    type: DocumentType,
    hash: string
  ): Promise<DocumentMetadata> {
    const buffer = Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8');

    return {
      filename: `${type}_document`,
      mime_type: this.getMimeTypeForType(type),
      hash: hash,
      encoding: 'utf-8',
      language: 'auto',
      word_count: this.countWords(content.toString()),
      char_count: content.toString().length
    };
  }

  /**
   /**
    * 私有方法：统计单词数
    */
  private countWords(text: string): number {
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  }

  /**
   * 私有方法：获取MIME类型
   */
  private getMimeTypeForType(type: DocumentType): string {
    switch (type) {
      case DocumentType.TEXT:
        return 'text/plain';
      case DocumentType.MARKDOWN:
        return 'text/markdown';
      case DocumentType.WEB_PAGE:
        return 'text/html';
      case DocumentType.PDF:
        return 'application/pdf';
      case DocumentType.IMAGE:
        return 'image/jpeg';
      case DocumentType.AUDIO:
        return 'audio/mpeg';
      case DocumentType.VIDEO:
        return 'video/mp4';
      default:
        return 'text/plain';
    }
  }

  /**
   * 私有方法：为全文搜索建立索引
   */
  private async indexDocumentForFullTextSearch(
    document: Document,
    content: Buffer | string
  ): Promise<void> {
    if (!this.config.enableFullTextSearch) return;

    // 分别处理不同的文件类型
  }

  /**
   * 私有方法：更新最后访问时间
   */
  private async updateLastAccessed(id: string): Promise<void> {
    const stmt = this.storage.execute('UPDATE documents SET last_accessed = ? WHERE id = ?',[Date.now(), id]);
  }

  /**
   * 私有方法：根据文档类型获取子目录
   */
  private getSubDirectoryForType(type: DocumentType): string {
    switch (type) {
      case DocumentType.TEXT:
      case DocumentType.MARKDOWN:
      case DocumentType.WEB_PAGE:
      case DocumentType.PDF:
        return 'documents';
      case DocumentType.IMAGE:
        return 'images';
      case DocumentType.AUDIO:
      case DocumentType.VIDEO:
        return 'media';
      default:
        return 'documents';
    }
  }

  /**
   * 私有方法：根据文档类型获取文件扩展名
   */
  private getExtensionForType(type: DocumentType): string {
    switch (type) {
      case DocumentType.TEXT:
        return 'txt';
      case DocumentType.MARKDOWN:
        return 'md';
      case DocumentType.WEB_PAGE:
        return 'html';
      case DocumentType.PDF:
        return 'pdf';
      case DocumentType.IMAGE:
        return 'jpg';
      case DocumentType.AUDIO:
        return 'mp3';
      case DocumentType.VIDEO:
        return 'mp4';
      default:
        return 'txt';
    }
  }
}





