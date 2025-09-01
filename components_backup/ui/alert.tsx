// components/ui/alert.tsx
import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { 
  AlertCircle, 
  CheckCircle2, 
  Info, 
  XCircle, 
  AlertTriangle,
  X,
  ChevronDown,
  ChevronUp,
  Bell,
  Zap,
  TrendingUp,
  Shield,
  Sparkles,
  Copy,
  ExternalLink
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const alertVariants = cva(
  'relative w-full rounded-lg border p-4 [&>svg~*]:pl-7 [&>svg+div]:translate-y-[-3px] [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-4 [&>svg]:text-foreground',
  {
    variants: {
      variant: {
        default: 'bg-background text-foreground',
        destructive:
          'border-destructive/50 text-destructive dark:border-destructive [&>svg]:text-destructive',
        success:
          'border-green-500/50 text-green-600 dark:text-green-400 [&>svg]:text-green-600 dark:[&>svg]:text-green-400',
        warning:
          'border-yellow-500/50 text-yellow-600 dark:text-yellow-400 [&>svg]:text-yellow-600 dark:[&>svg]:text-yellow-400',
        info:
          'border-blue-500/50 text-blue-600 dark:text-blue-400 [&>svg]:text-blue-600 dark:[&>svg]:text-blue-400',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

const Alert = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>
>(({ className, variant, ...props }, ref) => (
  <div
    ref={ref}
    role="alert"
    className={cn(alertVariants({ variant }), className)}
    {...props}
  />
));
Alert.displayName = 'Alert';

const AlertTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h5
    ref={ref}
    className={cn('mb-1 font-medium leading-none tracking-tight', className)}
    {...props}
  />
));
AlertTitle.displayName = 'AlertTitle';

const AlertDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('text-sm [&_p]:leading-relaxed', className)}
    {...props}
  />
));
AlertDescription.displayName = 'AlertDescription';

// Custom Alert Components

interface CustomAlertProps {
  title?: string;
  description?: string;
  className?: string;
  onClose?: () => void;
  action?: {
    label: string;
    onClick: () => void;
  };
  children?: React.ReactNode;
}

export function SuccessAlert({ 
  title = "Success!", 
  description, 
  className, 
  onClose,
  action,
  children 
}: CustomAlertProps) {
  return (
    <Alert variant="success" className={cn("pr-12", className)}>
      <CheckCircle2 className="h-4 w-4" />
      {onClose && (
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-2 top-2 h-6 w-6"
          onClick={onClose}
        >
          <X className="h-4 w-4" />
        </Button>
      )}
      {title && <AlertTitle>{title}</AlertTitle>}
      {description && <AlertDescription>{description}</AlertDescription>}
      {children}
      {action && (
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={action.onClick}
        >
          {action.label}
        </Button>
      )}
    </Alert>
  );
}

export function ErrorAlert({ 
  title = "Error", 
  description, 
  className, 
  onClose,
  action,
  children 
}: CustomAlertProps) {
  return (
    <Alert variant="destructive" className={cn("pr-12", className)}>
      <XCircle className="h-4 w-4" />
      {onClose && (
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-2 top-2 h-6 w-6"
          onClick={onClose}
        >
          <X className="h-4 w-4" />
        </Button>
      )}
      {title && <AlertTitle>{title}</AlertTitle>}
      {description && <AlertDescription>{description}</AlertDescription>}
      {children}
      {action && (
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={action.onClick}
        >
          {action.label}
        </Button>
      )}
    </Alert>
  );
}

export function WarningAlert({ 
  title = "Warning", 
  description, 
  className, 
  onClose,
  action,
  children 
}: CustomAlertProps) {
  return (
    <Alert variant="warning" className={cn("pr-12", className)}>
      <AlertTriangle className="h-4 w-4" />
      {onClose && (
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-2 top-2 h-6 w-6"
          onClick={onClose}
        >
          <X className="h-4 w-4" />
        </Button>
      )}
      {title && <AlertTitle>{title}</AlertTitle>}
      {description && <AlertDescription>{description}</AlertDescription>}
      {children}
      {action && (
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={action.onClick}
        >
          {action.label}
        </Button>
      )}
    </Alert>
  );
}

export function InfoAlert({ 
  title = "Information", 
  description, 
  className, 
  onClose,
  action,
  children 
}: CustomAlertProps) {
  return (
    <Alert variant="info" className={cn("pr-12", className)}>
      <Info className="h-4 w-4" />
      {onClose && (
        <Button
          variant="ghost"
          size="icon"
          className="absolute right-2 top-2 h-6 w-6"
          onClick={onClose}
        >
          <X className="h-4 w-4" />
        </Button>
      )}
      {title && <AlertTitle>{title}</AlertTitle>}
      {description && <AlertDescription>{description}</AlertDescription>}
      {children}
      {action && (
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={action.onClick}
        >
          {action.label}
        </Button>
      )}
    </Alert>
  );
}

// Collapsible Alert
interface CollapsibleAlertProps extends CustomAlertProps {
  variant?: 'default' | 'destructive' | 'success' | 'warning' | 'info';
  defaultExpanded?: boolean;
}

export function CollapsibleAlert({
  title,
  description,
  variant = 'default',
  defaultExpanded = true,
  className,
  children
}: CollapsibleAlertProps) {
  const [expanded, setExpanded] = React.useState(defaultExpanded);

  const icons = {
    default: AlertCircle,
    destructive: XCircle,
    success: CheckCircle2,
    warning: AlertTriangle,
    info: Info,
  };

  const Icon = icons[variant];

  return (
    <Alert variant={variant} className={className}>
      <Icon className="h-4 w-4" />
      <div className="flex items-center justify-between">
        <div className="flex-1">
          {title && <AlertTitle>{title}</AlertTitle>}
          {description && !expanded && (
            <AlertDescription className="line-clamp-1">
              {description}
            </AlertDescription>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 ml-2"
          onClick={() => setExpanded(!expanded)}
        >
          {expanded ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </Button>
      </div>
      {expanded && (
        <div className="mt-2">
          {description && <AlertDescription>{description}</AlertDescription>}
          {children}
        </div>
      )}
    </Alert>
  );
}

// System Alert
interface SystemAlertProps {
  type: 'update' | 'maintenance' | 'feature' | 'security' | 'promotion';
  title: string;
  description?: string;
  link?: {
    label: string;
    href: string;
  };
  onDismiss?: () => void;
  className?: string;
}

export function SystemAlert({
  type,
  title,
  description,
  link,
  onDismiss,
  className
}: SystemAlertProps) {
  const configs = {
    update: {
      icon: Zap,
      variant: 'info' as const,
      badge: 'Update',
      badgeColor: 'bg-blue-500',
    },
    maintenance: {
      icon: AlertTriangle,
      variant: 'warning' as const,
      badge: 'Maintenance',
      badgeColor: 'bg-yellow-500',
    },
    feature: {
      icon: Sparkles,
      variant: 'success' as const,
      badge: 'New',
      badgeColor: 'bg-green-500',
    },
    security: {
      icon: Shield,
      variant: 'destructive' as const,
      badge: 'Security',
      badgeColor: 'bg-red-500',
    },
    promotion: {
      icon: TrendingUp,
      variant: 'default' as const,
      badge: 'Promo',
      badgeColor: 'bg-purple-500',
    },
  };

  const config = configs[type];
  const Icon = config.icon;

  return (
    <Alert variant={config.variant} className={cn("relative", className)}>
      <Icon className="h-4 w-4" />
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <AlertTitle className="mb-0">{title}</AlertTitle>
            <span className={cn(
              "px-2 py-0.5 text-xs font-semibold text-white rounded-full",
              config.badgeColor
            )}>
              {config.badge}
            </span>
          </div>
          {description && (
            <AlertDescription className="mt-1">
              {description}
            </AlertDescription>
          )}
          {link && (
            <a
              href={link.href}
              className="inline-flex items-center mt-2 text-sm font-medium hover:underline"
            >
              {link.label}
              <ExternalLink className="ml-1 h-3 w-3" />
            </a>
          )}
        </div>
        {onDismiss && (
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={onDismiss}
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>
    </Alert>
  );
}

// Code Alert
interface CodeAlertProps {
  code: string;
  language?: string;
  title?: string;
  variant?: 'default' | 'success' | 'warning' | 'destructive';
  onCopy?: () => void;
}

export function CodeAlert({
  code,
  language = 'bash',
  title,
  variant = 'default',
  onCopy
}: CodeAlertProps) {
  const [copied, setCopied] = React.useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    onCopy?.();
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Alert variant={variant} className="font-mono">
      <AlertCircle className="h-4 w-4" />
      <div className="flex items-start justify-between">
        <div className="flex-1">
          {title && <AlertTitle className="font-sans">{title}</AlertTitle>}
          <pre className="mt-2 overflow-x-auto">
            <code className={`language-${language}`}>{code}</code>
          </pre>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6"
          onClick={handleCopy}
        >
          {copied ? (
            <CheckCircle2 className="h-4 w-4" />
          ) : (
            <Copy className="h-4 w-4" />
          )}
        </Button>
      </div>
    </Alert>
  );
}

// Notification Alert
interface NotificationAlertProps {
  avatar?: string;
  name: string;
  action: string;
  time: string;
  read?: boolean;
  onClick?: () => void;
  className?: string;
}

export function NotificationAlert({
  avatar,
  name,
  action,
  time,
  read = false,
  onClick,
  className
}: NotificationAlertProps) {
  return (
    <div
      className={cn(
        "relative flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition-colors",
        !read && "bg-blue-50/50 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800",
        read && "hover:bg-accent",
        className
      )}
      onClick={onClick}
    >
      {!read && (
        <div className="absolute top-3 left-3 h-2 w-2 rounded-full bg-blue-500" />
      )}
      <div className="flex-shrink-0">
        {avatar ? (
          <img
            src={avatar}
            alt={name}
            className="h-10 w-10 rounded-full"
          />
        ) : (
          <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center">
            <Bell className="h-5 w-5 text-muted-foreground" />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm">
          <span className="font-medium">{name}</span>{' '}
          <span className="text-muted-foreground">{action}</span>
        </p>
        <p className="text-xs text-muted-foreground mt-1">{time}</p>
      </div>
    </div>
  );
}

export { Alert, AlertTitle, AlertDescription, alertVariants };