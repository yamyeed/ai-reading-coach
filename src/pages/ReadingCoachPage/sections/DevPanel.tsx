/**
 * 开发者面板：折叠区展示本次生成的工程可观测信息
 * （估算 token / 输出字符 / 耗时 / Agent 引擎）
 * 定位：面向"懂技术的人"，证明这不是套壳对话，而是完整工程链路。
 */
import { useState } from 'react';
import { ChevronDown, Terminal, Activity } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { DevStats } from '@/lib/bookStore';

interface DevPanelProps {
  stats: DevStats | null;
  isGenerating: boolean;
}

export default function DevPanel({ stats, isGenerating }: DevPanelProps) {
  const [open, setOpen] = useState(false);

  const rows: Array<[string, string]> = [
    ['调用协议', 'HTTP Agent（可选）'],
    [
      '生成引擎',
      stats
          ? stats.engine === 'local-fallback'
            ? 'local-fallback（离线）'
            : 'external-agent（自定义）'
        : '—',
    ],
    ['输出字符', stats ? `${stats.outputChars}` : '—'],
    ['估算 token', stats ? `${stats.estimatedTokens}` : '—'],
    ['生成耗时', stats ? `${stats.durationMs} ms` : isGenerating ? '进行中…' : '—'],
    ['完成时间', stats ? new Date(stats.finishedAt).toLocaleTimeString() : '—'],
  ];

  return (
    <div className="rounded-lg border border-border/60 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center justify-between w-full px-3 py-2 bg-muted/30 hover:bg-muted/50 transition-colors"
      >
        <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <Terminal className="size-3.5 text-primary" />
          开发者面板
          {isGenerating && (
            <span className="inline-block size-1.5 rounded-full bg-primary animate-pulse" />
          )}
        </span>
        <ChevronDown
          className={cn('size-3.5 text-muted-foreground transition-transform', open && 'rotate-180')}
        />
      </button>
      {open && (
        <div className="px-3 py-2 space-y-1 border-t border-border/60">
          {rows.map(([k, v]) => (
            <div key={k} className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-mono">{k}</span>
              <span className="text-foreground font-mono">{v}</span>
            </div>
          ))}
          <div className="flex items-center gap-1 pt-1 text-[11px] text-muted-foreground">
            <Activity className="size-3" />
            token 数为估算值，仅供开发调试
          </div>
        </div>
      )}
    </div>
  );
}
