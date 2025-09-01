// components/ui/textarea.tsx
'use client';

import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { 
  AlertCircle, 
  Info, 
  Check,
  Copy,
  Maximize2,
  Minimize2,
  Type,
  Hash
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const textareaVariants = cva(
  'flex min-h-[80px] w-full rounded-md border bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'border-input',
        error: 'border-destructive focus-visible:ring-destructive',
        success: 'border-green-500 focus-visible:ring-green-500',
        warning: 'border-yellow-500 focus-visible:ring-yellow-500',
      },
      size: {
        sm: 'text-xs',
        md: 'text-sm',
        lg: 'text-base',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

export interface TextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement>,
    VariantProps<typeof textareaVariants> {
  error?: boolean;
  autoResize?: boolean;
  maxHeight?: number;
  showCount?: boolean;
  maxLength?: number;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ 
    className, 
    variant, 
    size,
    error,
    autoResize = false,
    maxHeight = 300,
    showCount = false,
    maxLength,
    onChange,
    value,
    defaultValue,
    ...props 
  }, ref) => {
    const [internalValue, setInternalValue] = React.useState(defaultValue || '');
    const [textareaHeight, setTextareaHeight] = React.useState('auto');
    const textareaRef = React.useRef<HTMLTextAreaElement | null>(null);

    // Combine refs
    React.useImperativeHandle(ref, () => textareaRef.current!);

    const currentValue = value !== undefined ? value : internalValue;
    const characterCount = String(currentValue).length;

    React.useEffect(() => {
      if (autoResize && textareaRef.current) {
        const textarea = textareaRef.current;
        textarea.style.height = 'auto';
        const scrollHeight = textarea.scrollHeight;
        const newHeight = Math.min(scrollHeight, maxHeight);
        setTextareaHeight(`${newHeight}px`);
      }
    }, [currentValue, autoResize, maxHeight]);

    const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      if (!value) {
        setInternalValue(e.target.value);
      }
      onChange?.(e);
    };

    return (
      <div className="relative w-full">
        <textarea
          ref={textareaRef}
          className={cn(
            textareaVariants({ 
              variant: error ? 'error' : variant, 
              size 
            }),
            className
          )}
          value={currentValue}
          onChange={handleChange}
          maxLength={maxLength}
          style={autoResize ? { height: textareaHeight, overflow: 'hidden' } : undefined}
          {...props}
        />
        {showCount && (
          <div className="absolute bottom-2 right-2 text-xs text-muted-foreground">
            {characterCount}
            {maxLength && `/${maxLength}`}
          </div>
        )}
      </div>
    );
  }
);
Textarea.displayName = 'Textarea';

// Labeled Textarea
interface LabeledTextareaProps extends TextareaProps {
  label: string;
  description?: string;
  required?: boolean;
  error?: string;
}

export function LabeledTextarea({
  label,
  description,
  required,
  error,
  id,
  className,
  ...props
}: LabeledTextareaProps) {
  const textareaId = id || React.useId();

  return (
    <div className={cn('space-y-2', className)}>
      <Label htmlFor={textareaId}>
        {label}
        {required && <span className="ml-1 text-destructive">*</span>}
      </Label>
      {description && (
        <p className="text-sm text-muted-foreground">{description}</p>
      )}
      <Textarea
        id={textareaId}
        error={!!error}
        aria-invalid={!!error}
        aria-describedby={error ? `${textareaId}-error` : undefined}
        {...props}
      />
      {error && (
        <p id={`${textareaId}-error`} className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

// Rich Textarea with Toolbar
interface RichTextareaProps extends Omit<TextareaProps, 'value' | 'onChange'> {
  value?: string;
  onChange?: (value: string) => void;
  onBold?: () => void;
  onItalic?: () => void;
  onLink?: () => void;
  showToolbar?: boolean;
}

export function RichTextarea({
  value = '',
  onChange,
  onBold,
  onItalic,
  onLink,
  showToolbar = true,
  className,
  ...props
}: RichTextareaProps) {
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);

  const insertText = (before: string, after: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selectedText = value.substring(start, end);
    const newText = 
      value.substring(0, start) + 
      before + 
      selectedText + 
      after + 
      value.substring(end);
    
    onChange?.(newText);
    
    // Restore cursor position
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(
        start + before.length,
        start + before.length + selectedText.length
      );
    }, 0);
  };

  const handleCopy = async () => {
    if (value) {
      await navigator.clipboard.writeText(value);
    }
  };

  return (
    <div className={cn(
      'rounded-lg border bg-background',
      isFullscreen && 'fixed inset-4 z-50',
      className
    )}>
      {showToolbar && (
        <div className="flex items-center justify-between border-b px-3 py-2">
          <div className="flex items-center space-x-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => insertText('**', '**')}
              className="h-8 px-2"
            >
              <Type className="h-4 w-4 font-bold" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => insertText('*', '*')}
              className="h-8 px-2"
            >
              <Type className="h-4 w-4 italic" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => insertText('`', '`')}
              className="h-8 px-2"
            >
              <Hash className="h-4 w-4" />
            </Button>
            <div className="mx-2 h-4 w-px bg-border" />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              className="h-8 px-2"
            >
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="h-8 px-2"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </Button>
        </div>
      )}
      <Textarea
        ref={textareaRef}
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        className={cn(
          'border-0 focus-visible:ring-0 focus-visible:ring-offset-0',
          isFullscreen && 'h-full min-h-0'
        )}
        {...props}
      />
    </div>
  );
}

// Auto-expanding Textarea
interface AutoExpandTextareaProps extends Omit<TextareaProps, 'autoResize'> {
  minRows?: number;
  maxRows?: number;
}

export function AutoExpandTextarea({
  minRows = 2,
  maxRows = 10,
  className,
  ...props
}: AutoExpandTextareaProps) {
  const lineHeight = 24; // Approximate line height in pixels
  const minHeight = minRows * lineHeight;
  const maxHeight = maxRows * lineHeight;

  return (
    <Textarea
      autoResize
      maxHeight={maxHeight}
      className={className}
      style={{ minHeight }}
      {...props}
    />
  );
}

// Validated Textarea
interface ValidatedTextareaProps extends TextareaProps {
  validation?: {
    minLength?: number;
    maxLength?: number;
    pattern?: RegExp;
    required?: boolean;
    custom?: (value: string) => string | undefined;
  };
  onValidationChange?: (isValid: boolean, error?: string) => void;
}

export function ValidatedTextarea({
  validation,
  onValidationChange,
  onChange,
  onBlur,
  value,
  className,
  ...props
}: ValidatedTextareaProps) {
  const [error, setError] = React.useState<string>();
  const [touched, setTouched] = React.useState(false);

  const validate = (val: string) => {
    if (!validation) return undefined;

    if (validation.required && !val.trim()) {
      return 'This field is required';
    }

    if (validation.minLength && val.length < validation.minLength) {
      return `Minimum ${validation.minLength} characters required`;
    }

    if (validation.maxLength && val.length > validation.maxLength) {
      return `Maximum ${validation.maxLength} characters allowed`;
    }

    if (validation.pattern && !validation.pattern.test(val)) {
      return 'Invalid format';
    }

    if (validation.custom) {
      return validation.custom(val);
    }

    return undefined;
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    const validationError = validate(newValue);
    
    if (touched) {
      setError(validationError);
      onValidationChange?.(!validationError, validationError);
    }
    
    onChange?.(e);
  };

  const handleBlur = (e: React.FocusEvent<HTMLTextAreaElement>) => {
    setTouched(true);
    const validationError = validate(e.target.value);
    setError(validationError);
    onValidationChange?.(!validationError, validationError);
    onBlur?.(e);
  };

  return (
    <div className="space-y-2">
      <Textarea
        value={value}
        onChange={handleChange}
        onBlur={handleBlur}
        error={!!error}
        maxLength={validation?.maxLength}
        showCount={!!validation?.maxLength}
        className={className}
        {...props}
      />
      {error && touched && (
        <p className="flex items-center gap-1 text-sm text-destructive">
          <AlertCircle className="h-3 w-3" />
          {error}
        </p>
      )}
    </div>
  );
}

// Mention Textarea
interface MentionTextareaProps extends Omit<TextareaProps, 'value' | 'onChange'> {
  value?: string;
  onChange?: (value: string) => void;
  mentions?: Array<{ id: string; display: string }>;
  onMention?: (mention: { id: string; display: string }) => void;
}

export function MentionTextarea({
  value = '',
  onChange,
  mentions = [],
  onMention,
  ...props
}: MentionTextareaProps) {
  const [showMentions, setShowMentions] = React.useState(false);
  const [mentionSearch, setMentionSearch] = React.useState('');
  const [mentionIndex, setMentionIndex] = React.useState(0);

  const filteredMentions = mentions.filter(m =>
    m.display.toLowerCase().includes(mentionSearch.toLowerCase())
  );

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    const lastChar = newValue[e.target.selectionStart - 1];
    
    if (lastChar === '@') {
      setShowMentions(true);
      setMentionSearch('');
      setMentionIndex(e.target.selectionStart);
    } else if (showMentions) {
      const atIndex = newValue.lastIndexOf('@', e.target.selectionStart - 1);
      if (atIndex !== -1) {
        setMentionSearch(newValue.substring(atIndex + 1, e.target.selectionStart));
      } else {
        setShowMentions(false);
      }
    }
    
    onChange?.(newValue);
  };

  const insertMention = (mention: { id: string; display: string }) => {
    if (!value) return;
    
    const beforeMention = value.substring(0, mentionIndex - 1);
    const afterMention = value.substring(mentionIndex + mentionSearch.length);
    const newValue = `${beforeMention}@${mention.display} ${afterMention}`;
    
    onChange?.(newValue);
    onMention?.(mention);
    setShowMentions(false);
    setMentionSearch('');
  };

  return (
    <div className="relative">
      <Textarea
        value={value}
        onChange={handleChange}
        {...props}
      />
      {showMentions && filteredMentions.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-10 mt-1 max-h-48 overflow-auto rounded-md border bg-popover p-1 shadow-md">
          {filteredMentions.map((mention) => (
            <button
              key={mention.id}
              type="button"
              onClick={() => insertMention(mention)}
              className="flex w-full items-center rounded-sm px-2 py-1.5 text-sm hover:bg-accent hover:text-accent-foreground"
            >
              @{mention.display}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Code Editor Textarea
interface CodeEditorTextareaProps extends Omit<TextareaProps, 'value' | 'onChange'> {
  value?: string;
  onChange?: (value: string) => void;
  language?: string;
  lineNumbers?: boolean;
}

export function CodeEditorTextarea({
  value = '',
  onChange,
  language = 'javascript',
  lineNumbers = true,
  className,
  ...props
}: CodeEditorTextareaProps) {
  const lines = value.split('\n');

  return (
    <div className={cn('flex rounded-lg border bg-background', className)}>
      {lineNumbers && (
        <div className="select-none border-r bg-muted/50 px-3 py-2 text-right">
          {lines.map((_, index) => (
            <div key={index} className="text-xs text-muted-foreground">
              {index + 1}
            </div>
          ))}
        </div>
      )}
      <Textarea
        value={value}
        onChange={(e) => onChange?.(e.target.value)}
        className="border-0 font-mono text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
        spellCheck={false}
        {...props}
      />
    </div>
  );
}

export { Textarea, textareaVariants };