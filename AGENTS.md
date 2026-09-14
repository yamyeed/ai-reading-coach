# AI 带读教练 · 项目说明

## 产品目标

面向 AI 开发者和技术工程师的本地优先阅读辅助工具：根据书籍材料和读者画像生成“专属裁剪地图、今日领读稿、出门考题”，并持续管理书架、章节进度和历史输出。

## 生成链路

- `src/lib/agentAdapter.ts`：厂商无关的 HTTP Agent 适配器。
- 配置 `VITE_AI_AGENT_URL` 后，向该地址发送 `{ input, stream: true }`。
- 支持 SSE、NDJSON、JSON `{content}` 和纯文本响应。
- 未配置或外部 Agent 失败时，使用 `src/lib/localCoach.ts` 离线流式引擎。
- `src/pages/ReadingCoachPage/sections/DevPanel.tsx` 展示 external-agent / local-fallback、耗时和输出统计。

## 数据与边界

- 书架数据使用浏览器 `localStorage`，非浏览器环境自动使用内存存储，便于单测。
- 不包含 API key，不依赖任何厂商 SDK 或平台运行时。
- 书籍材料和生成内容默认只保存在当前浏览器。

## 工程验证

```bash
npm run typecheck
npm run test       # 36 tests
npm run build
```

主要纯函数和存储逻辑位于 `src/lib/`；页面状态编排位于 `src/pages/ReadingCoachPage/`。
