/**
 * 概念卡片解析：从领读输出（Markdown 三板块）中抽取"概念级"内容，
 * 每张卡片 = 一个可独立记忆/复制的知识点。
 *
 * 设计原则：纯函数、无 DOM 依赖，便于单元测试。
 * 抽取规则（按优先级）：
 * 1. 代码块 → 一张"动手实践"卡片
 * 2. 列表项（- / * / 1.）→ 若含 **加粗** 或冒号，视为概念定义卡片
 * 3. 表格行 → 跳过（裁剪地图的档位表不适合做卡片）
 * 4. 标题行（###）→ 作为卡片分组锚点，不单独成卡
 */

export interface ConceptCard {
  /** 卡片主标题 */
  title: string;
  /** 卡片内容（去 Markdown 符号后的纯文本） */
  body: string;
  /** 卡片来源板块（裁剪地图/领读稿/考题/代码/其他） */
  source: string;
  /** 是否来自代码块 */
  isCode: boolean;
}

/** 去掉行内 Markdown 符号，保留可读文本 */
export function stripInline(text: string): string {
  return text
    .replace(/[*_`~#]/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .trim();
}

/** 从加粗片段提取标题（**xxx** 或 开头加粗） */
export function extractTitle(line: string): string | null {
  const m = line.match(/\*\*([^*]+)\*\*/);
  if (m) return m[1].trim();
  return null;
}

const SOURCE_HINT: Array<[RegExp, string]> = [
  [/裁剪地图|档位|必啃|泛读|跳过/i, '裁剪地图'],
  [/领读稿|暴击|认知钩子|伪代码/i, '领读稿'],
  [/考题|迁移应用|思考题|答题/i, '出门考题'],
];

/** 根据上下文行判断卡片来源板块 */
export function inferSource(context: string[]): string {
  for (const [re, name] of SOURCE_HINT) {
    if (context.some((l) => re.test(l))) return name;
  }
  return '其他';
}

/**
 * 从领读 Markdown 文本中抽取概念卡片列表。
 */
export function parseConceptCards(markdown: string): ConceptCard[] {
  const cards: ConceptCard[] = [];
  const lines = markdown.split('\n');
  const currentSection: string[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    // 代码块：收集到闭合 ``` 为止，整体一张卡片
    if (line.trim().startsWith('```')) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        code.push(lines[i]);
        i++;
      }
      i++; // 跳过闭合 ```
      const codeText = code.join('\n').trim();
      if (codeText.length > 0) {
        const title = extractTitle(lines[Math.max(0, currentSection.length - 1)] ?? '')
          ?? '动手实践代码';
        cards.push({
          title: `${title}（代码）`,
          body: codeText.slice(0, 300),
          source: inferSource(currentSection),
          isCode: true,
        });
      }
      continue;
    }

    // 标题：作为板块锚点（同时刷新上下文分组）
    if (/^\s*#{1,3}\s+/.test(line)) {
      currentSection.push(line.replace(/^\s*#{1,3}\s+/, ''));
      i++;
      continue;
    }

    // 列表项（有序/无序）
    const listMatch = line.match(/^\s*[-*]\s+(.*)$/) || line.match(/^\s*\d+[.、]\s+(.*)$/);
    if (listMatch) {
      const content = listMatch[1];
      // 跳过太短的碎片
      if (content.trim().length < 4) {
        i++;
        continue;
      }
      const title = extractTitle(content);
      const body = stripInline(content.replace(/^\*\*[^*]+\*\*\s*[:：]?\s*/, ''));
      cards.push({
        title: title ?? (body.slice(0, 12) || '要点'),
        body,
        source: inferSource(currentSection),
        isCode: false,
      });
      i++;
      continue;
    }

    // 普通段落：若含加粗定义（如 "**xxx**：说明"），也抽为卡片
    const paraBold = line.match(/^\*\*([^*]+)\*\*\s*[:：]\s*(.+)$/);
    if (paraBold && line.trim().length < 120) {
      cards.push({
        title: paraBold[1].trim(),
        body: stripInline(paraBold[2]),
        source: inferSource(currentSection),
        isCode: false,
      });
    }

    i++;
  }

  return cards;
}
