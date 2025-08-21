/**
 * ID生成器工具
 * 为知识库实体生成唯一标识符
 */

/**
 * 生成唯一ID
 * @param prefix 前缀标识
 * @returns 唯一ID字符串
 */
export function generateId(prefix: string = 'id'): string {
  const timestamp = Date.now().toString(36)
  const randomStr = Math.random().toString(36).substring(2, 8)
  return `${prefix}_${timestamp}_${randomStr}`
}

/**
 * 生成文档ID
 */
export function generateDocumentId(): string {
  return generateId('doc')
}

/**
 * 生成集合ID
 */
export function generateCollectionId(): string {
  return generateId('col')
}

/**
 * 生成标签ID
 */
export function generateTagId(): string {
  return generateId('tag')
}

/**
 * 生成分块ID
 */
export function generateChunkId(): string {
  return generateId('chunk')
}

/**
 * 验证ID格式
 * @param id 待验证的ID
 * @param prefix 期望的前缀
 */
export function validateId(id: string, prefix?: string): boolean {
  if (!id || typeof id !== 'string') {
    return false
  }
  
  const parts = id.split('_')
  if (parts.length !== 3) {
    return false
  }
  
  if (prefix && parts[0] !== prefix) {
    return false
  }
  
  return true
}
