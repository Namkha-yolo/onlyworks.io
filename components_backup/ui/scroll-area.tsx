// components/ui/scroll-area.tsx
'use client';

import * as React from 'react';
import * as ScrollAreaPrimitive from '@radix-ui/react-scroll-area';
import { cn } from '@/lib/utils';
import { ChevronUp, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';

const ScrollArea = React.forwardRef<
  React.ElementRef<typeof ScrollAreaPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.Root> & {
    orientation?: 'vertical' | 'horizontal' | 'both';
    showScrollButtons?: boolean;
  }
>(({ className, children, orientation = 'vertical', showScrollButtons = false, ...props }, ref) => {
  const viewportRef = React.useRef<HTMLDivElement>(null);
  const [canScrollUp, setCanScrollUp] = React.useState(false);
  const [canScrollDown, setCanScrollDown] = React.useState(false);

  const checkScrollability = React.useCallback(() => {
    if (!viewportRef.current) return;
    
    const { scrollTop, scrollHeight, clientHeight } = viewportRef.current;
    setCanScrollUp(scrollTop > 0);
    setCanScrollDown(scrollTop + clientHeight < scrollHeight - 1);
  }, []);

  React.useEffect(() => {
    checkScrollability();
    const viewport = viewportRef.current;
    if (viewport) {
      viewport.addEventListener('scroll', checkScrollability);
      window.addEventListener('resize', checkScrollability);
      
      // Check scrollability when content changes
      const observer = new MutationObserver(checkScrollability);
      observer.observe(viewport, { childList: true, subtree: true });
      
      return () => {
        viewport.removeEventListener('scroll', checkScrollability);
        window.removeEventListener('resize', checkScrollability);
        observer.disconnect();
      };
    }
  }, [checkScrollability]);

  const scrollToTop = () => {
    if (viewportRef.current) {
      viewportRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const scrollToBottom = () => {
    if (viewportRef.current) {
      viewportRef.current.scrollTo({ 
        top: viewportRef.current.scrollHeight, 
        behavior: 'smooth' 
      });
    }
  };

  return (
    <ScrollAreaPrimitive.Root
      ref={ref}
      className={cn('relative overflow-hidden', className)}
      {...props}
    >
      {showScrollButtons && canScrollUp && (
        <Button
          variant="secondary"
          size="icon"
          className="absolute top-2 right-2 z-10 h-6 w-6 rounded-full shadow-md"
          onClick={scrollToTop}
        >
          <ChevronUp className="h-3 w-3" />
        </Button>
      )}
      
      <ScrollAreaPrimitive.Viewport 
        ref={viewportRef}
        className="h-full w-full rounded-[inherit]"
      >
        {children}
      </ScrollAreaPrimitive.Viewport>
      
      {showScrollButtons && canScrollDown && (
        <Button
          variant="secondary"
          size="icon"
          className="absolute bottom-2 right-2 z-10 h-6 w-6 rounded-full shadow-md"
          onClick={scrollToBottom}
        >
          <ChevronDown className="h-3 w-3" />
        </Button>
      )}
      
      <ScrollBar orientation={orientation === 'both' ? 'vertical' : orientation} />
      {orientation === 'both' && <ScrollBar orientation="horizontal" />}
      <ScrollAreaPrimitive.Corner />
    </ScrollAreaPrimitive.Root>
  );
});
ScrollArea.displayName = ScrollAreaPrimitive.Root.displayName;

const ScrollBar = React.forwardRef<
  React.ElementRef<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>,
  React.ComponentPropsWithoutRef<typeof ScrollAreaPrimitive.ScrollAreaScrollbar>
>(({ className, orientation = 'vertical', ...props }, ref) => (
  <ScrollAreaPrimitive.ScrollAreaScrollbar
    ref={ref}
    orientation={orientation}
    className={cn(
      'flex touch-none select-none transition-colors',
      orientation === 'vertical' &&
        'h-full w-2.5 border-l border-l-transparent p-[1px]',
      orientation === 'horizontal' &&
        'h-2.5 flex-col border-t border-t-transparent p-[1px]',
      className
    )}
    {...props}
  >
    <ScrollAreaPrimitive.ScrollAreaThumb className="relative flex-1 rounded-full bg-border" />
  </ScrollAreaPrimitive.ScrollAreaScrollbar>
));
ScrollBar.displayName = ScrollAreaPrimitive.ScrollAreaScrollbar.displayName;

// Custom Scroll Area Components

// Horizontal Scroll Area
interface HorizontalScrollAreaProps {
  children: React.ReactNode;
  className?: string;
  showGradient?: boolean;
}

export function HorizontalScrollArea({ 
  children, 
  className,
  showGradient = true 
}: HorizontalScrollAreaProps) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [showLeftGradient, setShowLeftGradient] = React.useState(false);
  const [showRightGradient, setShowRightGradient] = React.useState(false);

  const checkScroll = React.useCallback(() => {
    if (!scrollRef.current) return;
    
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setShowLeftGradient(scrollLeft > 0);
    setShowRightGradient(scrollLeft + clientWidth < scrollWidth - 1);
  }, []);

  React.useEffect(() => {
    checkScroll();
    const element = scrollRef.current;
    if (element) {
      element.addEventListener('scroll', checkScroll);
      window.addEventListener('resize', checkScroll);
      
      return () => {
        element.removeEventListener('scroll', checkScroll);
        window.removeEventListener('resize', checkScroll);
      };
    }
  }, [checkScroll]);

  return (
    <div className={cn('relative', className)}>
      {showGradient && showLeftGradient && (
        <div className="pointer-events-none absolute left-0 top-0 z-10 h-full w-12 bg-gradient-to-r from-background to-transparent" />
      )}
      <div
        ref={scrollRef}
        className="overflow-x-auto scrollbar-none"
        onScroll={checkScroll}
      >
        <div className="inline-flex gap-4 p-1">
          {children}
        </div>
      </div>
      {showGradient && showRightGradient && (
        <div className="pointer-events-none absolute right-0 top-0 z-10 h-full w-12 bg-gradient-to-l from-background to-transparent" />
      )}
    </div>
  );
}

// Virtual Scroll Area (for large lists)
interface VirtualScrollAreaProps<T> {
  items: T[];
  itemHeight: number;
  renderItem: (item: T, index: number) => React.ReactNode;
  className?: string;
  overscan?: number;
}

export function VirtualScrollArea<T>({ 
  items, 
  itemHeight, 
  renderItem,
  className,
  overscan = 3 
}: VirtualScrollAreaProps<T>) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [scrollTop, setScrollTop] = React.useState(0);
  const [containerHeight, setContainerHeight] = React.useState(0);

  React.useEffect(() => {
    const handleResize = () => {
      if (scrollRef.current) {
        setContainerHeight(scrollRef.current.clientHeight);
      }
    };
    
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleScroll = () => {
    if (scrollRef.current) {
      setScrollTop(scrollRef.current.scrollTop);
    }
  };

  const startIndex = Math.max(0, Math.floor(scrollTop / itemHeight) - overscan);
  const endIndex = Math.min(
    items.length - 1,
    Math.ceil((scrollTop + containerHeight) / itemHeight) + overscan
  );

  const visibleItems = items.slice(startIndex, endIndex + 1);
  const totalHeight = items.length * itemHeight;
  const offsetY = startIndex * itemHeight;

  return (
    <div
      ref={scrollRef}
      className={cn('overflow-auto', className)}
      onScroll={handleScroll}
    >
      <div style={{ height: totalHeight, position: 'relative' }}>
        <div
          style={{
            transform: `translateY(${offsetY}px)`,
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
          }}
        >
          {visibleItems.map((item, index) => (
            <div
              key={startIndex + index}
              style={{ height: itemHeight }}
            >
              {renderItem(item, startIndex + index)}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Sticky Scroll Area
interface StickyScrollAreaProps {
  children: React.ReactNode;
  stickyHeader?: React.ReactNode;
  stickyFooter?: React.ReactNode;
  className?: string;
}

export function StickyScrollArea({ 
  children, 
  stickyHeader,
  stickyFooter,
  className 
}: StickyScrollAreaProps) {
  return (
    <div className={cn('flex h-full flex-col', className)}>
      {stickyHeader && (
        <div className="flex-shrink-0 border-b bg-background">
          {stickyHeader}
        </div>
      )}
      <ScrollArea className="flex-1">
        {children}
      </ScrollArea>
      {stickyFooter && (
        <div className="flex-shrink-0 border-t bg-background">
          {stickyFooter}
        </div>
      )}
    </div>
  );
}

// Auto Scroll Area
interface AutoScrollAreaProps {
  children: React.ReactNode;
  className?: string;
  autoScroll?: boolean;
  scrollBehavior?: 'smooth' | 'auto';
}

export function AutoScrollArea({ 
  children, 
  className,
  autoScroll = true,
  scrollBehavior = 'smooth'
}: AutoScrollAreaProps) {
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [userScrolled, setUserScrolled] = React.useState(false);

  React.useEffect(() => {
    if (autoScroll && !userScrolled && scrollRef.current) {
      const scrollElement = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollElement) {
        scrollElement.scrollTo({
          top: scrollElement.scrollHeight,
          behavior: scrollBehavior
        });
      }
    }
  }, [children, autoScroll, userScrolled, scrollBehavior]);

  const handleScroll = React.useCallback((e: Event) => {
    const target = e.target as HTMLElement;
    const isAtBottom = target.scrollHeight - target.scrollTop === target.clientHeight;
    setUserScrolled(!isAtBottom);
  }, []);

  React.useEffect(() => {
    const scrollElement = scrollRef.current?.querySelector('[data-radix-scroll-area-viewport]');
    if (scrollElement) {
      scrollElement.addEventListener('scroll', handleScroll);
      return () => scrollElement.removeEventListener('scroll', handleScroll);
    }
  }, [handleScroll]);

  return (
    <ScrollArea ref={scrollRef} className={className}>
      {children}
      {userScrolled && (
        <Button
          variant="secondary"
          size="sm"
          className="absolute bottom-4 right-4 rounded-full shadow-lg"
          onClick={() => {
            const scrollElement = scrollRef.current?.querySelector('[data-radix-scroll-area-viewport]');
            if (scrollElement) {
              scrollElement.scrollTo({
                top: scrollElement.scrollHeight,
                behavior: 'smooth'
              });
              setUserScrolled(false);
            }
          }}
        >
          <ChevronDown className="h-4 w-4" />
          New messages
        </Button>
      )}
    </ScrollArea>
  );
}

export { ScrollArea, ScrollBar };