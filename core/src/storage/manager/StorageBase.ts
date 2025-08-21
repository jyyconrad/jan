// storage/StorageBase.ts
import Database from '@tauri-apps/plugin-sql'
import { StorageConfig } from '../config/storageConfig';
import { aw } from 'vitest/dist/chunks/reporters.nr4dxCkA.js';

/**
 * 抽象存储基类，定义通用接口
 */
export abstract class StorageBase {
    protected db!: Database;
    private initialized = false;

    constructor(config: StorageConfig) {
        if (config) {
            if (config.database && config.database.dbPath) {
                this.connect(config.database.dbPath);
            }
            if (config.vector && config.vector.enabled) {
                
            }
        }
    }
    async connect(conn_str: string): Promise<void> {
        this.db = await Database.load(conn_str);
        this.initialized = true;
    }
    public execute(sql: string, params?: any[]): Promise<any> {
        return this.db.execute(sql, params);
    }
    public query<T = any>(sql: string, params?: any[]): Promise<T[]> {
        return this.db.select<T[]>(sql, params);
    }

    public get<T = any>(table: string, where: string = 'id = $1', params: any[] = []): Promise<T> {
        return this.db.select<T>(`SELECT * FROM ${table} WHERE ${where}`, params);
    }

    // CRUD
    public insert(table: string, data: Record<string, any>): Promise<any> {
        const keys = Object.keys(data);
        const placeholders = keys.map(() => "?").join(",");
        const sql = `INSERT INTO ${table} (${keys.join(",")}) VALUES (${placeholders})`;
        return this.execute(sql, Object.values(data));
    }
    public update(table: string, data: Record<string, any>, where?: string, params: any[] = []): Promise<any> {
        const sets = Object.keys(data).map((k) => `${k}=?`).join(",");
        const sql = `UPDATE ${table} SET ${sets} WHERE ${where}`;
        return this.execute(sql, [...Object.values(data), ...params]);
    }
    public updateByKey(table: string, data: Record<string, any>, key: string): Promise<any> {
        const sets = Object.keys(data).map((k) => `${k}=?`).join(",");
        const where = `${key} = ${data[key]} `
        const sql = `UPDATE ${table} SET ${sets} WHERE ${where}`;
        return this.execute(sql, [...Object.values(data)]);
    }
    public delete(table: string, where: string, params?: any[]): Promise<any> {
        const sql = `DELETE FROM ${table} WHERE ${where}`;
        return this.execute(sql, params);
    }
    public select<T = any>(table: string, where?: string, params?: any[]): Promise<T[]> {
        const sql = where ? `SELECT * FROM ${table} WHERE ${where}` : `SELECT * FROM ${table}`;
        return this.query<T>(sql, params);
    }

    // 向量存储与检索
    public async createVectorTable(table: string, dim: number = 768): Promise<void> {
        const sql1 = `
      CREATE TABLE IF NOT EXISTS ${table} (
        id TEXT PRIMARY KEY,
        metadata TEXT
      )
    `;
        const sql2 = `
      CREATE VIRTUAL TABLE IF NOT EXISTS vss_${table} USING vss0(
        id TEXT PRIMARY KEY,
        embedding(${dim})
      )
    `;
        await this.execute(sql1);
        await this.execute(sql2);
    }
    public async insertVector(table: string, id: string, vector: number[], metadata?: Record<string, any>): Promise<void> {
        // 主表保存 metadata
        await this.execute(
            `INSERT OR REPLACE INTO ${table} (id, metadata) VALUES (?, ?)`,
            [id, JSON.stringify(metadata)]
        );
        // vss 表保存 embedding
        await this.execute(
            `INSERT OR REPLACE INTO vss_${table} (id, embedding) VALUES (?, ?)`,
            [id, JSON.stringify(vector)]
        );
    }
    public async searchVector(table: string, queryVector: number[], topK?: number): Promise<any[]> {
        const sql = `
      SELECT m.id, m.metadata, e.distance
      FROM vss_${table} e
      JOIN ${table} m ON e.id = m.id
      WHERE e.embedding MATCH vss_search(?)
      ORDER BY e.distance ASC
      LIMIT ?
    `;
        const rows = await this.query<{ id: string; metadata: string; distance: number }>(sql, [
            JSON.stringify(queryVector),
            topK,
        ]);
        return rows.map((r) => ({
            id: r.id,
            score: 1 / (1 + r.distance), // sqlite-vss 返回的是距离，这里转成相似度分数
            metadata: JSON.parse(r.metadata || "{}"),
        }));
    }
}


