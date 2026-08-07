# AI 带读教练 - 需求拆解文档

## 产品概述

- **产品类型**: AI 工具应用（开发者阅读辅助）
- **场景类型**: <scene_type>prototype-app</scene_type>
- **目标用户**: AI 开发者、技术工程师，每天阅读时间有限（约 30 分钟），讨厌配环境、不需要学术理论、只想快速落地干活
- **核心价值**: 根据读者画像对技术书籍进行个性化裁剪和领读，15 分钟内抓住核心并能动手实践
- **界面语言**: 中文
- **主题偏好**: 深色
- **导航模式**: 无导航（单页工具应用）
- **导航布局**: 无

---

## 页面结构总览

**页面文件**: `ReadingCoachPage.tsx`

| 区域 | 说明 |
|-----|------|
| 顶部标题栏 | 应用名称 + 简短 slogan |
| 左侧输入面板 | 我的书架（多本书切换/新建/删除） + 章节进度（打卡/续读） + 书籍材料输入 + 读者画像配置 + 领读偏好 + 生成按钮 |
| 右侧输出面板 | 开发者面板（工程可观测信息） + AI 领读三板块内容 + 操作按钮（重新生成/复制） |

---

## 页面布局建议

- **布局模式**: **左右分栏（主从布局）** —— 左侧为输入配置区，右侧为领读输出区。桌面端左右并列，用户可同时对照输入与生成结果；移动端自动切换为上下堆叠
- **视觉重心**: **输出区** —— 用户核心目的是获取 AI 领读内容，右侧输出区占比略大（约 55%-60%）
- **结果承载区**: 右侧 Markdown 渲染面板；初始态为**示例占位**（默认示例配置对应的示例领读输出，包含三个板块的完整示例内容）
- **源材料承载区**: 左侧输入区含文本框（书籍目录/章节内容），用户粘贴或上传后可直接在输入框中查看和编辑原文

---

## 插件规划

| 插件实例名称 | 基于官方插件 | 业务用途 | 输出模式 | 所属页面 |
|------------|-----------|---------|---------|---------|
| ai-reading-coach | `ai-text-generate` | 根据书籍材料和读者画像，流式生成专属裁剪地图、今日领读稿、出门考题三板块内容 | stream | ReadingCoachPage |

---

## 数据来源声明

| 数据/操作 | 来源类型 | 实现要求 | mock 兜底 |
|---|---|---|---|
| 书籍材料输入 | real-file | 支持粘贴文本或上传 .txt/.md 文件，使用 File API 读取文件内容填入文本框（含拖拽） | 初始示例文本（一本 AI 技术书的目录片段） |
| 书架存储（v2） | local-persist | localStorage key=`ai_book_coach_store_v2`，存多本书（Book[]）与激活书 id；每本书含材料、画像、节奏偏好、章节进度、上次领读位置、领读输出；旧版 `reading_coach_profile` 自动迁移为第一本书；写入做 600ms 防抖 | 无书时自动建一本默认示例书 |
| 章节解析（v2） | local-process | 从材料正则解析章节：`第N章` / `## 标题` / `1. 标题`，去重后生成章节清单；用户可逐章打卡 | 解析失败显示提示 |
| AI 领读内容生成 | real-plugin | capabilityClient.callStream 调 ai-reading-coach 实例，传入书籍材料文本 + 读者画像配置 + 节奏/代码密度附加要求，流式输出三个板块的 Markdown 内容；流式写入 rAF 节流 | 失败提示 (toast "AI 领读服务暂不可用，请稍后重试") |
| 复制领读内容 | import-export | 使用 navigator.clipboard.writeText 复制右侧 Markdown 文本 | 无 |
| 示例领读输出 | demo-mock | src/data/sampleOutput.ts const，作为页面初始展示的示例内容 | ✅ 本身就是 mock |

> 注：AI 领读生成插件为核心主链路，mock 仅作为初始示例展示（页面首次加载时的默认输出），用户点击"生成领读方案"后必须走 real-plugin 调用。

> 补充（v2.2）：**插件不可用时自动降级到本地流式引擎**（`src/lib/localCoach.ts`，模板化三板块生成 + 打字机流式输出），保证离线/演示环境完整可交互；降级时开发者面板"生成引擎"显示 `local-fallback（离线降级）`。插件流在迭代中失败也会自动降级（而非显示 mock 示例）。

---

## 功能列表

- **页面**: AI 带读教练主页
  - **页面目标**: 用户输入书籍材料和个人画像，一键生成个性化领读方案；支持多本书长期管理与阅读进度追踪
  - **功能点**:
    - **我的书架（v2）**：多本书管理，支持新建/切换/删除；每本书独立保存材料、画像、领读输出与进度（localStorage key=`ai_book_coach_store_v2`）
    - **章节进度打卡（v2）**：从书籍材料自动解析章节（支持「第N章」「## 标题」「1. 标题」格式），可逐章勾选"已读完"，进度条实时展示
    - **章节续读（v2）**：点击"继续领读"自动定位下一个未读章节，仅针对该章节生成领读内容；上次读到哪章会标记
    - **领读偏好（v2）**：领读节奏（快/标准/慢，映射为篇幅 600-1500 字）与代码密度（多/适中/少）两级控制，注入生成要求的 additional_requirements
    - **开发者面板（v2）**：折叠式展示本次生成的模型 ID、能力名、插件版本、输出字符、估算 token 数、耗时（估算 token = 中文×0.6 + 其他/4，仅供调试）
    - **书籍材料输入**：支持粘贴文本（textarea）和上传 .txt/.md 文件（File API 读取 + 拖拽），两种方式统一汇入同一文本框，用户可继续编辑
    - **读者画像配置**：身份/角色下拉选择（AI开发/后端/前端等）、阅读痛点多选标签（时间少/讨厌理论/想快速落地/讨厌配环境等）、阅读目标文本输入
    - **生成领读方案**：点击按钮后调用 AI 插件，流式生成三个板块的 Markdown 内容并实时渲染到右侧输出区；流式写入用 rAF 节流（每帧最多一次 setState），生成过程中按钮显示 loading 状态
    - **Markdown 渲染输出**：右侧输出区支持表格、代码块、加粗、分割线等 Markdown 格式，三个板块（裁剪地图/领读稿/出门考题）之间用分割线视觉分隔
    - **重新生成**：点击后以当前配置重新调用 AI 生成，覆盖原有输出内容
    - **导出 .md（v2）**：一键将当前领读内容导出为 Markdown 文件（Blob 下载，文件名=书名）
    - **概念卡片（v2）**：从领读输出自动解析概念级内容（代码块/加粗定义/列表要点）为卡片列表，网格展示、按页翻页、单卡复制；解析规则见 `src/lib/cards.ts`（纯函数，可单测）
    - **主题切换（v2）**：顶部栏太阳/月亮按钮切换深色/浅色主题，`<html data-theme>` 驱动，localStorage `ai_book_coach_theme` 持久化；index.html 内联脚本首帧防闪；Tailwind `dark:` 变体通过 `@custom-variant` 跟随 data-theme（见 `index.css` + `light-theme.css`）
    - **复制内容**：一键复制全部领读内容到剪贴板，复制成功后 toast 提示
    - **导出 PDF（v2.2）**：打印样式导出——`beforeprint` 自动切浅色主题（避免深色黑底）、只保留内容区（左栏/顶栏/DevPanel/按钮隐藏）、自动切回文稿视图

---

## 数据共享配置

本应用为单页工具，跨页面数据通过书架 store（localStorage `ai_book_coach_store_v2`）持久化。结构如下（v2，2026-08-07 升级，旧版 `reading_coach_profile` 自动迁移）：

```ts
interface BookStore {
  books: Book[];
  activeBookId: string | null;
}

interface Book {
  id: string;
  title: string;          // 书名（用户输入或从材料自动提取）
  bookMaterial: string;   // 书籍材料
  role: string;           // 读者画像：身份
  painPoints: string[];   // 阅读痛点
  goal: string;           // 阅读目标
  outputContent: string;  // 上次生成的领读内容
  pace: 'fast' | 'normal' | 'slow';          // 领读节奏
  codeDensity: 'more' | 'balanced' | 'less'; // 代码密度
  chapters: { title: string; done: boolean }[];  // 章节进度打卡
  currentChapterIndex: number;  // 上次领读位置（-1=未开始）
  createdAt: number;
  updatedAt: number;
}

-------

<scene_type>prototype-app</scene_type>

# UI 设计指南

## 1. 设计推导依据

- **参考意图**: Free Direction —— 无参考材料，从产品语义与用户场景出发自主设计
- **核心情绪 / 应用类型**: 开发者工具 / AI 领读工作台 —— 高效、克制、像终端一样输出有价值的信息
- **独特记忆点**: 三档裁剪地图用 A/B/C 档位色条 + 等宽理由列，像代码 review 一样给每章判优先级

## 2. Art Direction

- **方向名**: Terminal Developer Dark
- **Design Style**: Minimal Dark + Terminal 终端感 —— 深色底、等宽代码字体、低饱和强调色，契合 AI 开发者"打开 IDE 就干活"的肌肉记忆
- **DNA 参数**: 圆角 subtle (rounded-md) / 阴影 none / 间距 compact (gap-3 / p-5) / 字体方向：正文无衬线 + 代码/输出等宽 / 装饰手法：细线分隔、档位色条、Markdown 原生排版
- **应用类型**: Tool —— 左右分栏工作台，输入在左、输出在右

## 3. Color System

**色彩关系**: 深空灰底 + 青蓝主交互 + 琥珀/翠绿/玫红三档语义色条 + 极低饱和边框
**配色设计理由**: 深色主题减少长时间阅读疲劳；青蓝主色承担 CTA 与生成状态；A/B/C 三档用翠/琥珀/玫红色条做轻量视觉区分，不抢正文阅读注意力
**主色推导**: 从开发者终端常见的 cyan/teal 色系提取，偏移到更克制的青蓝色，既有 AI 科技感又不刺眼
**使用比例**: 70% 深中性 / 25% 辅助灰与语义色条 / 5% primary；primary 只用于主按钮、生成进度、关键高亮

| 角色 | CSS 变量 | Tailwind Class | HSL 值 | 设计说明 |
|---|---|---|---|---|
| bg | `--background` | `bg-background` | hsl(220 13% 8%) | 页面深空灰底 |
| card | `--card` | `bg-card` | hsl(220 11% 11%) | 输入卡片、输出面板 |
| text | `--foreground` | `text-foreground` | hsl(210 15% 88%) | 标题和正文 |
| textMuted | `--muted-foreground` | `text-muted-foreground` | hsl(215 10% 55%) | 占位符、说明、辅助元信息 |
| primary | `--primary` | `bg-primary` / `text-primary` | hsl(192 85% 55%) | 生成按钮、激活态、品牌锚点 |
| primaryForeground | `--primary-foreground` | `text-primary-foreground` | hsl(220 13% 8%) | primary 上的文字 |
| accent | `--accent` | `bg-accent` | hsl(220 9% 16%) | hover/focus 浅底、选中态、Skeleton |
| accentForeground | `--accent-foreground` | `text-accent-foreground` | hsl(210 15% 80%) | accent 上的文字和图标 |
| border | `--border` | `border-border` | hsl(220 7% 18%) | 输入框、卡片、表格边界 |

**语义色提示**: A档（必啃）翠绿 hsl(142 70% 50%) — bg: hsl(142 40% 12%) / border: hsl(142 50% 30%) / text: hsl(142 70% 65%)；B档（泛读）琥珀 hsl(38 90% 60%) — bg: hsl(38 40% 12%) / border: hsl(38 50% 28%) / text: hsl(38 90% 70%)；C档（跳过）玫红 hsl(345 80% 62%) — bg: hsl(345 30% 12%) / border: hsl(345 40% 25%) / text: hsl(345 80% 72%)；三档饱和度与 primary 对齐 ±15%，保持同一色温层级

## 4. 字体与节奏

- **font-display**: Space Grotesk —— 几何感强，适合 AI 开发者工具的标题与按钮，有机械精密感
- **font-body**: Noto Sans SC + IBM Plex Mono（输出区代码/表格） —— 正文清晰可读，输出区用等宽字体强化终端感和代码对齐
- **字号**: H1 text-2xl；H2 text-lg；body text-sm ~ text-base；muted text-xs；代码块 text-sm 等宽
- **圆角**: 小 —— rounded-md，开发者工具克制感，不做软萌大圆角

## 5. 全局布局契约

- **Reference Layout Use**: 按需求结构推导
- **Page / Section Order**: 顶部品牌条 + 主工作区（左输入 / 右输出）+ 底部极简状态条
- **Standard Content Zone**: Tool max-w-[1400px] + `mx-auto`，工作台宽屏优先
- **Shell / Frame Alignment**: 内容区与框架同宽，左右分栏各自独立滚动
- **Padding & Rhythm**: `px-4 md:px-6 py-4 md:py-6`，紧凑工作台节奏
- **Full-bleed Zones**: 无全宽 Hero；顶栏与底栏全宽，内容受 max-w 约束
- **Local Narrowing**: 移动端自动切换为上下布局，输入区在上、输出区在下
- **Overflow Strategy**: 输出区 Markdown 表格、代码块使用 `overflow-x-auto`；长文本区独立滚动
- **Flexibility Boundary**: 允许移动端切换布局方向、调整卡片内边距；不允许切换主色、圆角或字体系统

## 6. 视觉与动效

- **装饰**: 细线分隔 + 左侧档位色条 + Markdown 原生排版层次
- **阴影/边界**: 无阴影，全靠 border 与 bg 色差分层；卡片 1px 边框
- **动效**: 克制 —— hover 用 accent 底色过渡 150ms；生成中用光标闪烁/逐行打字效果暗示 AI 输出；按钮 active 轻微下压

## 7. 组件原则

- 按钮、输入框、标签、菜单项必须有 Default / Hover / Active / Focus-visible / Disabled 状态
- Primary 只用于"生成领读方案"主按钮；"重新生成""复制内容"用 outline / ghost 变体
- 标签多选（痛点标签）用 border + accent hover/selected 底，选中时左侧加 2px primary 色条
- 输出板块标题用 emoji + 粗体 + 下边框，板块间用 `border-b border-border` 分隔
- 代码块用 card 更深一级的 bg + 等宽字体 + 圆角，右上角放复制图标按钮
- 加载态输出区显示骨架行 + 闪烁光标，不使用旋转 loading 图标

## 8. Image Direction

- **Image Role**: 无强制图片需求，优先通过排版、档位色条和等宽输出建立视觉记忆点
- **Image Art Direction**: 无强制图片需求
- **Image Prompt Keywords**: 无
- **Image Avoidance**: 避免通用科技感插图、商务人物素材、无主题渐变背景图

## 9. Anti-patterns

- **Split personality**: 输入区用浅色、输出区用深色；全站统一深色主题
- **Phantom tokens**: 编造 shadcn/ui 不存在的 CSS 变量；只使用已定义 token 或在主题里补齐
- **Default SaaS drift**: 回到默认蓝紫渐变按钮和卡片堆叠；用青蓝主色 + 终端感等宽输出塑造开发者工具气质
- **Invisible interaction**: hover 做了 focus-visible 丢了；每个可交互元素都要有键盘可见的 outline 状态
- **Mono-hue tyranny**: 主色铺满按钮、tab、icon、边框、链接；按 70-25-5 把 primary 收回到 CTA 与生成状态，其余交由 accent / 三档语义色
- **Status color drift**: 三档色饱和度过高刺眼；A/B/C 三色饱和度与 primary 对齐 ±15%，只做左侧细色条，不铺满整行
- **Markdown neglect**: 输出区用自定义样式破坏 Markdown 原生可读性；表格、代码块、加粗、列表保持标准渲染，只微调颜色与间距