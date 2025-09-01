// components/ui/command.tsx
'use client';

import * as React from 'react';
import { type DialogProps } from '@radix-ui/react-dialog';
import { Command as CommandPrimitive } from 'cmdk';
import { 
  Search, 
  X,
  Check,
  ChevronRight,
  Circle,
  File,
  Folder,
  Hash,
  Home,
  Settings,
  User,
  Command as CommandIcon,
  Loader2,
  ArrowRight,
  Star,
  Clock,
  Copy,
  Trash,
  Edit,
  Plus
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';

const Command = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive>
>(({ className, ...props }, ref) => (
  <CommandPrimitive
    ref={ref}
    className={cn(
      'flex h-full w-full flex-col overflow-hidden rounded-md bg-popover text-popover-foreground',
      className
    )}
    {...props}
  />
));
Command.displayName = CommandPrimitive.displayName;

interface CommandDialogProps extends DialogProps {}

const CommandDialog = ({ children, ...props }: CommandDialogProps) => {
  return (
    <Dialog {...props}>
      <DialogContent className="overflow-hidden p-0 shadow-lg">
        <Command className="[&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground [&_[cmdk-group]:not([hidden])_~[cmdk-group]]:pt-0 [&_[cmdk-group]]:px-2 [&_[cmdk-input-wrapper]_svg]:h-5 [&_[cmdk-input-wrapper]_svg]:w-5 [&_[cmdk-input]]:h-12 [&_[cmdk-item]]:px-2 [&_[cmdk-item]]:py-3 [&_[cmdk-item]_svg]:h-5 [&_[cmdk-item]_svg]:w-5">
          {children}
        </Command>
      </DialogContent>
    </Dialog>
  );
};

const CommandInput = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Input>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Input>
>(({ className, ...props }, ref) => (
  <div className="flex items-center border-b px-3" cmdk-input-wrapper="">
    <Search className="mr-2 h-4 w-4 shrink-0 opacity-50" />
    <CommandPrimitive.Input
      ref={ref}
      className={cn(
        'flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      {...props}
    />
  </div>
));
CommandInput.displayName = CommandPrimitive.Input.displayName;

const CommandList = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.List>
>(({ className, ...props }, ref) => (
  <CommandPrimitive.List
    ref={ref}
    className={cn('max-h-[300px] overflow-y-auto overflow-x-hidden', className)}
    {...props}
  />
));
CommandList.displayName = CommandPrimitive.List.displayName;

const CommandEmpty = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Empty>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Empty>
>((props, ref) => (
  <CommandPrimitive.Empty
    ref={ref}
    className="py-6 text-center text-sm"
    {...props}
  />
));
CommandEmpty.displayName = CommandPrimitive.Empty.displayName;

const CommandGroup = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Group>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Group>
>(({ className, ...props }, ref) => (
  <CommandPrimitive.Group
    ref={ref}
    className={cn(
      'overflow-hidden p-1 text-foreground [&_[cmdk-group-heading]]:px-2 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground',
      className
    )}
    {...props}
  />
));
CommandGroup.displayName = CommandPrimitive.Group.displayName;

const CommandSeparator = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Separator>
>(({ className, ...props }, ref) => (
  <CommandPrimitive.Separator
    ref={ref}
    className={cn('-mx-1 h-px bg-border', className)}
    {...props}
  />
));
CommandSeparator.displayName = CommandPrimitive.Separator.displayName;

const CommandItem = React.forwardRef<
  React.ElementRef<typeof CommandPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof CommandPrimitive.Item>
>(({ className, ...props }, ref) => (
  <CommandPrimitive.Item
    ref={ref}
    className={cn(
      'relative flex cursor-default select-none items-center rounded-sm px-2 py-1.5 text-sm outline-none aria-selected:bg-accent aria-selected:text-accent-foreground data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
      className
    )}
    {...props}
  />
));
CommandItem.displayName = CommandPrimitive.Item.displayName;

const CommandShortcut = ({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) => {
  return (
    <span
      className={cn(
        'ml-auto text-xs tracking-widest text-muted-foreground',
        className
      )}
      {...props}
    />
  );
};
CommandShortcut.displayName = 'CommandShortcut';

// Custom Command Components

// Command Menu
interface CommandMenuProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  placeholder?: string;
  children?: React.ReactNode;
}

export function CommandMenu({
  open,
  onOpenChange,
  placeholder = 'Type a command or search...',
  children
}: CommandMenuProps) {
  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder={placeholder} />
      <CommandList>
        {children || (
          <>
            <CommandEmpty>No results found.</CommandEmpty>
            <CommandGroup heading="Suggestions">
              <CommandItem>
                <Home className="mr-2 h-4 w-4" />
                <span>Home</span>
              </CommandItem>
              <CommandItem>
                <Settings className="mr-2 h-4 w-4" />
                <span>Settings</span>
              </CommandItem>
              <CommandItem>
                <User className="mr-2 h-4 w-4" />
                <span>Profile</span>
              </CommandItem>
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}

// Command Palette
interface CommandPaletteProps {
  commands: Array<{
    id: string;
    label: string;
    icon?: React.ElementType;
    shortcut?: string;
    onSelect: () => void;
    group?: string;
  }>;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  placeholder?: string;
}

export function CommandPalette({
  commands,
  open,
  onOpenChange,
  placeholder = 'Type a command or search...'
}: CommandPaletteProps) {
  const groups = React.useMemo(() => {
    const grouped: Record<string, typeof commands> = {};
    commands.forEach(command => {
      const group = command.group || 'Commands';
      if (!grouped[group]) {
        grouped[group] = [];
      }
      grouped[group].push(command);
    });
    return grouped;
  }, [commands]);

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder={placeholder} />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        {Object.entries(groups).map(([group, items]) => (
          <CommandGroup key={group} heading={group}>
            {items.map(item => {
              const Icon = item.icon;
              return (
                <CommandItem
                  key={item.id}
                  onSelect={() => {
                    item.onSelect();
                    onOpenChange?.(false);
                  }}
                >
                  {Icon && <Icon className="mr-2 h-4 w-4" />}
                  <span>{item.label}</span>
                  {item.shortcut && (
                    <CommandShortcut>{item.shortcut}</CommandShortcut>
                  )}
                </CommandItem>
              );
            })}
          </CommandGroup>
        ))}
      </CommandList>
    </CommandDialog>
  );
}

// Search Command
interface SearchCommandProps {
  data: Array<{
    id: string;
    title: string;
    description?: string;
    category?: string;
    icon?: React.ElementType;
  }>;
  onSelect?: (item: any) => void;
  placeholder?: string;
  className?: string;
}

export function SearchCommand({
  data,
  onSelect,
  placeholder = 'Search...',
  className
}: SearchCommandProps) {
  const [search, setSearch] = React.useState('');

  const filtered = React.useMemo(() => {
    if (!search) return data;
    
    return data.filter(item => 
      item.title.toLowerCase().includes(search.toLowerCase()) ||
      item.description?.toLowerCase().includes(search.toLowerCase()) ||
      item.category?.toLowerCase().includes(search.toLowerCase())
    );
  }, [data, search]);

  const categories = React.useMemo(() => {
    const cats = new Set(filtered.map(item => item.category || 'Other'));
    return Array.from(cats);
  }, [filtered]);

  return (
    <Command className={cn('rounded-lg border shadow-md', className)}>
      <CommandInput 
        placeholder={placeholder}
        value={search}
        onValueChange={setSearch}
      />
      <CommandList>
        {filtered.length === 0 ? (
          <CommandEmpty>No results found.</CommandEmpty>
        ) : (
          categories.map(category => (
            <CommandGroup key={category} heading={category}>
              {filtered
                .filter(item => (item.category || 'Other') === category)
                .map(item => {
                  const Icon = item.icon;
                  return (
                    <CommandItem
                      key={item.id}
                      onSelect={() => onSelect?.(item)}
                    >
                      {Icon && <Icon className="mr-2 h-4 w-4" />}
                      <div className="flex flex-col">
                        <span>{item.title}</span>
                        {item.description && (
                          <span className="text-xs text-muted-foreground">
                            {item.description}
                          </span>
                        )}
                      </div>
                    </CommandItem>
                  );
                })}
            </CommandGroup>
          ))
        )}
      </CommandList>
    </Command>
  );
}

// File Explorer Command
interface FileExplorerCommandProps {
  files: Array<{
    id: string;
    name: string;
    type: 'file' | 'folder';
    modified?: Date;
    size?: number;
  }>;
  onSelect?: (file: any) => void;
  className?: string;
}

export function FileExplorerCommand({
  files,
  onSelect,
  className
}: FileExplorerCommandProps) {
  const folders = files.filter(f => f.type === 'folder');
  const fileItems = files.filter(f => f.type === 'file');

  return (
    <Command className={cn('rounded-lg border', className)}>
      <CommandInput placeholder="Search files..." />
      <CommandList>
        <CommandEmpty>No files found.</CommandEmpty>
        {folders.length > 0 && (
          <CommandGroup heading="Folders">
            {folders.map(folder => (
              <CommandItem
                key={folder.id}
                onSelect={() => onSelect?.(folder)}
              >
                <Folder className="mr-2 h-4 w-4" />
                <span>{folder.name}</span>
                <ChevronRight className="ml-auto h-4 w-4" />
              </CommandItem>
            ))}
          </CommandGroup>
        )}
        {fileItems.length > 0 && (
          <CommandGroup heading="Files">
            {fileItems.map(file => (
              <CommandItem
                key={file.id}
                onSelect={() => onSelect?.(file)}
              >
                <File className="mr-2 h-4 w-4" />
                <div className="flex flex-1 items-center justify-between">
                  <span>{file.name}</span>
                  {file.modified && (
                    <span className="text-xs text-muted-foreground">
                      {file.modified.toLocaleDateString()}
                    </span>
                  )}
                </div>
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </CommandList>
    </Command>
  );
}

// Recent Command
interface RecentCommandProps {
  items: Array<{
    id: string;
    title: string;
    icon?: React.ElementType;
    timestamp?: Date;
    starred?: boolean;
  }>;
  onSelect?: (item: any) => void;
  onStar?: (item: any) => void;
  className?: string;
}

export function RecentCommand({
  items,
  onSelect,
  onStar,
  className
}: RecentCommandProps) {
  const starred = items.filter(item => item.starred);
  const recent = items.filter(item => !item.starred);

  return (
    <Command className={cn('rounded-lg border', className)}>
      <CommandInput placeholder="Search recent items..." />
      <CommandList>
        <CommandEmpty>No recent items found.</CommandEmpty>
        {starred.length > 0 && (
          <CommandGroup heading="Starred">
            {starred.map(item => {
              const Icon = item.icon || File;
              return (
                <CommandItem
                  key={item.id}
                  onSelect={() => onSelect?.(item)}
                >
                  <Icon className="mr-2 h-4 w-4" />
                  <span className="flex-1">{item.title}</span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6"
                    onClick={(e) => {
                      e.stopPropagation();
                      onStar?.(item);
                    }}
                  >
                    <Star className="h-3 w-3 fill-current" />
                  </Button>
                </CommandItem>
              );
            })}
          </CommandGroup>
        )}
        {recent.length > 0 && (
          <CommandGroup heading="Recent">
            {recent.map(item => {
              const Icon = item.icon || Clock;
              return (
                <CommandItem
                  key={item.id}
                  onSelect={() => onSelect?.(item)}
                >
                  <Icon className="mr-2 h-4 w-4" />
                  <span className="flex-1">{item.title}</span>
                  {item.timestamp && (
                    <span className="text-xs text-muted-foreground">
                      {item.timestamp.toLocaleTimeString()}
                    </span>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 ml-2"
                    onClick={(e) => {
                      e.stopPropagation();
                      onStar?.(item);
                    }}
                  >
                    <Star className="h-3 w-3" />
                  </Button>
                </CommandItem>
              );
            })}
          </CommandGroup>
        )}
      </CommandList>
    </Command>
  );
}

// Loading Command
export function CommandLoading() {
  return (
    <Command>
      <CommandInput placeholder="Loading..." disabled />
      <CommandList>
        <div className="flex items-center justify-center py-6">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      </CommandList>
    </Command>
  );
}

export {
  Command,
  CommandDialog,
  CommandInput,
  CommandList,
  CommandEmpty,
  CommandGroup,
  CommandItem,
  CommandShortcut,
  CommandSeparator,
};