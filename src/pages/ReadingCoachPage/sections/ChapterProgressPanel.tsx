/**
 * 章节进度面板：解析出的章节清单 + 打卡 + 进度条 + 续读入口
 * 这是"长期陪伴"的核心交互——记录读到哪了，下次继续。
 */
import { ListChecks, Play, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { ChapterItem } from '@/lib/bookStore';

interface ChapterProgressPanelProps {
  chapters: ChapterItem[];
  currentChapterIndex: number;
  onToggle: (index: number) => void;
  onContinue: () => void;
  isGenerating: boolean;
}

export default function ChapterProgressPanel({
  chapters,
  currentChapterIndex,
  onToggle,
  onContinue,
  isGenerating,
}: ChapterProgressPanelProps) {
  const doneCount = chapters.filter((c) => c.done).length;
  const total = chapters.length;
  const percent = total > 0 ? Math.round((doneCount / total) * 100) : 0;
  const nextIdx = chapters.findIndex((c) => !c.done);
  const hasNext = nextIdx >= 0;
  const nextTitle = hasNext ? chapters[nextIdx].title : '';

  if (total === 0) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <ListChecks className="size-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">章节进度</h2>
        </div>
        <p className="text-xs text-muted-foreground">
          未从材料中识别到章节（支持「第N章」「## 标题」「1. 标题」格式）
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ListChecks className="size-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">章节进度</h2>
        </div>
        <span className="text-xs text-muted-foreground">
          {doneCount}/{total} · {percent}%
        </span>
      </div>

      {/* 进度条 */}
      <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-primary rounded-full transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>

      {/* 续读入口 */}
      <Button
        type="button"
        size="sm"
        className="w-full h-9 text-xs"
        disabled={isGenerating || !hasNext}
        onClick={onContinue}
      >
        <Play className="size-3.5 mr-1.5" />
        {hasNext ? (
          <>
            继续领读：{nextTitle.length > 14 ? `${nextTitle.slice(0, 14)}…` : nextTitle}
          </>
        ) : (
          '全部章节已读完'
        )}
      </Button>

      {/* 章节清单（可打卡） */}
      <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
        {chapters.map((ch, i) => {
          const isCurrent = i === currentChapterIndex;
          return (
            <button
              key={`${ch.title}_${i}`}
              type="button"
              onClick={() => onToggle(i)}
              className={cn(
                'flex items-center gap-2 w-full rounded-md border px-2.5 py-1.5 text-left text-xs',
                'transition-colors duration-150',
                ch.done
                  ? 'bg-success/10 border-success/30 text-foreground/70 line-through'
                  : isCurrent
                    ? 'bg-primary/10 border-primary/30 text-foreground'
                    : 'bg-card border-border/60 text-foreground/80 hover:border-border',
              )}
            >
              <span
                className={cn(
                  'inline-flex size-4 shrink-0 items-center justify-center rounded-full border',
                  ch.done
                    ? 'bg-success border-success text-white'
                    : 'border-border/70 text-transparent',
                )}
              >
                <Check className="size-3" />
              </span>
              <span className="truncate">{ch.title}</span>
              {isCurrent && !ch.done && (
                <span className="ml-auto shrink-0 text-[10px] text-primary">上次读到</span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
