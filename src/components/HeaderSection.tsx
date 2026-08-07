/**
 * 顶部标题栏：品牌区 + 主题切换（浅色/深色，持久化到 localStorage）
 */
import { useEffect, useState } from 'react';
import { BookOpen, Sparkles, Sun, Moon } from 'lucide-react';
import { cn } from '@/lib/utils';

const THEME_KEY = 'ai_book_coach_theme';

type Theme = 'dark' | 'light';

function applyTheme(theme: Theme) {
  document.documentElement.setAttribute('data-theme', theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    /* 存储不可用时静默 */
  }
}

export default function HeaderSection() {
  const [theme, setTheme] = useState<Theme>('dark');

  // 初始化：读取持久化主题（index.html 内联脚本已做首帧防闪，这里保证 React 状态同步）
  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') {
        setTheme(saved);
        applyTheme(saved);
      }
    } catch {
      /* 忽略 */
    }
  }, []);

  // 打印时临时切浅色主题（避免深色主题打印黑底），打印完恢复
  useEffect(() => {
    const before = () => applyTheme('light');
    const after = () => {
      try {
        const saved = localStorage.getItem(THEME_KEY);
        applyTheme(saved === 'light' ? 'light' : 'dark');
      } catch {
        applyTheme('dark');
      }
    };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => {
      window.removeEventListener('beforeprint', before);
      window.removeEventListener('afterprint', after);
    };
  }, []);

  const toggleTheme = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    applyTheme(next);
  };

  return (
    <header className="w-full border-b border-border/40 bg-card/30 backdrop-blur-md print:hidden">
      <div className="max-w-[1600px] mx-auto px-4 md:px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-lg bg-primary/15 flex items-center justify-center">
            <BookOpen className="size-4 text-primary" />
          </div>
          <div className="flex items-baseline gap-2">
            <h1 className="text-base font-semibold text-foreground">AI 带读教练</h1>
            <span className="text-xs text-muted-foreground hidden sm:inline">
              15 分钟啃完一本技术书
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Sparkles className="size-3.5 text-primary" />
            <span className="hidden sm:inline">个性化裁剪 · 直击落地</span>
          </span>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="切换主题"
            title={theme === 'dark' ? '切换到浅色' : '切换到深色'}
            className={cn(
              'size-8 rounded-lg border border-border/60 flex items-center justify-center',
              'text-muted-foreground hover:text-foreground hover:border-border',
              'transition-colors duration-150',
            )}
          >
            {theme === 'dark' ? <Sun className="size-4" /> : <Moon className="size-4" />}
          </button>
        </div>
      </div>
    </header>
  );
}
