import { useState, useEffect, useCallback, useRef } from 'react';
import { capabilityClient, scopedStorage } from '@lark-apaas/client-toolkit-lite';
import type { AiBookCoachOneOutput } from '@shared/plugin-types';
import { toast } from 'sonner';
import HeaderSection from '@/components/HeaderSection';
import InputPanel from './sections/InputPanel';
import OutputPanel from './sections/OutputPanel';
import BookshelfPanel from './sections/BookshelfPanel';
import ChapterProgressPanel from './sections/ChapterProgressPanel';
import DevPanel from './sections/DevPanel';
import { MOCK_SAMPLE_OUTPUT } from '@/data/sampleoutput';
import { streamLocalCoach } from '@/lib/localCoach';
import {
  type Book,
  type BookStore,
  type DevStats,
  createBook,
  loadStore,
  saveStore,
  paceRequirement,
  codeDensityRequirement,
  estimateTokens,
  bookProgress,
} from '@/lib/bookStore';

/** 持久化防抖间隔：流式输出中频繁 setState，debounce 后只写一次 */
const SAVE_DEBOUNCE_MS = 600;

export default function ReadingCoachPage() {
  const [store, setStore] = useState<BookStore>(() => loadStore());
  const [outputContent, setOutputContent] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [devStats, setDevStats] = useState<DevStats | null>(null);

  const activeBook = store.books.find((b) => b.id === store.activeBookId) ?? null;
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ---------- 持久化（防抖） ----------
  const persist = useCallback((next: BookStore) => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveStore(next), SAVE_DEBOUNCE_MS);
  }, []);

  useEffect(() => {
    persist(store);
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [store, persist]);

  // ---------- 激活书切换 ----------
  const handleSelectBook = useCallback((id: string) => {
    setStore((prev) => ({ ...prev, activeBookId: id }));
  }, []);

  const handleCreateBook = useCallback((title: string) => {
    const book = createBook({ title });
    setStore((prev) => ({
      books: [...prev.books, book],
      activeBookId: book.id,
    }));
    setOutputContent('');
    setDevStats(null);
  }, []);

  const handleDeleteBook = useCallback((id: string) => {
    setStore((prev) => {
      const books = prev.books.filter((b) => b.id !== id);
      const activeBookId =
        prev.activeBookId === id
          ? (books[0]?.id ?? null)
          : prev.activeBookId;
      return { books, activeBookId };
    });
  }, []);

  // ---------- 当前书字段更新 ----------
  const updateActive = useCallback((patch: Partial<Book>) => {
    setStore((prev) => {
      if (!prev.activeBookId) return prev;
      return {
        ...prev,
        books: prev.books.map((b) =>
          b.id === prev.activeBookId ? { ...b, ...patch, updatedAt: Date.now() } : b,
        ),
      };
    });
  }, []);

  // 切换书时回填输出区
  useEffect(() => {
    setOutputContent(activeBook?.outputContent ?? '');
    setDevStats(null);
  }, [store.activeBookId]);

  // ---------- 章节打卡 / 续读 ----------
  const handleToggleChapter = useCallback(
    (index: number) => {
      setStore((prev) => {
        if (!prev.activeBookId) return prev;
        return {
          ...prev,
          books: prev.books.map((b) => {
            if (b.id !== prev.activeBookId) return b;
            const chapters = b.chapters.map((c, i) =>
              i === index ? { ...c, done: !c.done } : c,
            );
            return { ...b, chapters, updatedAt: Date.now() };
          }),
        };
      });
    },
    [],
  );

  // ---------- 读者画像构建 ----------
  const buildReaderProfile = (book: Book) => {
    const painLabels = book.painPoints.join('、');
    return `身份：${book.role}
阅读痛点：${painLabels || '无'}
阅读目标：${book.goal || '未填写'}
学习风格：追求实战落地，讨厌纯理论推导，喜欢用代码和类比理解概念`;
  };

  const buildRequirements = (book: Book, chapterTitle?: string) => {
    const parts: string[] = [];
    if (chapterTitle) {
      parts.push(
        `本次只领读「${chapterTitle}」这一章，其他章节不要展开。`,
      );
    } else {
      parts.push(
        '请严格按照以下三个板块输出，板块之间用 --- 分隔：\n\n## 📌 专属裁剪地图\n用表格展示三档：A档（必啃）、B档（泛读）、C档（跳过），每章给出理由，理由要结合读者画像。\n\n## 📖 今日15分钟领读稿\n从 A 档选第一章，包含：一句话暴击（用读者熟悉的技术类比）、3个认知钩子（每句不超20字）、一个放下书就能动手的极简伪代码。\n\n## 🧠 出门考题\n2道迁移应用题，换成读者的日常工作场景（如订单系统、API设计等），每题后留3行空白，不给答案。',
      );
    }
    parts.push(paceRequirement(book.pace));
    parts.push(codeDensityRequirement(book.codeDensity));
    return parts.join('\n');
  };

  // ---------- 生成（流式 + rAF 节流） ----------
  const generateRef = useRef<{ raf: number; text: string; streaming: boolean }>({
    raf: 0,
    text: '',
    streaming: false,
  });

  const flushOutput = useCallback(() => {
    const ref = generateRef.current;
    if (!ref.streaming) return;
    setOutputContent(ref.text);
    ref.raf = 0;
  }, []);

  const handleGenerateForChapter = useCallback(
    async (chapterTitle?: string) => {
      const book = store.books.find((b) => b.id === store.activeBookId);
      if (!book) return;
      if (!book.bookMaterial.trim()) {
        toast.warning('请先输入书籍材料');
        return;
      }
      if (isGenerating) return;

      setIsGenerating(true);
      setOutputContent('');
      setDevStats(null);
      const startedAt = performance.now();
      const streamRef = generateRef.current;
      streamRef.text = '';
      streamRef.streaming = true;

      // 本地降级引擎工厂（离线/演示可用）
      const localStream = () =>
        streamLocalCoach({
          bookMaterial: book.bookMaterial,
          role: book.role,
          painLabels: book.painPoints.join('、'),
          goal: book.goal,
          pace: book.pace,
          codeDensity: book.codeDensity,
          chapterTitle,
        });

      // 消费一个流，返回完整文本；迭代出错会抛给上层
      const consumeStream = async (
        stream: AsyncIterable<{ content?: string }>,
      ): Promise<string> => {
        let full = '';
        for await (const chunk of stream) {
          const content = (chunk as { content?: string }).content;
          if (content) {
            full += content;
            streamRef.text = full;
            // rAF 节流：每帧最多一次 setState，避免高频刷新
            if (!streamRef.raf) {
              streamRef.raf = requestAnimationFrame(flushOutput);
            }
          }
        }
        return full;
      };

      // 收尾：停止流式写入并回写结果
      const finish = (full: string, engine: 'plugin' | 'local-fallback') => {
        streamRef.streaming = false;
        if (streamRef.raf) {
          cancelAnimationFrame(streamRef.raf);
          streamRef.raf = 0;
        }
        setOutputContent(full);
        setDevStats({
          outputChars: full.length,
          estimatedTokens: estimateTokens(full),
          durationMs: Math.round(performance.now() - startedAt),
          finishedAt: Date.now(),
          engine,
        });
        updateActive({ outputContent: full });
      };

      try {
        let full: string;
        let engine: 'plugin' | 'local-fallback' = 'plugin';

        try {
          // 优先走豆包平台插件；同步构造失败（网关不可用）→ 直接本地降级
          const pluginStream = capabilityClient
            .load('ai_book_coach_1')
            .callStream('textGenerate', {
              book_material: book.bookMaterial,
              reader_profile: buildReaderProfile(book),
              additional_requirements: buildRequirements(book, chapterTitle),
            }) as AsyncIterable<{ content?: string }>;
          full = await consumeStream(pluginStream);
        } catch (pluginError) {
          // 插件流迭代失败 → 本地降级（内容已丢弃，从本地引擎重新流式生成）
          engine = 'local-fallback';
          streamRef.text = '';
          full = await consumeStream(localStream());
        }

        finish(full, engine);
      } catch (error) {
        streamRef.streaming = false;
        toast.error('AI 领读服务暂不可用，请稍后重试');
        const sample = `${MOCK_SAMPLE_OUTPUT.cropMap}\n\n---\n\n${MOCK_SAMPLE_OUTPUT.readingNote}\n\n---\n\n${MOCK_SAMPLE_OUTPUT.quiz}`;
        setOutputContent(sample);
      } finally {
        setIsGenerating(false);
      }
    },
    [store.books, store.activeBookId, isGenerating, flushOutput, updateActive],
  );

  const handleGenerate = useCallback(() => {
    void handleGenerateForChapter();
  }, [handleGenerateForChapter]);

  const handleContinue = useCallback(() => {
    if (!activeBook) return;
    const idx = activeBook.chapters.findIndex((c) => !c.done);
    if (idx < 0) {
      toast.success('这本书已经全部读完啦 🎉');
      return;
    }
    updateActive({ currentChapterIndex: idx });
    const target = activeBook.chapters[idx];
    // 触发一次针对该章节的领读
    void handleGenerateForChapter(target.title);
  }, [activeBook, updateActive, handleGenerateForChapter]);

  // ---------- 渲染 ----------
  return (
    <div className="min-h-screen bg-background flex flex-col">
      <HeaderSection />
      <main className="flex-1 w-full">
        <div className="max-w-[1600px] mx-auto px-4 md:px-6 py-5 md:py-6">
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 h-[calc(100vh-7rem)] lg:h-[calc(100vh-6rem)]">
            {/* 左侧输入区（打印时隐藏） */}
            <div className="lg:col-span-2 bg-card/40 border border-border/50 rounded-xl p-5 overflow-y-auto print:hidden">
              <BookshelfPanel
                books={store.books}
                activeBookId={store.activeBookId}
                onSelect={handleSelectBook}
                onCreate={handleCreateBook}
                onDelete={handleDeleteBook}
              />

              <div className="h-px bg-border/40 my-5" />

              <ChapterProgressPanel
                chapters={activeBook?.chapters ?? []}
                currentChapterIndex={activeBook?.currentChapterIndex ?? -1}
                onToggle={handleToggleChapter}
                onContinue={handleContinue}
                isGenerating={isGenerating}
              />

              <div className="h-px bg-border/40 my-5" />

              <InputPanel
                bookMaterial={activeBook?.bookMaterial ?? ''}
                onBookMaterialChange={(v) => updateActive({ bookMaterial: v })}
                role={activeBook?.role ?? 'AI 开发工程师'}
                onRoleChange={(v) => updateActive({ role: v })}
                painPoints={activeBook?.painPoints ?? []}
                onPainPointsChange={(v) => updateActive({ painPoints: v })}
                goal={activeBook?.goal ?? ''}
                onGoalChange={(v) => updateActive({ goal: v })}
                pace={activeBook?.pace ?? 'normal'}
                onPaceChange={(v) => updateActive({ pace: v })}
                codeDensity={activeBook?.codeDensity ?? 'balanced'}
                onCodeDensityChange={(v) => updateActive({ codeDensity: v })}
                onGenerate={handleGenerate}
                isGenerating={isGenerating}
              />
            </div>

            {/* 右侧输出区 */}
            <div className="lg:col-span-3 min-h-0 flex flex-col gap-3 print:col-span-5">
              <div className="print:hidden">
                <DevPanel stats={devStats} isGenerating={isGenerating} />
              </div>
              <div className="flex-1 min-h-0">
                <OutputPanel
                  content={outputContent}
                  isGenerating={isGenerating}
                  onRegenerate={handleGenerate}
                  fileName={activeBook?.title ?? 'ai-reading-coach'}
                />
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
