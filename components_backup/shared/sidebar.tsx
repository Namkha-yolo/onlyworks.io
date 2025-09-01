// components/shared/sidebar.tsx
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Home, 
  Activity, 
  CheckSquare, 
  BarChart3, 
  Clock, 
  Settings,
  Users,
  FileText,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  Zap,
  Target,
  TrendingUp,
  Calendar,
  Inbox,
  Archive,
  Star,
  Tag,
  Filter,
  Plus,
  Search,
  Bell,
  Sparkles,
  Cpu,
  Shield,
  CreditCard,
  LogOut,
  Menu,
  X,
  MoreHorizontal,
  FolderOpen,
  Play,
  Pause,
  Square
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { useUser } from '@/lib/hooks/use-user';
import { useSubscription } from '@/lib/hooks/use-subscription';
import { useRecording } from '@/lib/hooks/use-recording';

interface SidebarProps {
  className?: string;
  collapsible?: boolean;
  defaultCollapsed?: boolean;
}

const mainNavigation = [
  { name: 'Dashboard', href: '/dashboard', icon: Home, badge: null },
  { name: 'Tracker', href: '/tracker', icon: Activity, badge: 'live' },
  { name: 'Tasks', href: '/tasks', icon: CheckSquare, badge: '5' },
  { name: 'Reports', href: '/reports', icon: BarChart3, badge: null },
  { name: 'History', href: '/history', icon: Clock, badge: null },
];

const secondaryNavigation = [
  { name: 'Analytics', href: '/analytics', icon: TrendingUp },
  { name: 'Calendar', href: '/calendar', icon: Calendar },
  { name: 'Projects', href: '/projects', icon: FolderOpen },
  { name: 'Team', href: '/team', icon: Users },
  { name: 'Documents', href: '/documents', icon: FileText },
];

const bottomNavigation = [
  { name: 'Settings', href: '/settings', icon: Settings },
  { name: 'Help & Support', href: '/help', icon: HelpCircle },
];

const quickActions = [
  { name: 'Start Recording', icon: Play, action: 'start-recording' },
  { name: 'Create Task', icon: Plus, action: 'create-task' },
  { name: 'View Report', icon: FileText, action: 'view-report' },
];

const recentProjects = [
  { id: '1', name: 'Website Redesign', color: 'bg-blue-500' },
  { id: '2', name: 'Mobile App', color: 'bg-green-500' },
  { id: '3', name: 'API Development', color: 'bg-purple-500' },
];

export function Sidebar({ 
  className, 
  collapsible = true, 
  defaultCollapsed = false 
}: SidebarProps) {
  const pathname = usePathname();
  const { user } = useUser();
  const { subscription, usage } = useSubscription();
  const { isRecording, startRecording, stopRecording } = useRecording();
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  // Load collapsed state from localStorage
  useEffect(() => {
    const savedState = localStorage.getItem('sidebar-collapsed');
    if (savedState !== null) {
      setCollapsed(savedState === 'true');
    }
  }, []);

  // Save collapsed state to localStorage
  useEffect(() => {
    localStorage.setItem('sidebar-collapsed', collapsed.toString());
  }, [collapsed]);

  const handleQuickAction = (action: string) => {
    switch (action) {
      case 'start-recording':
        if (isRecording) {
          stopRecording();
        } else {
          startRecording();
        }
        break;
      case 'create-task':
        // Open task creation modal
        break;
      case 'view-report':
        // Navigate to reports
        break;
    }
  };

  const isProUser = subscription?.plan === 'pro' || subscription?.plan === 'enterprise';
  const usagePercentage = usage?.percentage || 0;

  const SidebarContent = () => (
    <>
      {/* Logo */}
      <div className="flex h-16 items-center justify-between px-4 border-b">
        {!collapsed && (
          <Link href="/" className="flex items-center space-x-2">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center">
              <Zap className="h-5 w-5 text-white" />
            </div>
            <span className="text-xl font-bold">OnlyWorks</span>
          </Link>
        )}
        {collapsed && (
          <div className="h-8 w-8 mx-auto rounded-lg bg-gradient-to-br from-blue-600 to-purple-600 flex items-center justify-center">
            <Zap className="h-5 w-5 text-white" />
          </div>
        )}
        {collapsible && !collapsed && (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setCollapsed(!collapsed)}
            className="hidden lg:flex"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        )}
      </div>

      <ScrollArea className="flex-1">
        <div className="space-y-4 py-4">
          {/* Search */}
          {!collapsed && (
            <div className="px-3">
              <div className="relative">
                <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
          )}

          {/* Recording Status */}
          {isRecording && (
            <div className="px-3">
              <div className={cn(
                "rounded-lg bg-red-500/10 border border-red-500/20 p-3",
                collapsed && "p-2"
              )}>
                {!collapsed ? (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse" />
                      <span className="text-sm font-medium text-red-500">Recording</span>
                    </div>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => stopRecording()}
                      className="h-7 px-2"
                    >
                      <Square className="h-3 w-3" />
                    </Button>
                  </div>
                ) : (
                  <div className="h-2 w-2 rounded-full bg-red-500 animate-pulse mx-auto" />
                )}
              </div>
            </div>
          )}

          {/* Quick Actions */}
          {!collapsed && (
            <div className="px-3">
              <div className="text-xs font-semibold text-muted-foreground mb-2">
                Quick Actions
              </div>
              <div className="space-y-1">
                {quickActions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <Button
                      key={action.name}
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start"
                      onClick={() => handleQuickAction(action.action)}
                    >
                      <Icon className="mr-2 h-4 w-4" />
                      {action.name}
                    </Button>
                  );
                })}
              </div>
            </div>
          )}

          <Separator />

          {/* Main Navigation */}
          <div className="px-3">
            {!collapsed && (
              <div className="text-xs font-semibold text-muted-foreground mb-2">
                Navigation
              </div>
            )}
            <nav className="space-y-1">
              {mainNavigation.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                
                if (collapsed) {
                  return (
                    <TooltipProvider key={item.name}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Link
                            href={item.href}
                            className={cn(
                              "flex items-center justify-center p-2 rounded-md transition-colors relative",
                              isActive
                                ? "bg-primary/10 text-primary"
                                : "text-muted-foreground hover:text-foreground hover:bg-accent"
                            )}
                          >
                            <Icon className="h-5 w-5" />
                            {item.badge && (
                              <Badge 
                                variant={item.badge === 'live' ? 'destructive' : 'secondary'}
                                className="absolute -top-1 -right-1 h-4 px-1 text-[10px]"
                              >
                                {item.badge === 'live' ? '•' : item.badge}
                              </Badge>
                            )}
                          </Link>
                        </TooltipTrigger>
                        <TooltipContent side="right">
                          {item.name}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  );
                }
                
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={cn(
                      "flex items-center justify-between px-2 py-1.5 rounded-md text-sm transition-colors",
                      isActive
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent"
                    )}
                  >
                    <div className="flex items-center">
                      <Icon className="mr-3 h-4 w-4" />
                      <span>{item.name}</span>
                    </div>
                    {item.badge && (
                      <Badge 
                        variant={item.badge === 'live' ? 'destructive' : 'secondary'}
                        className="h-5"
                      >
                        {item.badge}
                      </Badge>
                    )}
                  </Link>
                );
              })}
            </nav>
          </div>

          <Separator />

          {/* Secondary Navigation */}
          <div className="px-3">
            {!collapsed && (
              <div className="text-xs font-semibold text-muted-foreground mb-2">
                Workspace
              </div>
            )}
            <nav className="space-y-1">
              {secondaryNavigation.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                
                if (collapsed) {
                  return (
                    <TooltipProvider key={item.name}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Link
                            href={item.href}
                            className={cn(
                              "flex items-center justify-center p-2 rounded-md transition-colors",
                              isActive
                                ? "bg-primary/10 text-primary"
                                : "text-muted-foreground hover:text-foreground hover:bg-accent"
                            )}
                          >
                            <Icon className="h-5 w-5" />
                          </Link>
                        </TooltipTrigger>
                        <TooltipContent side="right">
                          {item.name}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  );
                }
                
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={cn(
                      "flex items-center px-2 py-1.5 rounded-md text-sm transition-colors",
                      isActive
                        ? "bg-primary/10 text-primary"
                        : "text-muted-foreground hover:text-foreground hover:bg-accent"
                    )}
                  >
                    <Icon className="mr-3 h-4 w-4" />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Recent Projects */}
          {!collapsed && (
            <>
              <Separator />
              <div className="px-3">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs font-semibold text-muted-foreground">
                    Recent Projects
                  </div>
                  <Button variant="ghost" size="icon" className="h-6 w-6">
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
                <div className="space-y-1">
                  {recentProjects.map((project) => (
                    <Link
                      key={project.id}
                      href={`/projects/${project.id}`}
                      className="flex items-center px-2 py-1.5 rounded-md text-sm text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                    >
                      <div className={cn("h-2 w-2 rounded-full mr-3", project.color)} />
                      <span className="truncate">{project.name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </ScrollArea>

      {/* Bottom Section */}
      <div className="border-t">
        {/* Usage Stats */}
        {!collapsed && (
          <div className="p-3">
            <div className="rounded-lg bg-muted/50 p-3">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-medium">Monthly Usage</span>
                <span className="text-xs text-muted-foreground">
                  {usagePercentage}%
                </span>
              </div>
              <Progress value={usagePercentage} className="h-1.5" />
              {!isProUser && usagePercentage > 80 && (
                <Link href="/settings/subscription">
                  <Button size="sm" variant="secondary" className="w-full mt-2">
                    <Sparkles className="mr-2 h-3 w-3" />
                    Upgrade to Pro
                  </Button>
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Bottom Navigation */}
        <div className="p-3 space-y-1">
          {bottomNavigation.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            
            if (collapsed) {
              return (
                <TooltipProvider key={item.name}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Link
                        href={item.href}
                        className={cn(
                          "flex items-center justify-center p-2 rounded-md transition-colors",
                          isActive
                            ? "bg-primary/10 text-primary"
                            : "text-muted-foreground hover:text-foreground hover:bg-accent"
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent side="right">
                      {item.name}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              );
            }
            
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  "flex items-center px-2 py-1.5 rounded-md text-sm transition-colors",
                  isActive
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent"
                )}
              >
                <Icon className="mr-3 h-4 w-4" />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </div>

        {/* Collapse Toggle */}
        {collapsible && collapsed && (
          <div className="p-3 border-t">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setCollapsed(false)}
              className="w-full"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className={cn(
        "hidden lg:flex flex-col fixed inset-y-0 z-40 border-r bg-background transition-all duration-300",
        collapsed ? "w-16" : "w-64",
        className
      )}>
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar Toggle */}
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden fixed top-4 left-4 z-50"
        onClick={() => setMobileOpen(!mobileOpen)}
      >
        {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <div 
          className="lg:hidden fixed inset-0 z-40 bg-black/50"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Mobile Sidebar */}
      <aside className={cn(
        "lg:hidden fixed inset-y-0 left-0 z-50 flex flex-col w-64 bg-background border-r transform transition-transform duration-300",
        mobileOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <SidebarContent />
      </aside>
    </>
  );
}

// Sidebar with dynamic layout adjustment
export function SidebarLayout({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const savedState = localStorage.getItem('sidebar-collapsed');
    if (savedState !== null) {
      setCollapsed(savedState === 'true');
    }
  }, []);

  return (
    <div className="flex h-screen">
      <Sidebar />
      <main className={cn(
        "flex-1 transition-all duration-300",
        collapsed ? "lg:ml-16" : "lg:ml-64"
      )}>
        {children}
      </main>
    </div>
  );
}