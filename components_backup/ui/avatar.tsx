// components/ui/avatar.tsx
'use client';

import * as React from 'react';
import * as AvatarPrimitive from '@radix-ui/react-avatar';
import { cva, type VariantProps } from 'class-variance-authority';
import { 
  User, 
  Users, 
  Bot, 
  Sparkles, 
  Crown, 
  Shield, 
  Star,
  Check,
  X,
  Camera,
  Edit2,
  MoreHorizontal
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const avatarVariants = cva(
  'relative flex shrink-0 overflow-hidden rounded-full',
  {
    variants: {
      size: {
        xs: 'h-6 w-6',
        sm: 'h-8 w-8',
        md: 'h-10 w-10',
        lg: 'h-12 w-12',
        xl: 'h-16 w-16',
        '2xl': 'h-20 w-20',
        '3xl': 'h-24 w-24',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  }
);

const Avatar = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root> &
    VariantProps<typeof avatarVariants>
>(({ className, size, ...props }, ref) => (
  <AvatarPrimitive.Root
    ref={ref}
    className={cn(avatarVariants({ size }), className)}
    {...props}
  />
));
Avatar.displayName = AvatarPrimitive.Root.displayName;

const AvatarImage = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Image>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Image>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Image
    ref={ref}
    className={cn('aspect-square h-full w-full object-cover', className)}
    {...props}
  />
));
AvatarImage.displayName = AvatarPrimitive.Image.displayName;

const AvatarFallback = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Fallback>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Fallback>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Fallback
    ref={ref}
    className={cn(
      'flex h-full w-full items-center justify-center rounded-full bg-muted',
      className
    )}
    {...props}
  />
));
AvatarFallback.displayName = AvatarPrimitive.Fallback.displayName;

// Custom Avatar Components

interface UserAvatarProps {
  src?: string | null;
  alt?: string;
  fallback?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
  status?: 'online' | 'offline' | 'away' | 'busy';
  badge?: React.ReactNode;
  className?: string;
}

export function UserAvatar({ 
  src, 
  alt = 'User', 
  fallback,
  size = 'md',
  status,
  badge,
  className 
}: UserAvatarProps) {
  const statusColors = {
    online: 'bg-green-500',
    offline: 'bg-gray-400',
    away: 'bg-yellow-500',
    busy: 'bg-red-500',
  };

  const statusSizes = {
    xs: 'h-1.5 w-1.5',
    sm: 'h-2 w-2',
    md: 'h-2.5 w-2.5',
    lg: 'h-3 w-3',
    xl: 'h-3.5 w-3.5',
    '2xl': 'h-4 w-4',
    '3xl': 'h-5 w-5',
  };

  return (
    <div className={cn('relative inline-block', className)}>
      <Avatar size={size}>
        {src && <AvatarImage src={src} alt={alt} />}
        <AvatarFallback>
          {fallback ? (
            <span className="text-xs font-medium uppercase">
              {fallback.slice(0, 2)}
            </span>
          ) : (
            <User className={cn(
              size === 'xs' && 'h-3 w-3',
              size === 'sm' && 'h-4 w-4',
              size === 'md' && 'h-5 w-5',
              size === 'lg' && 'h-6 w-6',
              size === 'xl' && 'h-8 w-8',
              size === '2xl' && 'h-10 w-10',
              size === '3xl' && 'h-12 w-12',
            )} />
          )}
        </AvatarFallback>
      </Avatar>
      {status && (
        <span
          className={cn(
            'absolute bottom-0 right-0 block rounded-full ring-2 ring-background',
            statusColors[status],
            statusSizes[size]
          )}
        />
      )}
      {badge && (
        <div className="absolute -bottom-1 -right-1">
          {badge}
        </div>
      )}
    </div>
  );
}

// Avatar Group
interface AvatarGroupProps {
  users: Array<{
    id: string;
    name: string;
    avatar?: string;
  }>;
  max?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

export function AvatarGroup({ 
  users, 
  max = 4, 
  size = 'md',
  className 
}: AvatarGroupProps) {
  const displayUsers = users.slice(0, max);
  const remainingCount = Math.max(users.length - max, 0);

  return (
    <div className={cn('flex -space-x-2', className)}>
      {displayUsers.map((user) => (
        <TooltipProvider key={user.id}>
          <Tooltip>
            <TooltipTrigger>
              <UserAvatar
                src={user.avatar}
                alt={user.name}
                fallback={user.name}
                size={size}
                className="ring-2 ring-background"
              />
            </TooltipTrigger>
            <TooltipContent>
              <p>{user.name}</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      ))}
      {remainingCount > 0 && (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger>
              <Avatar size={size} className="ring-2 ring-background">
                <AvatarFallback className="bg-muted text-xs font-medium">
                  +{remainingCount}
                </AvatarFallback>
              </Avatar>
            </TooltipTrigger>
            <TooltipContent>
              <p>{remainingCount} more users</p>
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
    </div>
  );
}

// Editable Avatar
interface EditableAvatarProps extends UserAvatarProps {
  onEdit?: () => void;
  onUpload?: (file: File) => void;
  uploading?: boolean;
}

export function EditableAvatar({
  src,
  alt = 'User',
  fallback,
  size = 'xl',
  onEdit,
  onUpload,
  uploading = false,
  className
}: EditableAvatarProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && onUpload) {
      onUpload(file);
    }
  };

  return (
    <div className={cn('relative inline-block', className)}>
      <UserAvatar
        src={src}
        alt={alt}
        fallback={fallback}
        size={size}
      />
      {(onEdit || onUpload) && (
        <>
          <Button
            variant="secondary"
            size="icon"
            className={cn(
              'absolute bottom-0 right-0 rounded-full shadow-lg',
              size === 'xl' && 'h-8 w-8',
              size === '2xl' && 'h-10 w-10',
              size === '3xl' && 'h-12 w-12',
            )}
            onClick={() => onEdit ? onEdit() : fileInputRef.current?.click()}
            disabled={uploading}
          >
            {uploading ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
            ) : (
              <>
                {onUpload ? <Camera className="h-4 w-4" /> : <Edit2 className="h-4 w-4" />}
              </>
            )}
          </Button>
          {onUpload && (
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileChange}
            />
          )}
        </>
      )}
    </div>
  );
}

// Avatar with Badge
interface BadgedAvatarProps extends UserAvatarProps {
  badgeType?: 'pro' | 'verified' | 'team' | 'admin' | 'new';
}

export function BadgedAvatar({
  badgeType,
  ...props
}: BadgedAvatarProps) {
  const badges = {
    pro: { icon: Crown, color: 'text-yellow-500', bg: 'bg-yellow-100 dark:bg-yellow-900' },
    verified: { icon: Check, color: 'text-blue-500', bg: 'bg-blue-100 dark:bg-blue-900' },
    team: { icon: Users, color: 'text-purple-500', bg: 'bg-purple-100 dark:bg-purple-900' },
    admin: { icon: Shield, color: 'text-red-500', bg: 'bg-red-100 dark:bg-red-900' },
    new: { icon: Sparkles, color: 'text-green-500', bg: 'bg-green-100 dark:bg-green-900' },
  };

  const badge = badgeType ? badges[badgeType] : null;
  const Icon = badge?.icon;

  return (
    <UserAvatar
      {...props}
      badge={
        badge && Icon && (
          <div className={cn(
            'flex items-center justify-center rounded-full p-0.5',
            badge.bg
          )}>
            <Icon className={cn('h-3 w-3', badge.color)} />
          </div>
        )
      }
    />
  );
}

// Bot Avatar
interface BotAvatarProps {
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
  variant?: 'default' | 'ai' | 'assistant';
  className?: string;
}

export function BotAvatar({
  name = 'Bot',
  size = 'md',
  variant = 'default',
  className
}: BotAvatarProps) {
  const variants = {
    default: 'bg-gray-100 dark:bg-gray-800',
    ai: 'bg-gradient-to-br from-blue-500 to-purple-600',
    assistant: 'bg-gradient-to-br from-green-500 to-teal-600',
  };

  const iconSizes = {
    xs: 'h-3 w-3',
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6',
    xl: 'h-8 w-8',
    '2xl': 'h-10 w-10',
    '3xl': 'h-12 w-12',
  };

  return (
    <Avatar size={size} className={className}>
      <AvatarFallback className={variants[variant]}>
        {variant === 'ai' ? (
          <Sparkles className={cn(iconSizes[size], 'text-white')} />
        ) : (
          <Bot className={cn(
            iconSizes[size],
            variant === 'assistant' ? 'text-white' : 'text-gray-600 dark:text-gray-400'
          )} />
        )}
      </AvatarFallback>
    </Avatar>
  );
}

// Avatar List Item
interface AvatarListItemProps {
  src?: string;
  name: string;
  description?: string;
  action?: React.ReactNode;
  onClick?: () => void;
  className?: string;
}

export function AvatarListItem({
  src,
  name,
  description,
  action,
  onClick,
  className
}: AvatarListItemProps) {
  return (
    <div
      className={cn(
        'flex items-center gap-3 p-2 rounded-lg transition-colors',
        onClick && 'cursor-pointer hover:bg-accent',
        className
      )}
      onClick={onClick}
    >
      <UserAvatar src={src} alt={name} fallback={name} size="md" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{name}</p>
        {description && (
          <p className="text-xs text-muted-foreground truncate">{description}</p>
        )}
      </div>
      {action}
    </div>
  );
}

// Skeleton Avatar
interface SkeletonAvatarProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl' | '3xl';
  className?: string;
}

export function SkeletonAvatar({ size = 'md', className }: SkeletonAvatarProps) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-full bg-muted',
        avatarVariants({ size }),
        className
      )}
    />
  );
}

// Avatar with Dropdown
interface AvatarDropdownProps extends UserAvatarProps {
  menu: React.ReactNode;
}

export function AvatarDropdown({
  menu,
  ...avatarProps
}: AvatarDropdownProps) {
  const [open, setOpen] = React.useState(false);

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative rounded-full focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
      >
        <UserAvatar {...avatarProps} />
      </button>
      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 z-50 mt-2 w-48 rounded-md bg-popover shadow-lg ring-1 ring-black ring-opacity-5">
            {menu}
          </div>
        </>
      )}
    </div>
  );
}

export { Avatar, AvatarImage, AvatarFallback };