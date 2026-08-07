// ---- plugin:ai_book_coach_1 ----
// ============================================================
// 插件 ai_book_coach_1 (AI 带读教练) 的类型定义
// 由 get_plugin_ai_json 自动生成
// ============================================================

export interface AiBookCoachOneInput {
  /** 待领读的书籍核心材料（章节内容、核心观点等） */
  book_material: string;
  /** 读者画像（年龄、认知水平、阅读目的、相关知识背景等） */
  reader_profile: string;
  /** 个性化领读要求（可选） */
  additional_requirements?: string;
}

/**
 * capabilityClient.load('ai_book_coach_1').call<AiBookCoachOneOutput>('textGenerate', input)
 * 直接返回此类型，无 .data 包装，直接解构使用：
 * const { content, response } = result;
 */
export interface AiBookCoachOneOutput {
  /** [object Object] */
  content: string;
  /** [object Object] */
  response?: string;
}
// ---- end:ai_book_coach_1 ----