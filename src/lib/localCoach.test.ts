/**
 * localCoach 本地生成引擎单元测试
 */
import { describe, it, expect, vi } from 'vitest';

// mock 豆包生态存储（node 环境无 localStorage；bookStore 顶层 import 了它）
vi.mock('@lark-apaas/client-toolkit-lite', () => ({
  scopedStorage: {
    getItem: () => null,
    setItem: () => {},
  },
}));

import {
  generateLocalCoach,
  chunkForStreaming,
  streamLocalCoach,
  targetLength,
} from './localCoach';

const MATERIAL = `第1章 大模型发展历史
第2章 LLM 应用开发基础
第3章 Prompt Engineering 实战
第4章 Transformer 架构详解`;

const BASE_INPUT = {
  bookMaterial: MATERIAL,
  role: 'AI 开发工程师',
  painLabels: '时间少、想快速落地',
  goal: '掌握 LLM 应用开发',
  pace: 'normal' as const,
  codeDensity: 'balanced' as const,
};

describe('targetLength 篇幅目标', () => {
  it('快/标准/慢 三档不同', () => {
    expect(targetLength('fast')).toBe(600);
    expect(targetLength('normal')).toBe(1000);
    expect(targetLength('slow')).toBe(1500);
  });
});

describe('generateLocalCoach 完整三板块', () => {
  const out = generateLocalCoach(BASE_INPUT);

  it('包含三板块标题', () => {
    expect(out).toContain('专属裁剪地图');
    expect(out).toContain('今日15分钟领读稿');
    expect(out).toContain('出门考题');
  });

  it('裁剪地图含全部章节', () => {
    for (const t of ['第1章 大模型发展历史', '第4章 Transformer 架构详解']) {
      expect(out).toContain(t);
    }
  });

  it('含 A/B/C 档位标记', () => {
    expect(out).toContain('A档（必啃）');
    expect(out).toContain('C档（跳过）');
  });

  it('含认知钩子', () => {
    expect(out).toContain('认知钩子');
  });

  it('纯函数：同输入同输出', () => {
    expect(generateLocalCoach(BASE_INPUT)).toBe(out);
  });
});

describe('generateLocalCoach 章节续读', () => {
  const out = generateLocalCoach({ ...BASE_INPUT, chapterTitle: '第3章 Prompt Engineering 实战' });

  it('只出该章领读稿', () => {
    expect(out).toContain('第3章 Prompt Engineering 实战');
    expect(out).not.toContain('专属裁剪地图');
  });
});

describe('generateLocalCoach 代码密度', () => {
  it('less 模式少代码', () => {
    const out = generateLocalCoach({ ...BASE_INPUT, codeDensity: 'less' });
    expect(out).toContain('代码提示');
  });

  it('more 模式含代码块', () => {
    const out = generateLocalCoach({ ...BASE_INPUT, codeDensity: 'more' });
    expect(out).toContain('```python');
  });
});

describe('chunkForStreaming 流式切分', () => {
  it('按行切分且拼接还原', () => {
    const text = 'line1\nline2\nline3\nline4\nline5';
    const chunks = chunkForStreaming(text, 2);
    expect(chunks.length).toBe(3);
    expect(chunks.join('\n')).toBe(text);
  });

  it('空文本返回空数组', () => {
    expect(chunkForStreaming('')).toEqual([]);
  });
});

describe('streamLocalCoach 异步流式', () => {
  it('yield 内容且拼接完整', async () => {
    const gen = streamLocalCoach(BASE_INPUT);
    let full = '';
    for await (const c of gen) {
      full += c.content;
    }
    expect(full).toContain('专属裁剪地图');
    expect(full).toContain('出门考题');
  });
});
