/**
 * bookStore 纯函数单元测试
 * 覆盖：章节解析、书名推断、token 估算、偏好措辞、进度计算、建书默认值。
 * 不依赖 DOM / 浏览器存储（loadStore/saveStore 涉及 scopedStorage，单独 mock 后测迁移）。
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// mock 豆包生态存储（node 环境无 localStorage）
const storageMap = new Map<string, string>();
vi.mock('@lark-apaas/client-toolkit-lite', () => ({
  scopedStorage: {
    getItem: (k: string) => storageMap.get(k) ?? null,
    setItem: (k: string, v: string) => {
      storageMap.set(k, v);
    },
  },
}));

import {
  parseChapters,
  inferTitle,
  estimateTokens,
  paceRequirement,
  codeDensityRequirement,
  bookProgress,
  nextChapterIndex,
  createBook,
  loadStore,
  uid,
  type Book,
} from './bookStore';

beforeEach(() => {
  storageMap.clear();
});

describe('parseChapters 章节解析', () => {
  it('解析「第N章」格式', () => {
    const material = `第1章 大模型发展历史\n第2章 LLM 应用开发基础\n第3章 Prompt Engineering`;
    const chapters = parseChapters(material);
    expect(chapters).toHaveLength(3);
    expect(chapters[0]).toContain('第1章');
    expect(chapters[1]).toContain('第2章');
  });

  it('解析「## 标题」格式', () => {
    const chapters = parseChapters('## 第一章 概述\n## 第二章 进阶');
    expect(chapters).toHaveLength(2);
    expect(chapters[0]).toContain('第一章');
  });

  it('解析「1. 标题」格式', () => {
    const chapters = parseChapters('1. 环境搭建\n2. 快速开始');
    expect(chapters).toHaveLength(2);
    expect(chapters[0]).toContain('1.');
  });

  it('忽略正文行（非章节行）', () => {
    const chapters = parseChapters('这是一段正文\n第2章 核心概念\n后面还有补充说明');
    expect(chapters).toHaveLength(1);
    expect(chapters[0]).toContain('第2章');
  });

  it('空输入返回空数组', () => {
    expect(parseChapters('')).toEqual([]);
    expect(parseChapters('   \n\n')).toEqual([]);
  });
});

describe('inferTitle 书名推断', () => {
  it('取材料首行（去掉章节标记）', () => {
    expect(inferTitle('第1章 大模型发展历史\n更多内容')).toContain('大模型发展历史');
  });

  it('取 ## 后的标题', () => {
    expect(inferTitle('## LLM 实战指南\n正文')).toBe('LLM 实战指南');
  });

  it('空材料回退默认名', () => {
    expect(inferTitle('')).toBe('未命名书籍');
    expect(inferTitle('   ')).toBe('未命名书籍');
  });
});

describe('estimateTokens token 估算', () => {
  it('中文按 0.6 系数', () => {
    // "你好世界" = 4 个中文字符 → 4 × 0.6 = 2.4 → 2
    expect(estimateTokens('你好世界')).toBe(2);
  });

  it('英文/代码按 1/4 系数', () => {
    // "hello world" = 11 个非中文 → 11 / 4 = 2.75 → 3
    expect(estimateTokens('hello world')).toBe(3);
  });

  it('混合文本', () => {
    // 中文 4 个 → 2；英文 11 → 3；合计 5
    expect(estimateTokens('你好世界 hello world')).toBe(5);
  });

  it('空文本为 0', () => {
    expect(estimateTokens('')).toBe(0);
  });
});

describe('paceRequirement 节奏措辞', () => {
  it('三种节奏返回不同内容', () => {
    const fast = paceRequirement('fast');
    const normal = paceRequirement('normal');
    const slow = paceRequirement('slow');
    expect(fast).not.toBe(normal);
    expect(normal).not.toBe(slow);
    expect(fast).toContain('600 字以内');
    expect(slow).toContain('1500 字左右');
  });
});

describe('codeDensityRequirement 代码密度措辞', () => {
  it('三种密度返回不同内容', () => {
    const more = codeDensityRequirement('more');
    const balanced = codeDensityRequirement('balanced');
    const less = codeDensityRequirement('less');
    expect(more).not.toBe(balanced);
    expect(balanced).not.toBe(less);
    expect(more).toContain('代码');
    expect(less).toContain('少');
  });
});

describe('bookProgress 进度计算', () => {
  it('计算完成数与总数', () => {
    const book = createBook({
      chapters: [
        { title: '第1章', done: true },
        { title: '第2章', done: false },
        { title: '第3章', done: true },
      ],
    });
    expect(bookProgress(book)).toEqual({ done: 2, total: 3 });
  });

  it('无章节时 total 为 0', () => {
    const book = { chapters: [] } as Book;
    expect(bookProgress(book)).toEqual({ done: 0, total: 0 });
  });
});

describe('nextChapterIndex 续读定位', () => {
  it('返回第一个未读章节', () => {
    const book = createBook({
      chapters: [
        { title: '第1章', done: true },
        { title: '第2章', done: false },
        { title: '第3章', done: false },
      ],
    });
    expect(nextChapterIndex(book)).toBe(1);
  });

  it('全部读完返回 -1', () => {
    const book = createBook({
      chapters: [
        { title: '第1章', done: true },
        { title: '第2章', done: true },
      ],
    });
    expect(nextChapterIndex(book)).toBe(-1);
  });
});

describe('createBook 建书默认值', () => {
  it('默认画像与节奏', () => {
    const book = createBook();
    expect(book.role).toBe('AI 开发工程师');
    expect(book.pace).toBe('normal');
    expect(book.codeDensity).toBe('balanced');
    expect(book.currentChapterIndex).toBe(-1);
    expect(book.chapters.length).toBeGreaterThan(0);
  });

  it('默认材料能解析出章节', () => {
    const book = createBook();
    expect(book.chapters.length).toBe(8);
    expect(book.chapters.every((c) => !c.done)).toBe(true);
  });

  it('uid 唯一', () => {
    expect(uid()).not.toBe(uid());
  });
});

describe('loadStore 加载与迁移', () => {
  it('无旧数据时创建默认书', () => {
    const store = loadStore();
    expect(store.books).toHaveLength(1);
    expect(store.activeBookId).toBe(store.books[0].id);
  });

  it('旧版 reading_coach_profile 自动迁移为第一本书', () => {
    storageMap.set(
      'reading_coach_profile',
      JSON.stringify({
        role: '后端工程师',
        painPoints: ['time_limited'],
        goal: '学会 RAG',
        bookMaterial: '第1章 简介\n第2章 实战',
        outputContent: '示例输出',
      }),
    );
    const store = loadStore();
    expect(store.books).toHaveLength(1);
    expect(store.books[0].role).toBe('后端工程师');
    expect(store.books[0].painPoints).toEqual(['time_limited']);
    expect(store.books[0].chapters).toHaveLength(2);
  });

  it('v2 store 直接读取', () => {
    const book = createBook({ title: '已有书' });
    storageMap.set(
      'ai_book_coach_store_v2',
      JSON.stringify({ books: [book], activeBookId: book.id }),
    );
    const store = loadStore();
    expect(store.books[0].title).toBe('已有书');
    expect(store.activeBookId).toBe(book.id);
  });
});
