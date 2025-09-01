// components/history/screenshot-gallery.tsx
'use client';

import * as React from 'react';
import Image from 'next/image';
import { 
  Calendar,
  Clock,
  Monitor,
  Download,
  Trash2,
  Eye,
  EyeOff,
  Filter,
  Grid3x3,
  List,
  Maximize2,
  Search,
  Share2,
  Star,
  StarOff,
  Tag,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  X,
  Info,
  Copy,
  ExternalLink,
  MoreVertical,
  Image as ImageIcon,
  FileText,
  Sparkles,
  Lock,
  Unlock
} from 'lucide-react';
import { cn, formatDate, formatTimeAgo, formatBytes } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea, HorizontalScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/components/ui/toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

// Types
interface Screenshot {
  id: string;
  user_id: string;
  session_id?: string;
  url: string;
  thumbnail_url?: string;
  timestamp: string;
  application?: string;
  window_title?: string;
  productivity_score?: number;
  ai_analysis?: {
    description?: string;
    activities?: string[];
    productivity_level?: 'high' | 'medium' | 'low';
    suggestions?: string[];
  };
  tags?: string[];
  is_private?: boolean;
  is_favorite?: boolean;
  metadata?: {
    width?: number;
    height?: number;
    size?: number;
    format?: string;
  };
}

interface ScreenshotGalleryProps {
  screenshots?: Screenshot[];
  loading?: boolean;
  viewMode?: 'grid' | 'list' | 'timeline';
  onScreenshotClick?: (screenshot: Screenshot) => void;
  onScreenshotDelete?: (id: string) => void;
  onScreenshotDownload?: (screenshot: Screenshot) => void;
  onSelectionChange?: (selected: Screenshot[]) => void;
  className?: string;
}

export function ScreenshotGallery({
  screenshots = [],
  loading = false,
  viewMode: initialViewMode = 'grid',
  onScreenshotClick,
  onScreenshotDelete,
  onScreenshotDownload,
  onSelectionChange,
  className
}: ScreenshotGalleryProps) {
  const [viewMode, setViewMode] = React.useState(initialViewMode);
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = React.useState('');
  const [filterApplication, setFilterApplication] = React.useState<string>('all');
  const [filterPrivacy, setFilterPrivacy] = React.useState<string>('all');
  const [showFavoritesOnly, setShowFavoritesOnly] = React.useState(false);
  const [selectedScreenshot, setSelectedScreenshot] = React.useState<Screenshot | null>(null);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const [zoomLevel, setZoomLevel] = React.useState(100);

  // Get unique applications for filter
  const applications = React.useMemo(() => {
    const apps = new Set(screenshots.map(s => s.application).filter(Boolean));
    return Array.from(apps);
  }, [screenshots]);

  // Filter screenshots
  const filteredScreenshots = React.useMemo(() => {
    let filtered = screenshots;

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(s =>
        s.window_title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.application?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.tags?.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())) ||
        s.ai_analysis?.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Application filter
    if (filterApplication !== 'all') {
      filtered = filtered.filter(s => s.application === filterApplication);
    }

    // Privacy filter
    if (filterPrivacy === 'private') {
      filtered = filtered.filter(s => s.is_private);
    } else if (filterPrivacy === 'public') {
      filtered = filtered.filter(s => !s.is_private);
    }

    // Favorites filter
    if (showFavoritesOnly) {
      filtered = filtered.filter(s => s.is_favorite);
    }

    return filtered;
  }, [screenshots, searchQuery, filterApplication, filterPrivacy, showFavoritesOnly]);

  // Group screenshots by date for timeline view
  const groupedScreenshots = React.useMemo(() => {
    const groups: Record<string, Screenshot[]> = {};
    
    filteredScreenshots.forEach(screenshot => {
      const date = new Date(screenshot.timestamp).toLocaleDateString();
      if (!groups[date]) {
        groups[date] = [];
      }
      groups[date].push(screenshot);
    });

    return groups;
  }, [filteredScreenshots]);

  const handleSelectAll = () => {
    if (selectedIds.size === filteredScreenshots.length) {
      setSelectedIds(new Set());
      onSelectionChange?.([]);
    } else {
      const allIds = new Set(filteredScreenshots.map(s => s.id));
      setSelectedIds(allIds);
      onSelectionChange?.(filteredScreenshots);
    }
  };

  const handleSelectScreenshot = (screenshot: Screenshot) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(screenshot.id)) {
      newSelected.delete(screenshot.id);
    } else {
      newSelected.add(screenshot.id);
    }
    setSelectedIds(newSelected);
    onSelectionChange?.(screenshots.filter(s => newSelected.has(s.id)));
  };

  const handleBulkAction = (action: string) => {
    const selectedScreenshots = screenshots.filter(s => selectedIds.has(s.id));
    
    switch (action) {
      case 'download':
        selectedScreenshots.forEach(s => onScreenshotDownload?.(s));
        toast.success(`Downloaded ${selectedScreenshots.length} screenshots`);
        break;
      case 'delete':
        selectedScreenshots.forEach(s => onScreenshotDelete?.(s.id));
        toast.success(`Deleted ${selectedScreenshots.length} screenshots`);
        setSelectedIds(new Set());
        break;
      case 'share':
        // Implement share functionality
        toast.info('Share functionality coming soon');
        break;
    }
  };

  const openLightbox = (screenshot: Screenshot) => {
    setSelectedScreenshot(screenshot);
    setIsFullscreen(true);
  };

  const navigateScreenshot = (direction: 'prev' | 'next') => {
    if (!selectedScreenshot) return;
    
    const currentIndex = filteredScreenshots.findIndex(s => s.id === selectedScreenshot.id);
    const newIndex = direction === 'next' 
      ? (currentIndex + 1) % filteredScreenshots.length
      : (currentIndex - 1 + filteredScreenshots.length) % filteredScreenshots.length;
    
    setSelectedScreenshot(filteredScreenshots[newIndex]);
  };

  if (loading) {
    return <GallerySkeleton viewMode={viewMode} />;
  }

  if (screenshots.length === 0) {
    return <EmptyGallery />;
  }

  return (
    <div className={cn('space-y-4', className)}>
      {/* Toolbar */}
      <div className="space-y-4">
        {/* Search and Filters */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-1 items-center gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search screenshots..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
              />
            </div>
            <Select value={filterApplication} onValueChange={setFilterApplication}>
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="All Apps" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Apps</SelectItem>
                {applications.map(app => (
                  <SelectItem key={app} value={app!}>
                    {app}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterPrivacy} onValueChange={setFilterPrivacy}>
              <SelectTrigger className="w-[120px]">
                <SelectValue placeholder="All" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="private">Private</SelectItem>
                <SelectItem value="public">Public</SelectItem>
              </SelectContent>
            </Select>
            <Button
              variant={showFavoritesOnly ? 'default' : 'outline'}
              size="icon"
              onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
            >
              <Star className={cn('h-4 w-4', showFavoritesOnly && 'fill-current')} />
            </Button>
          </div>
          
          {/* View Mode Toggle */}
          <div className="flex items-center gap-2">
            <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as any)}>
              <TabsList>
                <TabsTrigger value="grid">
                  <Grid3x3 className="h-4 w-4" />
                </TabsTrigger>
                <TabsTrigger value="list">
                  <List className="h-4 w-4" />
                </TabsTrigger>
                <TabsTrigger value="timeline">
                  <Clock className="h-4 w-4" />
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>

        {/* Selection Actions */}
        {selectedIds.size > 0 && (
          <div className="flex items-center justify-between rounded-lg border bg-muted/50 p-2">
            <div className="flex items-center gap-2">
              <Checkbox
                checked={selectedIds.size === filteredScreenshots.length}
                indeterminate={selectedIds.size > 0 && selectedIds.size < filteredScreenshots.length}
                onCheckedChange={handleSelectAll}
              />
              <span className="text-sm font-medium">
                {selectedIds.size} selected
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleBulkAction('download')}
              >
                <Download className="mr-2 h-4 w-4" />
                Download
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleBulkAction('share')}
              >
                <Share2 className="mr-2 h-4 w-4" />
                Share
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleBulkAction('delete')}
                className="text-destructive"
              >
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Gallery Views */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredScreenshots.map((screenshot) => (
            <ScreenshotCard
              key={screenshot.id}
              screenshot={screenshot}
              selected={selectedIds.has(screenshot.id)}
              onSelect={() => handleSelectScreenshot(screenshot)}
              onClick={() => openLightbox(screenshot)}
              onDelete={() => onScreenshotDelete?.(screenshot.id)}
              onDownload={() => onScreenshotDownload?.(screenshot)}
            />
          ))}
        </div>
      )}

      {viewMode === 'list' && (
        <div className="space-y-2">
          {filteredScreenshots.map((screenshot) => (
            <ScreenshotListItem
              key={screenshot.id}
              screenshot={screenshot}
              selected={selectedIds.has(screenshot.id)}
              onSelect={() => handleSelectScreenshot(screenshot)}
              onClick={() => openLightbox(screenshot)}
              onDelete={() => onScreenshotDelete?.(screenshot.id)}
              onDownload={() => onScreenshotDownload?.(screenshot)}
            />
          ))}
        </div>
      )}

      {viewMode === 'timeline' && (
        <ScrollArea className="h-[600px]">
          <div className="space-y-6">
            {Object.entries(groupedScreenshots).map(([date, screenshots]) => (
              <div key={date} className="space-y-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <h3 className="text-sm font-medium text-muted-foreground">
                    {formatDate(date, { relative: true })}
                  </h3>
                  <Separator className="flex-1" />
                </div>
                <HorizontalScrollArea showGradient>
                  {screenshots.map((screenshot) => (
                    <ScreenshotCard
                      key={screenshot.id}
                      screenshot={screenshot}
                      selected={selectedIds.has(screenshot.id)}
                      onSelect={() => handleSelectScreenshot(screenshot)}
                      onClick={() => openLightbox(screenshot)}
                      onDelete={() => onScreenshotDelete?.(screenshot.id)}
                      onDownload={() => onScreenshotDownload?.(screenshot)}
                      className="w-48 flex-shrink-0"
                    />
                  ))}
                </HorizontalScrollArea>
              </div>
            ))}
          </div>
        </ScrollArea>
      )}

      {/* Lightbox */}
      <ScreenshotLightbox
        screenshot={selectedScreenshot}
        open={isFullscreen}
        onOpenChange={setIsFullscreen}
        onNavigate={navigateScreenshot}
        zoomLevel={zoomLevel}
        onZoomChange={setZoomLevel}
      />
    </div>
  );
}

// Screenshot Card Component
interface ScreenshotCardProps {
  screenshot: Screenshot;
  selected?: boolean;
  onSelect?: () => void;
  onClick?: () => void;
  onDelete?: () => void;
  onDownload?: () => void;
  className?: string;
}

function ScreenshotCard({
  screenshot,
  selected,
  onSelect,
  onClick,
  onDelete,
  onDownload,
  className
}: ScreenshotCardProps) {
  const [imageError, setImageError] = React.useState(false);

  return (
    <Card className={cn(
      'group relative overflow-hidden cursor-pointer transition-all hover:shadow-lg',
      selected && 'ring-2 ring-primary',
      className
    )}>
      <div className="aspect-video relative bg-muted">
        {!imageError ? (
          <Image
            src={screenshot.thumbnail_url || screenshot.url}
            alt={screenshot.window_title || 'Screenshot'}
            fill
            className="object-cover"
            onClick={onClick}
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <ImageIcon className="h-8 w-8 text-muted-foreground" />
          </div>
        )}
        
        {/* Privacy Indicator */}
        {screenshot.is_private && (
          <div className="absolute top-2 left-2">
            <Badge variant="secondary" className="bg-black/50 text-white">
              <Lock className="h-3 w-3 mr-1" />
              Private
            </Badge>
          </div>
        )}

        {/* Selection Checkbox */}
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <Checkbox
            checked={selected}
            onCheckedChange={onSelect}
            onClick={(e) => e.stopPropagation()}
            className="bg-white"
          />
        </div>

        {/* Actions */}
        <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
          <DropdownMenu>
            <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
              <Button variant="secondary" size="icon" className="h-8 w-8 bg-black/50">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => onClick?.()}>
                <Eye className="mr-2 h-4 w-4" />
                View
              </DropdownMenuItem>
              <DropdownMenuItem onClick={onDownload}>
                <Download className="mr-2 h-4 w-4" />
                Download
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onDelete} className="text-destructive">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Favorite Button */}
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-2 left-2 h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
          onClick={(e) => {
            e.stopPropagation();
            // Toggle favorite
          }}
        >
          {screenshot.is_favorite ? (
            <Star className="h-4 w-4 fill-current text-yellow-500" />
          ) : (
            <StarOff className="h-4 w-4" />
          )}
        </Button>
      </div>

      <CardContent className="p-3 space-y-1">
        <div className="flex items-center justify-between">
          <p className="text-xs font-medium truncate">
            {screenshot.application || 'Unknown App'}
          </p>
          <p className="text-xs text-muted-foreground">
            {formatTimeAgo(screenshot.timestamp)}
          </p>
        </div>
        {screenshot.window_title && (
          <p className="text-xs text-muted-foreground truncate">
            {screenshot.window_title}
          </p>
        )}
        {screenshot.tags && screenshot.tags.length > 0 && (
          <div className="flex gap-1 pt-1">
            {screenshot.tags.slice(0, 2).map((tag, index) => (
              <Badge key={index} variant="outline" className="text-xs px-1 py-0">
                {tag}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Screenshot List Item Component
function ScreenshotListItem({
  screenshot,
  selected,
  onSelect,
  onClick,
  onDelete,
  onDownload
}: ScreenshotCardProps) {
  const [imageError, setImageError] = React.useState(false);

  return (
    <Card className={cn(
      'transition-colors hover:bg-accent/50',
      selected && 'ring-2 ring-primary'
    )}>
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          <Checkbox
            checked={selected}
            onCheckedChange={onSelect}
          />
          
          <div className="relative h-20 w-32 flex-shrink-0 bg-muted rounded overflow-hidden">
            {!imageError ? (
              <Image
                src={screenshot.thumbnail_url || screenshot.url}
                alt={screenshot.window_title || 'Screenshot'}
                fill
                className="object-cover cursor-pointer"
                onClick={onClick}
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="flex items-center justify-center h-full">
                <ImageIcon className="h-6 w-6 text-muted-foreground" />
              </div>
            )}
          </div>

          <div className="flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <p className="font-medium text-sm">
                {screenshot.application || 'Unknown App'}
              </p>
              {screenshot.is_private && (
                <Badge variant="outline" className="text-xs">
                  <Lock className="h-3 w-3 mr-1" />
                  Private
                </Badge>
              )}
              {screenshot.is_favorite && (
                <Star className="h-3 w-3 fill-current text-yellow-500" />
              )}
            </div>
            {screenshot.window_title && (
              <p className="text-sm text-muted-foreground">
                {screenshot.window_title}
              </p>
            )}
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <span>{formatDate(screenshot.timestamp, { time: true })}</span>
              {screenshot.metadata?.size && (
                <span>{formatBytes(screenshot.metadata.size)}</span>
              )}
              {screenshot.metadata?.width && screenshot.metadata?.height && (
                <span>{screenshot.metadata.width}x{screenshot.metadata.height}</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" onClick={onClick}>
              <Eye className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={onDownload}>
              <Download className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" onClick={onDelete}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Screenshot Lightbox
interface ScreenshotLightboxProps {
  screenshot: Screenshot | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate: (direction: 'prev' | 'next') => void;
  zoomLevel: number;
  onZoomChange: (level: number) => void;
}

function ScreenshotLightbox({
  screenshot,
  open,
  onOpenChange,
  onNavigate,
  zoomLevel,
  onZoomChange
}: ScreenshotLightboxProps) {
  if (!screenshot) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[90vw] max-h-[90vh] p-0">
        <div className="relative h-full">
          {/* Header */}
          <div className="absolute top-0 left-0 right-0 z-10 bg-gradient-to-b from-black/50 to-transparent p-4">
            <div className="flex items-center justify-between text-white">
              <div>
                <h3 className="font-semibold">{screenshot.application}</h3>
                <p className="text-sm opacity-90">
                  {formatDate(screenshot.timestamp, { time: true })}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onZoomChange(Math.max(50, zoomLevel - 25))}
                  className="text-white hover:bg-white/20"
                >
                  <ZoomOut className="h-4 w-4" />
                </Button>
                <span className="text-sm min-w-[50px] text-center">
                  {zoomLevel}%
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onZoomChange(Math.min(200, zoomLevel + 25))}
                  className="text-white hover:bg-white/20"
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => onOpenChange(false)}
                  className="text-white hover:bg-white/20"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>

          {/* Image */}
          <div className="relative h-[70vh] flex items-center justify-center bg-black">
            <Image
              src={screenshot.url}
              alt={screenshot.window_title || 'Screenshot'}
              width={screenshot.metadata?.width || 1920}
              height={screenshot.metadata?.height || 1080}
              style={{ transform: `scale(${zoomLevel / 100})` }}
              className="max-w-full max-h-full object-contain transition-transform"
            />
          </div>

          {/* Navigation */}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onNavigate('prev')}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-white hover:bg-white/20"
          >
            <ChevronLeft className="h-6 w-6" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onNavigate('next')}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white hover:bg-white/20"
          >
            <ChevronRight className="h-6 w-6" />
          </Button>

          {/* Footer with AI Analysis */}
          {screenshot.ai_analysis && (
            <div className="p-4 border-t">
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <span className="text-sm font-medium">AI Analysis</span>
                </div>
                {screenshot.ai_analysis.description && (
                  <p className="text-sm text-muted-foreground">
                    {screenshot.ai_analysis.description}
                  </p>
                )}
                {screenshot.ai_analysis.activities && (
                  <div className="flex flex-wrap gap-1">
                    {screenshot.ai_analysis.activities.map((activity, index) => (
                      <Badge key={index} variant="secondary">
                        {activity}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

// Empty State
function EmptyGallery() {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center">
      <div className="rounded-full bg-muted p-6 mb-4">
        <ImageIcon className="h-12 w-12 text-muted-foreground" />
      </div>
      <h3 className="text-lg font-semibold mb-2">No Screenshots Yet</h3>
      <p className="text-sm text-muted-foreground max-w-sm">
        Screenshots will appear here when you start tracking your work.
      </p>
    </div>
  );
}

// Loading Skeleton
function GallerySkeleton({ viewMode }: { viewMode: string }) {
  if (viewMode === 'grid') {
    return (
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
        {Array.from({ length: 10 }).map((_, i) => (
          <Skeleton key={i} className="aspect-video rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <Skeleton key={i} className="h-24 w-full" />
      ))}
    </div>
  );
}