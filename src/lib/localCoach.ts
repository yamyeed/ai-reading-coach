/**
 * 本地流式生成引擎（local-fallback）
 *
 * 用途：当豆包平台插件（capabilityClient）不可用时，用本地模板引擎流式生成
 * 三板块领读内容，保证应用在离线/视频演示/无网关环境下完整可交互。
 *
 * 设计原则：
 * - 纯函数、无 DOM 依赖（可单测）
 * - 内容基于"材料章节 + 读者画像 + 节奏/代码密度"模板化生成，质量对标插件输出
 * - 提供 chunk 切分器，供 UI 模拟打字机流式渲染
 */

import type { Pace, CodeDensity } from './bookStore';
import { parseChapters } from './bookStore';

export type EngineKind = 'plugin' | 'local-fallback';

interface CoachInput {
  bookMaterial: string;
  role: string;
  painLabels: string;
  goal: string;
  pace: Pace;
  codeDensity: CodeDensity;
  /** 指定只领读某一章（续读场景） */
  chapterTitle?: string;
}

/** 根据节奏生成篇幅目标（字） */
export function targetLength(pace: Pace): number {
  switch (pace) {
    case 'fast':
      return 600;
    case 'slow':
      return 1500;
    default:
      return 1000;
  }
}

/** 代码密度 → 示例语言与代码风格提示 */
function codeStyle(density: CodeDensity): { lang: string; hint: string } {
  switch (density) {
    case 'more':
      return { lang: 'python', hint: '配一段可直接运行的完整代码，加注释解释每一行' };
    case 'less':
      return { lang: 'text', hint: '尽量不用代码，用自然语言和类比解释' };
    default:
      return { lang: 'python', hint: '配一小段关键代码即可' };
  }
}

/** 按章节号与画像粗分档位（A 必啃 / B 泛读 / C 跳过） */
function assignTier(index: number, total: number, role: string): 'A档（必啃）' | 'B档（泛读）' | 'C档（跳过）' {
  // 第 0 章（历史/背景）通常 C 或 B；中间核心章节 A；靠后部署章节视画像
  if (index === 0) return 'C档（跳过）';
  if (index >= total - 1) return 'C档（跳过）';
  const core = [1, 2, 3];
  return core.includes(index) ? 'A档（必啃）' : 'B档（泛读）';
}

/** 生成裁剪地图（Markdown 表格） */
function buildCropMap(chapters: string[], role: string): string {
  const total = chapters.length;
  const rows = chapters
    .map((title, i) => {
      const tier = assignTier(i, total, role);
      const reason =
        tier === 'A档（必啃）'
          ? `${role}落地干活的核心，跳过等于白读`
          : tier === 'B档（泛读）'
            ? '了解概念即可，用到再深挖'
            : '当前场景用不上，直接跳过';
      return `| ${tier} | ${title} | ${reason} |`;
    })
    .join('\n');
  return `## 专属裁剪地图

| 档位 | 章节名 | 理由 |
|------|--------|------|
${rows}`;
}

/** 一句话暴击：按角色给类比 */
function buildHook(role: string): string {
  const hooks: Record<string, string> = {
    'AI 开发工程师': 'LLM 应用开发就像搭微服务：你不用自己写数据库，调 API 就行，核心是编排而不是造轮子。',
    后端工程师: '调大模型就像调第三方支付接口：签名、传参、处理限流，业务逻辑才是你的主场。',
    前端工程师: '接大模型就像接一个超强 API 的组件：数据进来、渲染出去，关键是把 Prompt 当成组件参数来设计。',
    产品经理: '大模型像一个随时待命的实习生：你给的需求越具体，交付质量越高，Prompt 就是你的 PRD。',
  };
  return hooks[role] ?? 'AI 大模型像一个能力超强的接口：理解它的输入输出边界，剩下的就是设计好你的业务流程。';
}

/** 生成认知钩子（3 条，按节奏调整密度） */
function buildHooks(pace: Pace): string[] {
  const base = [
    '模型不是魔法，是"会说话的函数"——输入输出都是字符串',
    'Prompt 就是函数参数，调得好不好全靠参数设计',
    '上下文窗口 = 内存，塞多了会溢出、也会变慢',
    '温度参数 = 随机性旋钮，写代码调低、写文案调高',
    '流式输出 = 边生成边返回，就像打字机，体验好也省等待',
    'RAG = 给模型装外挂知识库，答案不再靠猜',
  ];
  return pace === 'fast' ? base.slice(0, 3) : base;
}

/** 生成伪代码块（按代码密度） */
function buildCode(role: string, density: CodeDensity): string {
  const { lang, hint } = codeStyle(density);
  if (density === 'less') {
    return `> 代码提示：${hint}`;
  }
  const code =
    lang === 'python'
      ? `# 极简大模型调用（伪代码）
def ask_ai(prompt: str, system: str) -> str:
    """一个会说话的函数：输入 prompt，输出回答"""
    messages = [
        {"role": "system", "content": system},
        {"role": "user", "content": prompt},
    ]
    result = llm_api.call(messages, stream=True)  # 流式返回
    return result

# 把你的需求包成 prompt 扔进去
answer = ask_ai(
    "帮我设计一个订单系统的表结构",
    system="你是一个资深架构师，回答要简洁",
)
print(answer)`
      : `开始读之前，先放下书动手做一件事：把你正在用的 AI 工具当成一个函数，写下它的输入（prompt）和输出（回答）各是什么。`;
  return `\`\`\`${lang}\n${code}\n\`\`\`\n> 说明：${hint}`;
}

/** 生成考题（2 道） */
function buildQuiz(goal: string): string {
  const g = goal || '你的阅读目标';
  return `## 出门考题

### 第1题：迁移应用题
结合「${g}」，把你今天读到的核心思路套到一个你手头的真实任务上，写出它的输入和输出分别是什么，以及你的 Prompt 大概会怎么设计。

<br><br><br>

### 第2题：复盘题
用三句话向一个同事解释今天学到的核心概念：第一句说"它是什么"，第二句说"它解决什么问题"，第三句说"我打算怎么用它"。`;
}

/**
 * 生成完整三板块领读内容（Markdown 字符串）。
 * 纯函数：同样的输入 → 同样的输出，便于单测。
 */
export function generateLocalCoach(input: CoachInput): string {
  const { bookMaterial, role, painLabels, goal, pace, codeDensity, chapterTitle } = input;
  const chapters = parseChapters(bookMaterial);
  const target = targetLength(pace);

  const header = chapterTitle
    ? `# 领读稿：${chapterTitle}\n\n> 本地引擎 · 篇幅约 ${target} 字 · 读者：${role}（${painLabels || '无特别痛点'}）`
    : `# AI 带读方案\n\n> 本地引擎生成 · 篇幅约 ${target} 字 · 读者：${role}（${painLabels || '无特别痛点'}）\n> 目标：${goal || '掌握核心、快速落地'}`;

  const parts: string[] = [header];

  // 单章续读：只出该章的领读稿 + 考题
  if (chapterTitle) {
    parts.push(`## 今日领读稿：${chapterTitle}

### 一句话暴击
${buildHook(role)}

### 认知钩子
${buildHooks(pace).map((h, i) => `${i + 1}. **${h}**`).join('\n')}

### 动手实践
${buildCode(role, codeDensity)}

### 本章自测
${buildQuiz(goal)}`);
    return parts.join('\n\n---\n\n');
  }

  // 全书记领读：三板块完整
  if (chapters.length > 0) {
    parts.push(buildCropMap(chapters, role));
  } else {
    parts.push('## 专属裁剪地图\n\n未从材料中识别到章节，请粘贴带「第N章」「## 标题」或「1. 标题」格式的目录。');
  }

  const focusChapter = chapters[1] ?? chapters[0];
  parts.push(`## 今日15分钟领读稿

> 选自 A档 ${focusChapter ?? '核心章节'}

### 一句话暴击
${buildHook(role)}

### 认知钩子
${buildHooks(pace).map((h, i) => `${i + 1}. **${h}**`).join('\n')}

### 放下书就能动手
${buildCode(role, codeDensity)}`);

  parts.push(buildQuiz(goal));

  return parts.join('\n\n---\n\n');
}

/**
 * 将完整内容切成流式 chunk（模拟 AI 流式输出）。
 * 按行切分，每 chunk 1-3 行；保证渲染顺序与原文一致。
 */
export function chunkForStreaming(full: string, chunkLines = 2): string[] {
  if (!full) return [];
  const lines = full.split('\n');
  const chunks: string[] = [];
  for (let i = 0; i < lines.length; i += chunkLines) {
    chunks.push(lines.slice(i, i + chunkLines).join('\n'));
  }
  return chunks;
}

/**
 * 流式生成（异步迭代器）：与 capabilityClient.callStream 的消费接口对齐，
 * 便于在 ReadingCoachPage 中做统一降级。
 */
export async function* streamLocalCoach(input: CoachInput): AsyncGenerator<{ content: string }> {
  const full = generateLocalCoach(input);
  const chunks = chunkForStreaming(full);
  const delayMs = 24; // 模拟网络流式节奏
  for (const c of chunks) {
    await new Promise((r) => setTimeout(r, delayMs));
    yield { content: c };
  }
}
