/**
 * 输出面板 v2：
 * - 视图切换：领读文稿 / 概念卡片
 * - 导出 .md（Blob 下载当前内容）
 * - 导出 PDF（打印样式，打印时自动切浅色主题）
 * - 复制 / 重新生成（保留原能力）
 */
import {
  Copy,
  RefreshCw,
  Sparkles,
  Check,
  Download,
  Printer,
  Layers,
  FileText,
  ChevronLeft,
  ChevronRight,
  Code2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { parseConceptCards, type ConceptCard } from '@/lib/cards';

interface OutputPanelProps {
  content: string;
  isGenerating: boolean;
  onRegenerate: () => void;
  fileName?: string;
}

type ViewMode = 'document' | 'cards';

const CARD_PER_PAGE = 4;

export default function OutputPanel({
  content,
  isGenerating,
  onRegenerate,
  fileName = 'ai-reading-coach',
}: OutputPanelProps) {
  const [copied, setCopied] = useState(false);
  const [view, setView] = useState<ViewMode>('document');
  const [cardPage, setCardPage] = useState(0);

  const cards = useMemo(() => parseConceptCards(content), [content]);
  const totalPages = Math.max(1, Math.ceil(cards.length / CARD_PER_PAGE));
  const pageCards = cards.slice(cardPage * CARD_PER_PAGE, (cardPage + 1) * CARD_PER_PAGE);

  const handleCopy = async () => {
    if (!content) return;
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      toast.success('已复制到剪贴板');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('复制失败，请手动选择复制');
    }
  };

  const handleExportMd = () => {
    if (!content) return;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${fileName}.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`已导出 ${fileName}.md`);
  };

  const handleExportPdf = () => {
    if (!content) return;
    // 打印样式已就绪（打印时自动切浅色 + 只保留内容区），用户选"另存为 PDF"
    // 概念卡片视图打印意义不大，先切回文稿视图
    if (view !== 'document') {
      setView('document');
    }
    toast.info('请在弹出的打印窗口中选择"另存为 PDF"');
    setTimeout(() => window.print(), 100);
  };

  const handleCopyCard = async (card: ConceptCard) => {
    try {
      await navigator.clipboard.writeText(`【${card.title}】\n${card.body}`);
      toast.success('卡片已复制');
    } catch {
      toast.error('复制失败');
    }
  };

  const hasContent = content.trim().length > 0;
  const switchView = (v: ViewMode) => {
    setView(v);
    setCardPage(0);
  };

  return (
    <div className="flex flex-col h-full gap-3">
      {/* 顶部操作栏（打印时隐藏） */}
      <div className="flex items-center justify-between flex-wrap gap-2 print:hidden">
        <div className="flex items-center gap-2">
          <Sparkles className="size-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">AI 领读输出</h2>
          {isGenerating && (
            <span className="text-xs text-primary flex items-center gap-1">
              <span className="inline-block size-1.5 rounded-full bg-primary animate-pulse" />
              生成中
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            className="h-8 text-xs"
            onClick={onRegenerate}
            disabled={isGenerating}
          >
            <RefreshCw className={`size-3.5 mr-1 ${isGenerating ? 'animate-spin' : ''}`} />
            重新生成
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="h-8 text-xs"
            onClick={handleExportMd}
            disabled={!hasContent}
          >
            <Download className="size-3.5 mr-1" />
            导出 .md
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="h-8 text-xs"
            onClick={handleExportPdf}
            disabled={!hasContent}
          >
            <Printer className="size-3.5 mr-1" />
            导出 PDF
          </Button>
          <Button
            variant="secondary"
            size="sm"
            className="h-8 text-xs"
            onClick={handleCopy}
            disabled={!hasContent}
          >
            {copied ? (
              <>
                <Check className="size-3.5 mr-1" />
                已复制
              </>
            ) : (
              <>
                <Copy className="size-3.5 mr-1" />
                复制内容
              </>
            )}
          </Button>
        </div>
      </div>

      {/* 视图切换（打印时隐藏） */}
      {hasContent && (
        <div className="flex items-center gap-1 w-fit rounded-lg bg-muted/40 p-0.5 border border-border/50 print:hidden">
          <button
            type="button"
            onClick={() => switchView('document')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1 rounded-md text-xs transition-colors',
              view === 'document'
                ? 'bg-card text-foreground shadow-sm border border-border/60'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <FileText className="size-3.5" />
            领读文稿
          </button>
          <button
            type="button"
            onClick={() => switchView('cards')}
            className={cn(
              'flex items-center gap-1.5 px-3 py-1 rounded-md text-xs transition-colors',
              view === 'cards'
                ? 'bg-card text-foreground shadow-sm border border-border/60'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <Layers className="size-3.5" />
            概念卡片
            {cards.length > 0 && (
              <span className="text-[10px] text-primary">{cards.length}</span>
            )}
          </button>
        </div>
      )}

      {/* 内容区（打印时去掉卡片/边框，占满整页） */}
      <Card className="flex-1 overflow-hidden min-h-0 print:border-0 print:shadow-none print:overflow-visible">
        {view === 'cards' && cards.length > 0 ? (
          <div className="h-full flex flex-col">
            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 md:grid-cols-2 gap-3 content-start">
              {pageCards.map((card, idx) => (
                <div
                  key={`${card.title}_${cardPage * CARD_PER_PAGE + idx}`}
                  className="rounded-lg border border-border/60 bg-card/60 p-3 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      {card.isCode ? (
                        <Code2 className="size-3.5 text-primary shrink-0" />
                      ) : (
                        <Layers className="size-3.5 text-primary shrink-0" />
                      )}
                      <p className="text-xs font-semibold text-foreground truncate">
                        {card.title}
                      </p>
                    </div>
                    <span className="text-[10px] text-muted-foreground shrink-0">
                      {card.source}
                    </span>
                  </div>
                  <p
                    className={cn(
                      'text-xs text-foreground/80 leading-relaxed',
                      card.isCode && 'font-mono text-[11px] bg-muted/40 rounded p-2 whitespace-pre-wrap',
                    )}
                  >
                    {card.body}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 text-[11px] w-fit px-2 mt-auto"
                    onClick={() => handleCopyCard(card)}
                  >
                    <Copy className="size-3 mr-1" />
                    复制卡片
                  </Button>
                </div>
              ))}
            </div>
            {/* 卡片翻页 */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-3 py-2 border-t border-border/40">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0"
                  disabled={cardPage === 0}
                  onClick={() => setCardPage((p) => Math.max(0, p - 1))}
                >
                  <ChevronLeft className="size-4" />
                </Button>
                <span className="text-xs text-muted-foreground">
                  {cardPage + 1} / {totalPages}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 w-7 p-0"
                  disabled={cardPage >= totalPages - 1}
                  onClick={() => setCardPage((p) => Math.min(totalPages - 1, p + 1))}
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="h-full overflow-y-auto p-5 md:p-6 print:overflow-visible print:p-0">
            {hasContent ? (
              <article className="prose prose-sm dark:prose-invert max-w-none prose-headings:font-semibold prose-headings:text-foreground prose-p:text-foreground/90 prose-p:leading-relaxed prose-strong:text-foreground prose-code:text-primary prose-code:bg-primary/10 prose-code:px-1 prose-code:py-0.5 prose-code:rounded prose-code:before:content-none prose-code:after:content-none prose-pre:bg-muted/50 prose-pre:border prose-pre:border-border/60 prose-pre:rounded-lg prose-table:text-sm prose-th:text-left prose-th:bg-muted/30 prose-th:px-3 prose-th:py-2 prose-td:px-3 prose-td:py-2 prose-td:border-b prose-td:border-border/40 prose-blockquote:border-l-primary prose-blockquote:bg-primary/5 prose-blockquote:py-2 prose-blockquote:pr-3 prose-hr:border-border/40">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
              </article>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground">
                <Sparkles className="size-10 mb-3 opacity-30" />
                <p className="text-sm">填写左侧配置，点击生成领读方案</p>
                <p className="text-xs mt-1 opacity-60">AI 将为你定制专属裁剪地图和领读稿</p>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
