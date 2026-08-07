import { useRef, type ChangeEvent, type DragEvent } from 'react';
import { Upload, FileText, User, Target, Flame, X, Sparkles, Gauge, Code2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { cn } from '@/lib/utils';
import type { Pace, CodeDensity } from '@/lib/bookStore';

interface InputPanelProps {
  bookMaterial: string;
  onBookMaterialChange: (value: string) => void;
  role: string;
  onRoleChange: (value: string) => void;
  painPoints: string[];
  onPainPointsChange: (value: string[]) => void;
  goal: string;
  onGoalChange: (value: string) => void;
  pace: Pace;
  onPaceChange: (value: Pace) => void;
  codeDensity: CodeDensity;
  onCodeDensityChange: (value: CodeDensity) => void;
  onGenerate: () => void;
  isGenerating: boolean;
}

const ROLE_OPTIONS = [
  'AI 开发工程师',
  '后端工程师',
  '前端工程师',
  '全栈工程师',
  '产品经理',
  '数据工程师',
  '运维 / SRE',
  '测试工程师',
];

const PAIN_POINT_OPTIONS = [
  { label: '时间少', value: 'time_limited' },
  { label: '讨厌理论', value: 'hate_theory' },
  { label: '想快速落地', value: 'want_practice' },
  { label: '讨厌配环境', value: 'hate_env_setup' },
  { label: '基础薄弱', value: 'weak_basics' },
  { label: '记不住', value: 'bad_memory' },
];

export default function InputPanel({
  bookMaterial,
  onBookMaterialChange,
  role,
  onRoleChange,
  painPoints,
  onPainPointsChange,
  goal,
  onGoalChange,
  pace,
  onPaceChange,
  codeDensity,
  onCodeDensityChange,
  onGenerate,
  isGenerating,
}: InputPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dragRef = useRef<HTMLDivElement>(null);

  const handleFileUpload = (file: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (text) {
        onBookMaterialChange(text);
      }
    };
    reader.readAsText(file);
  };

  const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFileUpload(file);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragRef.current?.classList.remove('border-primary', 'bg-primary/5');
    const file = e.dataTransfer.files?.[0];
    if (file && (file.name.endsWith('.txt') || file.name.endsWith('.md'))) {
      handleFileUpload(file);
    }
  };

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragRef.current?.classList.add('border-primary', 'bg-primary/5');
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    dragRef.current?.classList.remove('border-primary', 'bg-primary/5');
  };

  const togglePainPoint = (value: string) => {
    if (painPoints.includes(value)) {
      onPainPointsChange(painPoints.filter((p) => p !== value));
    } else {
      onPainPointsChange([...painPoints, value]);
    }
  };

  return (
    <div className="flex flex-col h-full gap-5">
      {/* 书籍材料输入 */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2">
          <FileText className="size-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">书籍材料</h2>
        </div>

        <div
          ref={dragRef}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          className={cn(
            'border border-dashed border-border/60 rounded-lg p-3',
            'transition-colors duration-200',
            'hover:border-primary/40',
          )}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs text-muted-foreground">
              粘贴目录 / 章节内容，或拖拽 .txt / .md 文件
            </span>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="h-7 text-xs"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="size-3.5 mr-1" />
              上传文件
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".txt,.md"
              className="hidden"
              onChange={handleFileInputChange}
            />
          </div>
          <Textarea
            value={bookMaterial}
            onChange={(e) => onBookMaterialChange(e.target.value)}
            placeholder="粘贴书籍目录或章节内容...

示例：
第1章 大模型发展历史
第2章 LLM 应用开发基础
第3章 Prompt Engineering 实战
第4章 Transformer 架构详解
第5章 模型微调原理
第6章 RAG 检索增强生成
第7章 分布式训练"
            className="min-h-[180px] resize-none text-sm font-mono leading-relaxed"
          />
        </div>
      </div>

      {/* 读者画像配置 */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <User className="size-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">读者画像</h2>
        </div>

        {/* 身份/角色 */}
        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground">身份 / 角色</label>
          <Select value={role} onValueChange={onRoleChange}>
            <SelectTrigger className="h-9">
              <SelectValue placeholder="选择你的角色" />
            </SelectTrigger>
            <SelectContent>
              {ROLE_OPTIONS.map((r) => (
                <SelectItem key={r} value={r}>
                  {r}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* 阅读痛点 */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Flame className="size-3.5 text-muted-foreground" />
            <label className="text-xs text-muted-foreground">阅读痛点（可多选）</label>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PAIN_POINT_OPTIONS.map((pp) => {
              const active = painPoints.includes(pp.value);
              return (
                <button
                  key={pp.value}
                  type="button"
                  onClick={() => togglePainPoint(pp.value)}
                  className={cn(
                    'inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs',
                    'border transition-all duration-150',
                    active
                      ? 'bg-primary/15 border-primary/30 text-primary-foreground'
                      : 'bg-card border-border/60 text-muted-foreground hover:border-border hover:text-foreground',
                  )}
                >
                  {active && <X className="size-3" />}
                  {pp.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 阅读目标 */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Target className="size-3.5 text-muted-foreground" />
            <label className="text-xs text-muted-foreground">阅读目标</label>
          </div>
          <Input
            value={goal}
            onChange={(e) => onGoalChange(e.target.value)}
            placeholder="比如：掌握 LLM 应用开发，用到工作项目里"
            className="h-9 text-sm"
          />
        </div>
      </div>

      {/* 领读偏好（节奏 / 代码密度） */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Gauge className="size-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">领读偏好</h2>
        </div>

        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground">领读节奏</label>
          <Select value={pace} onValueChange={(v) => onPaceChange(v as Pace)}>
            <SelectTrigger className="h-9">
              <SelectValue placeholder="选择节奏" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="fast">快 · 直奔重点（600 字内）</SelectItem>
              <SelectItem value="normal">标准 · 详略得当</SelectItem>
              <SelectItem value="slow">慢 · 讲透每章（1500 字左右）</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Code2 className="size-3.5 text-muted-foreground" />
            <label className="text-xs text-muted-foreground">代码密度</label>
          </div>
          <Select
            value={codeDensity}
            onValueChange={(v) => onCodeDensityChange(v as CodeDensity)}
          >
            <SelectTrigger className="h-9">
              <SelectValue placeholder="选择代码密度" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="more">多代码 · 每个概念配示例</SelectItem>
              <SelectItem value="balanced">适中 · 关键概念配代码</SelectItem>
              <SelectItem value="less">少代码 · 用类比讲清楚</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* 生成按钮 */}
      <Button
        onClick={onGenerate}
        disabled={isGenerating || !bookMaterial.trim()}
        className="w-full h-10 text-sm font-medium mt-auto"
      >
        {isGenerating ? (
          <>
            <svg
              className="animate-spin -ml-1 mr-2 h-4 w-4"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            AI 领读生成中...
          </>
        ) : (
          <>
            <Sparkles className="size-4 mr-1.5" />
            生成领读方案
          </>
        )}
      </Button>
    </div>
  );
}
