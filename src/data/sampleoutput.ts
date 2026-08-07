// EXPORTS: ISampleOutput, MOCK_SAMPLE_OUTPUT
export interface ISampleOutput {
  id: string
  /** 专属裁剪地图 Markdown 内容 */
  cropMap: string
  /** 今日领读稿 Markdown 内容 */
  readingNote: string
  /** 出门考题 Markdown 内容 */
  quiz: string
}

export const MOCK_SAMPLE_OUTPUT: ISampleOutput = {
  id: '1',
  cropMap: `## 📌 专属裁剪地图

| 档位 | 章节名 | 理由 |
|------|--------|------|
| A档（必啃） | 第2章 LLM 应用开发基础 | 你是 AI 开发者，这章是落地干活的地基，0基础必看 |
| A档（必啃） | 第3章 Prompt Engineering 实战 | 日常工作天天用，跳过等于白买这本书 |
| B档（泛读） | 第1章 大模型发展历史 | 知道来龙去脉就行，不用深究学术细节 |
| B档（泛读） | 第5章 模型微调原理 | 了解核心概念，真要微调再查文档 |
| C档（跳过） | 第4章 Transformer 架构详解 | 你讨厌理论，会调 API 就行，暂时不用看 |
| C档（跳过） | 第7章 分布式训练 | 99% 的业务场景用不上，直接跳过 |`,
  readingNote: `## 📖 今日15分钟领读稿

> 选自 A档 第2章《LLM 应用开发基础》

### 一句话暴击
LLM 应用开发就像搭微服务：你不用自己写数据库，调 API 就行，核心是**编排**不是**造轮子**。

### 3个认知钩子
1. **LLM = 会说话的函数，输入输出都是字符串**
2. **Prompt 就是函数参数，调得好不好全靠参数**
3. **上下文窗口 = 内存，塞多了会溢出也会变慢**

### 放下书就能动手
\`\`\`
// 极简 LLM 调用伪代码
function askAI(prompt: string): string {
  const systemPrompt = "你是一个资深工程师，回答要简洁"
  const result = llm_api.call([
    { role: "system", content: systemPrompt },
    { role: "user", content: prompt }
  ])
  return result
}

// 试试：把你的需求包成 prompt 扔进去
const answer = askAI("帮我设计一个订单系统的表结构")
console.log(answer)
\`\`\``,
  quiz: `## 🧠 出门考题

### 第1题：迁移应用题
你们公司要做一个**智能客服系统**，用户输入问题，系统自动从知识库中找答案并回复。
请你用今天学的「LLM = 会说话的函数 + Prompt 设计」思路，画出这个系统的核心调用流程，并说明每一步的 Prompt 大概要写什么。

<br>
<br>
<br>

---

### 第2题：迁移应用题
你负责的**支付回调接口**经常遇到各种异常情况（重复回调、超时、签名错误等），现在想用 LLM 做一个「异常自动诊断助手」，输入报错日志，输出可能的原因和排查建议。
请问你会怎么设计这个助手的 Prompt 结构？至少列出 3 条 system prompt 的关键规则。

<br>
<br>
<br>`
}