/**
 * AI 带读教练 · 书架存储层
 *
 * 从"单本一次性生成"升级为"多本书长期陪伴"：
 * - 多本书历史（Book[] + activeBookId）
 * - 每本书的章节进度打卡（chapters[].done）
 * - 上次领读位置（currentChapterIndex）→ 章节续读
 * - 旧版单书 storage（reading_coach_profile）自动迁移
 */

import { scopedStorage } from '@lark-apaas/client-toolkit-lite';

/** 领读节奏：快 / 标准 / 慢 */
export type Pace = 'fast' | 'normal' | 'slow';

/** 代码密度偏好 */
export type CodeDensity = 'more' | 'balanced' | 'less';

/** 章节进度项 */
export interface ChapterItem {
  /** 章节标题（如 "第2章 LLM 应用开发基础"） */
  title: string;
  /** 是否已读完（打卡） */
  done: boolean;
}

/** 一本书的完整状态 */
export interface Book {
  id: string;
  /** 书名（用户输入或从材料自动提取） */
  title: string;
  /** 书籍材料原文 */
  bookMaterial: string;
  /** 读者画像 */
  role: string;
  painPoints: string[];
  goal: string;
  /** 上次生成的领读内容 */
  outputContent: string;
  /** 领读节奏偏好 */
  pace: Pace;
  /** 代码密度偏好 */
  codeDensity: CodeDensity;
  /** 章节进度（从材料解析 + 用户打卡） */
  chapters: ChapterItem[];
  /** 上次领读到的章节索引（-1 = 尚未开始） */
  currentChapterIndex: number;
  createdAt: number;
  updatedAt: number;
}

/** 书架：多本书 + 当前激活本 */
export interface BookStore {
  books: Book[];
  activeBookId: string | null;
}

/** 开发者面板统计（生成一次后刷新） */
export interface DevStats {
  /** 输出字符数 */
  outputChars: number;
  /** 估算 token 数（中文 ≈ 字符数 × 0.6，英文/代码 ≈ 字符数 / 4） */
  estimatedTokens: number;
  /** 本次生成耗时（毫秒） */
  durationMs: number;
  /** 生成结束时间戳 */
  finishedAt: number;
  /** 生成引擎来源 */
  engine: 'plugin' | 'local-fallback';
}

const STORE_KEY = 'ai_book_coach_store_v2';
/** 旧版单书存储 key（做迁移用） */
const LEGACY_KEY = 'reading_coach_profile';

const DEFAULT_PAIN_POINTS = ['time_limited', 'hate_theory', 'want_practice'];
const DEFAULT_GOAL = '掌握 LLM 应用开发，快速落地到工作项目中';

/** 默认示例书籍材料（与旧版保持一致） */
export const DEFAULT_BOOK_MATERIAL = `第1章 大模型发展历史
第2章 LLM 应用开发基础
第3章 Prompt Engineering 实战
第4章 Transformer 架构详解
第5章 模型微调原理
第6章 RAG 检索增强生成
第7章 Agent 与工具调用
第8章 分布式训练与部署`;

export function uid(): string {
  return `book_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * 从书籍材料文本中解析章节列表。
 * 支持三种常见格式：`第N章 标题` / `## 标题` / `1. 标题` / `1、标题`
 */
export function parseChapters(material: string): string[] {
  const lines = material.split('\n');
  const titles: string[] = [];
  const patterns: RegExp[] = [
    /^\s*第[一二三四五六七八九十百千0-9０-９]+[章节卷篇]\s*[·、.\s]*(.+)?$/,
    /^\s*#{1,3}\s+(.+)$/,
    /^\s*\d{1,2}[.、．]\s*(.+)$/,
  ];
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    for (const pat of patterns) {
      const m = trimmed.match(pat);
      if (m) {
        const rest = m[1]?.trim();
        titles.push(rest ? trimmed : trimmed);
        break;
      }
    }
  }
  return titles;
}

/** 章节标题去重（同名的只留第一个） */
function uniqueTitles(titles: string[]): string[] {
  const seen = new Set<string>();
  return titles.filter((t) => {
    if (seen.has(t)) return false;
    seen.add(t);
    return true;
  });
}

/** 从材料首部提取书名（材料第一行去章节标记，最多 20 字） */
export function inferTitle(material: string): string {
  const line = material.split('\n').map((l) => l.trim()).find(Boolean) ?? '';
  const cleaned = line.replace(/^#{1,3}\s*/, '').replace(/^\d{1,2}[.、．]\s*/, '');
  return (cleaned || '未命名书籍').slice(0, 20);
}

export function createBook(partial: Partial<Book> = {}): Book {
  const now = Date.now();
  const material = partial.bookMaterial ?? DEFAULT_BOOK_MATERIAL;
  return {
    id: partial.id ?? uid(),
    title: partial.title ?? inferTitle(material),
    bookMaterial: material,
    role: partial.role ?? 'AI 开发工程师',
    painPoints: partial.painPoints ?? DEFAULT_PAIN_POINTS,
    goal: partial.goal ?? DEFAULT_GOAL,
    outputContent: partial.outputContent ?? '',
    pace: partial.pace ?? 'normal',
    codeDensity: partial.codeDensity ?? 'balanced',
    // 若调用方显式传了 chapters（含打卡状态）则直接使用，否则从材料解析
    chapters:
      partial.chapters ??
      uniqueTitles(parseChapters(material)).map((title) => ({
        title,
        done: false,
      })),
    currentChapterIndex: partial.currentChapterIndex ?? -1,
    createdAt: partial.createdAt ?? now,
    updatedAt: now,
  };
}

export function emptyStore(): BookStore {
  return { books: [], activeBookId: null };
}

/**
 * 读取书架；旧版单书数据存在时自动迁移为第一本书。
 */
export function loadStore(): BookStore {
  try {
    const raw = scopedStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as BookStore;
      if (Array.isArray(parsed.books) && parsed.books.length > 0) {
        return parsed;
      }
    }
  } catch {
    /* 忽略损坏数据 */
  }
  return migrateLegacy();
}

/** 迁移旧版 reading_coach_profile → 一本书 */
function migrateLegacy(): BookStore {
  try {
    const legacy = scopedStorage.getItem(LEGACY_KEY);
    if (legacy) {
      const p = JSON.parse(legacy);
      const book = createBook({
        bookMaterial: p.bookMaterial,
        role: p.role,
        painPoints: Array.isArray(p.painPoints) ? p.painPoints : DEFAULT_PAIN_POINTS,
        goal: p.goal,
        outputContent: p.outputContent,
      });
      const store: BookStore = { books: [book], activeBookId: book.id };
      saveStore(store);
      return store;
    }
  } catch {
    /* 忽略 */
  }
  const fallback = createBook();
  return { books: [fallback], activeBookId: fallback.id };
}

export function saveStore(store: BookStore): void {
  try {
    scopedStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    /* 存储满/禁用时静默失败，不影响使用 */
  }
}

/** 节奏偏好 → 附加要求措辞 */
export function paceRequirement(pace: Pace): string {
  switch (pace) {
    case 'fast':
      return '领读节奏要快：直奔重点，每章只保留最核心的 1-2 个要点，总篇幅压缩到 600 字以内，不要铺垫。';
    case 'slow':
      return '领读节奏要慢：详细展开，多给背景、类比和例子，每章讲透，总篇幅可到 1500 字左右。';
    default:
      return '领读节奏适中：重点清晰、详略得当。';
  }
}

/** 代码密度偏好 → 附加要求措辞 */
export function codeDensityRequirement(density: CodeDensity): string {
  switch (density) {
    case 'more':
      return '代码示例要多：每个概念尽量配一段可直接运行的代码或伪代码，用代码解释原理。';
    case 'less':
      return '代码示例要少：尽量用自然语言和类比解释，少写代码。';
    default:
      return '代码示例适量：关键概念配代码，其余用文字讲清。';
  }
}

/**
 * 估算输出 token 数：中文 ≈ 字符数 × 0.6，英文/代码 ≈ 字符数 / 4。
 * 仅供参考，非精确计数。
 */
export function estimateTokens(text: string): number {
  const cjk = (text.match(/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/g) ?? []).length;
  const other = text.length - cjk;
  return Math.round(cjk * 0.6 + other / 4);
}

/** 计算某本书的进度：已完成章节数 / 总章节数 */
export function bookProgress(book: Book): { done: number; total: number } {
  const total = book.chapters.length;
  const done = book.chapters.filter((c) => c.done).length;
  return { done, total };
}

/** 找出下一个未读章节索引（续读起点），没有则返回 -1 */
export function nextChapterIndex(book: Book): number {
  const idx = book.chapters.findIndex((c) => !c.done);
  return idx;
}
