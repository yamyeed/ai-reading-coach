/**
 * 书架面板：多本书的切换 / 新建 / 删除
 * 这是"长期陪伴"功能的入口——把带读教练从"单本工具"变成"读书管理系统"。
 */
import { useState } from 'react';
import { BookOpen, Plus, Trash2, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import type { Book } from '@/lib/bookStore';
import { bookProgress } from '@/lib/bookStore';

interface BookshelfPanelProps {
  books: Book[];
  activeBookId: string | null;
  onSelect: (id: string) => void;
  onCreate: (title: string) => void;
  onDelete: (id: string) => void;
}

export default function BookshelfPanel({
  books,
  activeBookId,
  onSelect,
  onCreate,
  onDelete,
}: BookshelfPanelProps) {
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');

  const handleCreate = () => {
    const title = newTitle.trim();
    if (!title) {
      toast.warning('请输入书名');
      return;
    }
    onCreate(title);
    setNewTitle('');
    setCreating(false);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BookOpen className="size-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">我的书架</h2>
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="h-7 text-xs"
          onClick={() => setCreating((v) => !v)}
        >
          <Plus className="size-3.5 mr-1" />
          新建书籍
        </Button>
      </div>

      {creating && (
        <div className="flex gap-2">
          <Input
            autoFocus
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleCreate();
            }}
            placeholder="输入书名，如：LLM 应用开发实战"
            className="h-9 text-sm"
          />
          <Button
            type="button"
            size="sm"
            className="h-9 shrink-0"
            onClick={handleCreate}
          >
            <Check className="size-4" />
          </Button>
        </div>
      )}

      <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
        {books.map((book) => {
          const active = book.id === activeBookId;
          const { done, total } = bookProgress(book);
          return (
            <div
              key={book.id}
              role="button"
              tabIndex={0}
              onClick={() => onSelect(book.id)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') onSelect(book.id);
              }}
              className={cn(
                'group flex items-center gap-2 rounded-lg border px-3 py-2 cursor-pointer',
                'transition-colors duration-150',
                active
                  ? 'bg-primary/10 border-primary/30'
                  : 'bg-card border-border/60 hover:border-border',
              )}
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">
                  {book.title}
                </p>
                <p className="text-xs text-muted-foreground">
                  {total > 0 ? `进度 ${done}/${total} 章` : '尚未解析章节'}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 w-7 p-0 opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(book.id);
                }}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          );
        })}
        {books.length === 0 && (
          <p className="text-xs text-muted-foreground py-2 text-center">
            书架是空的，点击右上角新建
          </p>
        )}
      </div>
    </div>
  );
}
