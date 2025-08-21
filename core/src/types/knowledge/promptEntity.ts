/**
 * 提示词实体类型定义
 * 定义提示词相关的数据结构
 */

/**
 * 提示词实体类型
 */
export type Prompt = {
  /** 提示词唯一标识符 */
  id: string
  /** 提示词名称 */
  name: string
  /** 提示词描述 */
  description?: string
  /** 提示词内容模板 */
  template: string
  /** 提示词变量定义 */
  variables: PromptVariable[]
  /** 提示词分类 */
  category?: string
  /** 提示词标签 */
  tags: string[]
  /** 是否为系统提示词 */
  is_system: boolean
  /** 是否启用 */
  enabled: boolean
  /** 版本号 */
  version: string
  /** 创建者 */
  created_by?: string
  /** 使用统计 */
  usage_stats: PromptUsageStats
  /** 创建时间 */
  created: number
  /** 更新时间 */
  updated: number
  /** 附加元数据 */
  metadata?: Record<string, unknown>
}

/**
 * 提示词变量定义
 */
export type PromptVariable = {
  /** 变量名 */
  name: string
  /** 变量类型 */
  type: 'string' | 'number' | 'boolean' | 'array' | 'object'
  /** 变量描述 */
  description?: string
  /** 是否必需 */
  required: boolean
  /** 默认值 */
  default_value?: unknown
  /** 变量验证规则 */
  validation?: PromptVariableValidation
  /** 变量示例 */
  examples?: unknown[]
}

/**
 * 提示词变量验证规则
 */
export type PromptVariableValidation = {
  /** 最小长度/值 */
  min?: number
  /** 最大长度/值 */
  max?: number
  /** 正则表达式模式 */
  pattern?: string
  /** 枚举值 */
  enum?: unknown[]
  /** 自定义验证函数 */
  custom?: string
}

/**
 * 提示词使用统计
 */
export type PromptUsageStats = {
  /** 总使用次数 */
  total_uses: number
  /** 成功执行次数 */
  successful_uses: number
  /** 失败执行次数 */
  failed_uses: number
  /** 平均执行时间（毫秒） */
  average_execution_time: number
  /** 最后使用时间 */
  last_used?: number
  /** 最近30天使用次数 */
  recent_uses: number
}

/**
 * 提示词执行结果
 */
export type PromptExecutionResult = {
  /** 执行是否成功 */
  success: boolean
  /** 生成的内容 */
  content?: string
  /** 错误信息 */
  error?: string
  /** 执行时间（毫秒） */
  execution_time: number
  /** 使用的变量值 */
  variables_used: Record<string, unknown>
  /** 执行时间戳 */
  executed_at: number
  /** 附加元数据 */
  metadata?: Record<string, unknown>
}

/**
 * 提示词搜索结果
 */
export type PromptSearchResult = {
  /** 提示词信息 */
  prompt: Prompt
  /** 匹配分数 */
  score: number
  /** 匹配的字段 */
  matched_fields: string[]
  /** 高亮片段 */
  highlights?: Record<string, string[]>
}

/**
 * 提示词分类
 */
export type PromptCategory = {
  /** 分类唯一标识符 */
  id: string
  /** 分类名称 */
  name: string
  /** 分类描述 */
  description?: string
  /** 父分类ID */
  parent_id?: string
  /** 分类图标 */
  icon?: string
  /** 分类颜色 */
  color?: string
  /** 排序权重 */
  sort_order: number
  /** 提示词数量 */
  prompt_count: number
  /** 创建时间 */
  created: number
  /** 更新时间 */
  updated: number
}

/**
 * 提示词模板
 */
export type PromptTemplate = {
  /** 模板唯一标识符 */
  id: string
  /** 模板名称 */
  name: string
  /** 模板描述 */
  description?: string
  /** 模板内容 */
  content: string
  /** 模板类型 */
  type: 'system' | 'user' | 'assistant' | 'function'
  /** 适用场景 */
  use_cases: string[]
  /** 模板标签 */
  tags: string[]
  /** 是否为内置模板 */
  is_builtin: boolean
  /** 创建者 */
  created_by?: string
  /** 创建时间 */
  created: number
  /** 更新时间 */
  updated: number
}

/**
 * 提示词版本
 */
export type PromptVersion = {
  /** 版本唯一标识符 */
  id: string
  /** 提示词ID */
  prompt_id: string
  /** 版本号 */
  version: string
  /** 版本内容 */
  template: string
  /** 变量定义 */
  variables: PromptVariable[]
  /** 变更说明 */
  changelog?: string
  /** 创建者 */
  created_by?: string
  /** 创建时间 */
  created: number
  /** 是否为当前版本 */
  is_current: boolean
}


// 从 knowledgeInterface 导入需要的类型
import type { ResponseResult, QueryOptions } from './knowledgeInterface'
