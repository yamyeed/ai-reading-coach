# AI 带读教练（AI Reading Coach）

[![CI](https://github.com/yamyeed/ai-reading-coach/actions/workflows/ci.yml/badge.svg)](https://github.com/yamyeed/ai-reading-coach/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> 根据读者画像对技术书籍做个性化裁剪与领读：15 分钟抓住核心，直接落地干活。
> 这是一个把"AI 对话能力"产品化为"可持久化、可追踪进度、可复用"的 Web 应用的真实案例。

## 界面预览 / Preview

| 工作台主界面 | 概念卡片视图 |
|---|---|
| ![工作台主界面](docs/preview_default.png) | ![概念卡片视图](docs/preview_cards.png) |

| 交互领读流程 | 深色 / 浅色主题 |
|---|---|
| ![交互领读流程](docs/preview_interactive.png) | ![深色主题](docs/preview_theme_dark.png) ![浅色主题](docs/preview_theme_light.png) |

## 为什么做这个产品

技术人读书最大的痛点不是"看不懂"，而是**没时间 + 读不完**：8 章技术书，真正要精读的可能只有 3 章。带读教练解决的是这个高频场景的稳定工作流——

- **裁剪地图**：按读者画像（身份/痛点/目标）把全书章节分 A/B/C 三档，只读必啃的
- **今日领读稿**：15 分钟读完一章，一句话暴击 + 认知钩子 + 动手代码
- **出门考题**：迁移应用题，读没读懂一测便知

## 功能亮点（v2.x）

| 能力 | 说明 |
|---|---|
| 多本书书架 | 多本书独立管理，localStorage 持久化，旧版数据自动迁移 |
| 章节进度打卡 | 自动解析章节（第N章 / ## / 1. 三种格式），逐章打卡 + 进度条 |
| 章节续读 | 一键定位下一个未读章节，只对该章生成领读稿 |
| 领读偏好 | 节奏（快/标准/慢）+ 代码密度（多/适中/少），注入生成要求 |
| 导出 | 领读内容导出 .md / PDF（打印样式自动适配深浅色） |
| 概念卡片 | 从领读稿自动抽取概念级卡片，网格展示 + 翻页 + 单卡复制 |
| 主题切换 | 深色/浅色一键切换，data-theme 驱动 + 首帧防闪 |
| 开发者面板 | 生成引擎/模型/插件/估算 token/耗时，全链路可观测 |
| Agent 接入 | 可选连接任意支持 HTTP/SSE、NDJSON、JSON 或纯文本响应的 Agent；未配置时离线运行 |

## 技术栈

React 19 · TypeScript 5.9 · Vite 8 · Tailwind CSS v4 · shadcn/ui（Radix UI）· GSAP · react-markdown · vitest

## 快速开始

```bash
npm install
npm run dev        # 开发服务器（默认 8001/8123 端口）
npm run test       # 单元测试（vitest，36 用例）
npm run typecheck  # 类型检查
npm run build      # 生产构建
```

## 工程结构

```
src/
├── pages/ReadingCoachPage/        # 带读教练主页面
│   ├── ReadingCoachPage.tsx       # 状态编排 + 流式生成 + 持久化防抖
│   └── sections/                  # 书架/进度/输入/输出/开发者面板
├── lib/
│   ├── bookStore.ts               # 存储 schema + 章节解析 + 迁移（有单测）
│   ├── localCoach.ts              # 本地流式生成引擎（有单测）
│   └── cards.ts                   # 概念卡片解析器（纯函数）
├── components/                    # 通用组件
└── index.css                      # Tailwind v4 主题变量 + 深浅色
```

## 测试

`npm run test` — vitest 覆盖存储迁移、章节解析、token 估算、节奏映射、进度计算、本地生成引擎、流式切分等 36 个用例。单元测试曾抓出真实 bug（`createBook` 忽略传入章节状态），已修复。

## 工程边界

### 目录结构

```
src/
├── index.tsx            # 入口（勿修改）
├── app.tsx              # 路由配置（仅在 <Routes> 内增删 <Route>）
├── index.css            # 全局样式 + 主题变量
├── components/          # 基础 UI 组件（禁止存放业务组件）
│   ├── HeaderSection.tsx  # 顶部栏（品牌 + 主题切换）
│   └── ui/              # shadcn/ui 内置组件（勿修改）
├── pages/               # 页面模块
└── lib/                 # 工具函数与业务纯函数
```

### 导入路径

```typescript
// @/ 别名 → src/
import { cn } from "@/lib/utils";
// @shared/ 别名 → shared/
```

### 主题变量

- 深色（默认）：`src/tailwind-theme.css` `:root`
- 浅色：`src/light-theme.css` `[data-theme='light']`
- `dark:` 变体：`index.css` 中 `@custom-variant dark` 跟随 `<html data-theme>`
- 打印：`beforeprint` 事件临时切浅色，避免深色黑底打印

### AI 生成链路

1. 如果配置 `VITE_AI_AGENT_URL`，应用会向该地址发送标准 JSON 请求，并接受 SSE、NDJSON、JSON 或纯文本响应。
2. 外部 Agent 不可用或未配置时，自动使用 `streamLocalCoach(...)` 本地流式引擎。
3. 引擎来源展示在“开发者面板”，全链路可观测。

外部 Agent 请求格式：

```json
{
  "input": {
    "book_material": "章节材料",
    "reader_profile": "身份与目标",
    "additional_requirements": "输出要求"
  },
  "stream": true
}
```

最小响应可以是普通文本；流式 Agent 推荐返回 `text/event-stream`（每行 `data: {"content":"..."}`）或 `application/x-ndjson`。这使项目可以连接自建 Agent、OpenAI-compatible 网关、LangGraph、Dify、Coze 或其他能实现该协议的运行时，而不绑定任何厂商 SDK。

## Public release

This repository contains the complete local-first Web application. No vendor SDK or platform runtime is required. The bundled local engine keeps the core interaction testable offline; an external Agent is an optional HTTP adapter.

### Scope and privacy

- Book materials, reader profiles, progress, and generated output are stored in the browser's local storage for this prototype.
- No API key or private user data is included in the repository.
- The external path is protocol-based; the local fallback is the reproducible path for a fresh clone.

### What to inspect first

1. `src/lib/bookStore.ts` — storage schema, chapter parsing, migration, and progress logic.
2. `src/lib/localCoach.ts` — deterministic offline generation path and streaming contract.
3. `src/pages/ReadingCoachPage/` — product workflow and observable generation states.
4. `src/lib/*.test.ts` — focused tests for migration, parsing, preferences, progress, and streaming.

The reusable Agent Skill extracted from this product lives at `skills/ai-reading-coach/SKILL.md`.
