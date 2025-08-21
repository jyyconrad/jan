/**
 * 知识图谱类型定义
 * 用于管理实体关系和知识网络结构
 */

/**
 * 节点类型枚举
 */
export enum NodeType {
  ENTITY = 'entity',
  CONCEPT = 'concept',
  DOCUMENT = 'document',
  PERSON = 'person',
  ORGANIZATION = 'organization',
  LOCATION = 'location',
  EVENT = 'event',
  TOPIC = 'topic',
  KEYWORD = 'keyword',
  CUSTOM = 'custom'
}

/**
 * 边类型枚举
 */
export enum EdgeType {
  RELATES_TO = 'relates_to',
  IS_A = 'is_a',
  PART_OF = 'part_of',
  CONTAINS = 'contains',
  MENTIONS = 'mentions',
  REFERENCES = 'references',
  SIMILAR_TO = 'similar_to',
  DEPENDS_ON = 'depends_on',
  CAUSES = 'causes',
  TEMPORAL = 'temporal',
  SPATIAL = 'spatial',
  CUSTOM = 'custom'
}

/**
 * 图谱节点类型
 * @stored
 */
export type GraphNode = {
  /** 节点唯一标识符 */
  id: string
  /** 对象类型标识 */
  object: string
  /** 节点类型 */
  type: NodeType
  /** 节点名称/标题 */
  name: string
  /** 节点描述 */
  description?: string
  /** 节点属性 */
  properties: NodeProperties
  /** 节点标签 */
  labels: string[]
  /** 创建时间戳 */
  created: number
  /** 更新时间戳 */
  updated: number
  /** 节点元数据 */
  metadata: NodeMetadata
}

/**
 * 节点属性类型
 */
export type NodeProperties = {
  /** 显示名称 */
  display_name?: string
  /** 别名列表 */
  aliases?: string[]
  /** 重要性权重 */
  weight?: number
  /** 置信度分数 */
  confidence?: number
  /** 来源文档ID列表 */
  source_documents?: string[]
  /** 提及次数 */
  mention_count?: number
  /** 自定义属性 */
  custom_properties?: Record<string, unknown>
}

/**
 * 节点元数据类型
 */
export type NodeMetadata = {
  /** 节点颜色（用于可视化） */
  color?: string
  /** 节点大小 */
  size?: number
  /** 位置坐标 */
  position?: { x: number; y: number }
  /** 是否固定位置 */
  fixed?: boolean
  /** 可见性 */
  visible?: boolean
  /** 分组信息 */
  group?: string
  /** 扩展元数据 */
  extra?: Record<string, unknown>
}

/**
 * 图谱边类型
 * @stored
 */
export type GraphEdge = {
  /** 边唯一标识符 */
  id: string
  /** 对象类型标识 */
  object: string
  /** 边类型 */
  type: EdgeType
  /** 源节点ID */
  source_id: string
  /** 目标节点ID */
  target_id: string
  /** 关系名称 */
  relation: string
  /** 边属性 */
  properties: EdgeProperties
  /** 创建时间戳 */
  created: number
  /** 更新时间戳 */
  updated: number
  /** 边元数据 */
  metadata: EdgeMetadata
}

/**
 * 边属性类型
 */
export type EdgeProperties = {
  /** 关系强度/权重 */
  weight?: number
  /** 置信度分数 */
  confidence?: number
  /** 方向性（有向/无向） */
  directed?: boolean
  /** 来源文档ID列表 */
  source_documents?: string[]
  /** 提及次数 */
  mention_count?: number
  /** 关系描述 */
  description?: string
  /** 自定义属性 */
  custom_properties?: Record<string, unknown>
}

/**
 * 边元数据类型
 */
export type EdgeMetadata = {
  /** 边颜色（用于可视化） */
  color?: string
  /** 边宽度 */
  width?: number
  /** 边样式 */
  style?: 'solid' | 'dashed' | 'dotted'
  /** 可见性 */
  visible?: boolean
  /** 标签位置 */
  label_position?: 'start' | 'middle' | 'end'
  /** 扩展元数据 */
  extra?: Record<string, unknown>
}

/**
 * 知识图谱类型
 * @stored
 */
export type KnowledgeGraph = {
  /** 图谱唯一标识符 */
  id: string
  /** 对象类型标识 */
  object: string
  /** 图谱名称 */
  name: string
  /** 图谱描述 */
  description?: string
  /** 节点数量 */
  node_count: number
  /** 边数量 */
  edge_count: number
  /** 图谱配置 */
  config: GraphConfig
  /** 创建时间戳 */
  created: number
  /** 更新时间戳 */
  updated: number
  /** 图谱统计信息 */
  stats: GraphStats
  /** 图谱元数据 */
  metadata?: Record<string, unknown>
}

/**
 * 图谱配置类型
 */
export type GraphConfig = {
  /** 最大节点数 */
  max_nodes?: number
  /** 最大边数 */
  max_edges?: number
  /** 自动布局算法 */
  layout_algorithm?: LayoutAlgorithm
  /** 节点去重策略 */
  deduplication_strategy?: DeduplicationStrategy
  /** 关系抽取配置 */
  extraction_config?: ExtractionConfig
  /** 可视化配置 */
  visualization_config?: VisualizationConfig
}

/**
 * 布局算法枚举
 */
export enum LayoutAlgorithm {
  FORCE_DIRECTED = 'force_directed',
  CIRCULAR = 'circular',
  HIERARCHICAL = 'hierarchical',
  GRID = 'grid',
  RANDOM = 'random',
  CUSTOM = 'custom'
}

/**
 * 去重策略枚举
 */
export enum DeduplicationStrategy {
  EXACT_MATCH = 'exact_match',
  FUZZY_MATCH = 'fuzzy_match',
  SEMANTIC_SIMILARITY = 'semantic_similarity',
  CUSTOM = 'custom'
}

/**
 * 关系抽取配置类型
 */
export type ExtractionConfig = {
  /** 是否启用实体识别 */
  enable_ner?: boolean
  /** 是否启用关系抽取 */
  enable_relation_extraction?: boolean
  /** 最小置信度阈值 */
  min_confidence?: number
  /** 使用的NLP模型 */
  nlp_model?: string
  /** 自定义抽取规则 */
  custom_rules?: ExtractionRule[]
}

/**
 * 抽取规则类型
 */
export type ExtractionRule = {
  /** 规则名称 */
  name: string
  /** 规则类型 */
  type: 'pattern' | 'template' | 'ml_model'
  /** 规则配置 */
  config: Record<string, unknown>
  /** 是否启用 */
  enabled: boolean
}

/**
 * 可视化配置类型
 */
export type VisualizationConfig = {
  /** 默认节点样式 */
  default_node_style?: NodeStyle
  /** 默认边样式 */
  default_edge_style?: EdgeStyle
  /** 颜色方案 */
  color_scheme?: string[]
  /** 布局参数 */
  layout_params?: Record<string, unknown>
  /** 交互配置 */
  interaction_config?: InteractionConfig
}

/**
 * 节点样式类型
 */
export type NodeStyle = {
  /** 节点形状 */
  shape?: 'circle' | 'square' | 'triangle' | 'diamond'
  /** 节点大小 */
  size?: number
  /** 节点颜色 */
  color?: string
  /** 边框颜色 */
  border_color?: string
  /** 边框宽度 */
  border_width?: number
  /** 标签样式 */
  label_style?: LabelStyle
}

/**
 * 边样式类型
 */
export type EdgeStyle = {
  /** 边宽度 */
  width?: number
  /** 边颜色 */
  color?: string
  /** 边样式 */
  style?: 'solid' | 'dashed' | 'dotted'
  /** 箭头样式 */
  arrow_style?: 'none' | 'arrow' | 'circle'
  /** 标签样式 */
  label_style?: LabelStyle
}

/**
 * 标签样式类型
 */
export type LabelStyle = {
  /** 字体大小 */
  font_size?: number
  /** 字体颜色 */
  font_color?: string
  /** 字体粗细 */
  font_weight?: 'normal' | 'bold'
  /** 是否显示 */
  visible?: boolean
}

/**
 * 交互配置类型
 */
export type InteractionConfig = {
  /** 是否启用拖拽 */
  enable_drag?: boolean
  /** 是否启用缩放 */
  enable_zoom?: boolean
  /** 是否启用选择 */
  enable_selection?: boolean
  /** 悬停效果 */
  hover_effects?: boolean
  /** 点击行为 */
  click_behavior?: 'select' | 'expand' | 'custom'
}

/**
 * 图谱统计信息类型
 */
export type GraphStats = {
  /** 各类型节点数量 */
  nodes_by_type: Record<NodeType, number>
  /** 各类型边数量 */
  edges_by_type: Record<EdgeType, number>
  /** 平均度数 */
  average_degree: number
  /** 图密度 */
  density: number
  /** 连通分量数 */
  connected_components: number
  /** 最大连通分量大小 */
  largest_component_size: number
  /** 直径 */
  diameter?: number
  /** 聚类系数 */
  clustering_coefficient?: number
}

/**
 * 图谱查询类型
 */
export type GraphQuery = {
  /** 查询类型 */
  type: GraphQueryType
  /** 查询参数 */
  params: GraphQueryParams
  /** 返回限制 */
  limit?: number
  /** 偏移量 */
  offset?: number
}

/**
 * 图谱查询类型枚举
 */
export enum GraphQueryType {
  FIND_NODES = 'find_nodes',
  FIND_EDGES = 'find_edges',
  FIND_PATH = 'find_path',
  FIND_NEIGHBORS = 'find_neighbors',
  FIND_SUBGRAPH = 'find_subgraph',
  SIMILARITY_SEARCH = 'similarity_search'
}

/**
 * 图谱查询参数类型
 */
export type GraphQueryParams = {
  /** 节点ID列表 */
  node_ids?: string[]
  /** 节点类型过滤 */
  node_types?: NodeType[]
  /** 边类型过滤 */
  edge_types?: EdgeType[]
  /** 属性过滤 */
  property_filters?: PropertyFilter[]
  /** 路径查询参数 */
  path_params?: PathQueryParams
  /** 相似度查询参数 */
  similarity_params?: SimilarityQueryParams
}

/**
 * 属性过滤类型
 */
export type PropertyFilter = {
  /** 属性名称 */
  property: string
  /** 操作符 */
  operator: 'eq' | 'ne' | 'gt' | 'lt' | 'gte' | 'lte' | 'in' | 'contains'
  /** 过滤值 */
  value: unknown
}

/**
 * 路径查询参数类型
 */
export type PathQueryParams = {
  /** 起始节点ID */
  start_node_id: string
  /** 结束节点ID */
  end_node_id: string
  /** 最大路径长度 */
  max_length?: number
  /** 路径类型 */
  path_type?: 'shortest' | 'all' | 'simple'
}

/**
 * 相似度查询参数类型
 */
export type SimilarityQueryParams = {
  /** 参考节点ID */
  reference_node_id: string
  /** 相似度阈值 */
  similarity_threshold?: number
  /** 相似度算法 */
  similarity_algorithm?: 'jaccard' | 'cosine' | 'structural'
}

/**
 * 图谱查询结果类型
 */
export type GraphQueryResult = {
  /** 匹配的节点 */
  nodes: GraphNode[]
  /** 匹配的边 */
  edges: GraphEdge[]
  /** 查询统计 */
  stats: QueryStats
}

/**
 * 查询统计类型
 */
export type QueryStats = {
  /** 查询耗时（毫秒） */
  execution_time: number
  /** 匹配节点数 */
  matched_nodes: number
  /** 匹配边数 */
  matched_edges: number
  /** 是否有更多结果 */
  has_more: boolean
}
