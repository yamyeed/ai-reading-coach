---
name: ai-reading-coach
description: Turn technical-book material and a reader profile into a prioritized reading map, a focused chapter guide, and an application question.
---

# AI Reading Coach

Use this skill when a reader has limited time and needs to decide what to read, understand one chapter, and apply the idea in practice.

## Inputs

Collect these fields before generating:

- `book_title`: the book title, if known
- `book_material`: table of contents, chapter notes, or pasted source material
- `reader_role`: the reader's role or current level
- `pain_points`: constraints such as limited time, too much theory, or difficulty setting up examples
- `goal`: what the reader wants to be able to do after reading
- `pace`: `fast`, `normal`, or `slow`
- `code_density`: `more`, `balanced`, or `less`
- `current_chapter`: the next chapter to read, when continuing an existing plan

If the material is insufficient, ask for the missing material instead of inventing chapter content.

## Output contract

Return exactly three Markdown sections:

### 1. 裁剪地图

For each chapter, assign one priority:

- `A 必啃`: directly required for the reader's goal
- `B 泛读`: useful context or supporting knowledge
- `C 跳过`: low value for the current goal; explain when to revisit it

Give one evidence-based reason for every assignment.

### 2. 今日领读稿

Focus on one chapter or the smallest useful unit. Include:

- 一句话暴击
- 认知钩子
- 关键概念
- 可运行或可执行的最小例子
- 与读者目标的连接

Respect the requested pace and code density. Do not expand into a generic textbook summary.

### 3. 出门考题

Write one migration/application question that requires the reader to use the chapter idea in their own work. Include a short answer rubric, not a model answer that lets the reader skip thinking.

## Product rules

1. Prefer a small, actionable reading path over complete coverage.
2. Separate source facts from interpretation and clearly mark uncertainty.
3. Never claim that the reader has understood a concept based only on generated text.
4. Keep examples self-contained and avoid fabricated APIs, benchmarks, or citations.
5. If a chapter cannot be assessed from the supplied material, label the gap and ask for more source text.
