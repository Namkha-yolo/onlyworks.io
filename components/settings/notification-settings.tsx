// components/settings/notification-settings.tsx
'use client';

import * as React from 'react';
import { 
  Bell,
  BellOff,
  Mail,
  MessageSquare,
  Smartphone,
  Monitor,
  Volume2,
  VolumeX,
  Clock,
  Calendar,
  TrendingUp,
  Target,
  Award,
  AlertCircle,
  Info,
  Check,
  X,
  ChevronRight,
  Settings,
  Loader2,
  Sun,
  Moon
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Slider } from '@/components/ui/slider';
import { toast } from '@/components/ui/use-toast';
import { cn } from '@/lib/utils';

interface NotificationChannel {
  id: string;
  name: string;
  icon: React.ReactNode;
  enabled: boolean;
  description: string;
}

interface NotificationType {
  id: string;
  category: string;
  name: string;
  description: string;
  email: boolean;
  push: boolean;
  inApp: boolean;
  sound: boolean;
}

interface QuietHours {
  enabled: boolean;
  startTime: string;
  endTime: string;
  days: string[];
}

export function NotificationSettings() {
  const [loading, setLoading] = React.useState(false);
  const [testingChannel, setTestingChannel] = React.useState<string | null>(null);
  
  const [channels, setChannels] = React.useState<NotificationChannel[]>([
    {
      id: 'email',
      name: 'Email',
      icon: <Mail className="h-4 w-4" />,
      enabled: true,
      description: 'Receive notifications via email'
    },
    {
      id: 'push',
      name: 'Push Notifications',
      icon: <Smartphone className="h-4 w-4" />,
      enabled: true,
      description: 'Browser and mobile push notifications'
    },
    {
      id: 'in-app',
      name: 'In-App',
      icon: <Monitor className="h-4 w-4" />,
      enabled: true,
      description: 'Notifications within the application'
    },
    {
      id: 'slack',
      name: 'Slack',
      icon: <MessageSquare className="h-4 w-4" />,
      enabled: false,
      description: 'Send notifications to Slack'
    }
  ]);

  const [notifications, setNotifications] = React.useState<NotificationType[]>([
    // Productivity
    {
      id: 'daily-summary',
      category: 'Productivity',
      name: 'Daily Summary',
      description: 'Your daily productivity report',
      email: true,
      push: false,
      inApp: true,
      sound: false
    },
    {
      id: 'goal-achieved',
      category: 'Productivity',
      name: 'Goal Achieved',
      description: 'When you reach your productivity goals',
      email: false,
      push: true,
      inApp: true,
      sound: true
    },
    {
      id: 'low-productivity',
      category: 'Productivity',
      name: 'Low Productivity Alert',
      description: 'Alert when productivity drops below threshold',
      email: false,
      push: true,
      inApp: true,
      sound: false
    },
    // Tasks
    {
      id: 'task-reminder',
      category: 'Tasks',
      name: 'Task Reminders',
      description: 'Reminders for upcoming tasks',
      email: false,
      push: true,
      inApp: true,
      sound: true
    },
    {
      id: 'task-overdue',
      category: 'Tasks',
      name: 'Overdue Tasks',
      description: 'Notifications for overdue tasks',
      email: true,
      push: true,
      inApp: true,
      sound: false
    },
    // System
    {
      id: 'security-alert',
      category: 'System',
      name: 'Security Alerts',
      description: 'Important security notifications',
      email: true,
      push: true,
      inApp: true,
      sound: true
    },
    {
      id: 'system-update',
      category: 'System',
      name: 'System Updates',
      description: 'Updates and maintenance notifications',
      email: true,
      push: false,
      inApp: true,
      sound: false
    }
  ]);

  const [quietHours, setQuietHours] = React.useState<QuietHours>({
    enabled: true,
    startTime: '22:00',
    endTime: '08:00',
    days: ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']
  });

  const [emailFrequency, setEmailFrequency] = React.useState('instant');
  const [soundVolume, setSoundVolume] = React.useState([50]);

  const handleChannelToggle = (channelId: string) => {
    setChannels(prev => prev.map(channel => 
      channel.id === channelId 
        ? { ...channel, enabled: !channel.enabled }
        : channel
    ));
  };

  const handleNotificationToggle = (
    notificationId: string, 
    channel: 'email' | 'push' | 'inApp' | 'sound'
  ) => {
    setNotifications(prev => prev.map(notification => 
      notification.id === notificationId 
        ? { ...notification, [channel]: !notification[channel] }
        : notification
    ));
  };

  const handleTestNotification = async (channelId: string) => {
    setTestingChannel(channelId);
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));
      toast({
        title: 'Test notification sent',
        description: `A test notification has been sent to your ${channelId} channel.`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to send test notification',
        variant: 'destructive',
      });
    } finally {
      setTestingChannel(null);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      // Save settings to database
      await new Promise(resolve => setTimeout(resolve, 1000));
      toast({
        title: 'Settings saved',
        description: 'Your notification preferences have been updated.',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to save settings',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const categories = [...new Set(notifications.map(n => n.category))];

  return (
    <div className="space-y-6">
      {/* Notification Channels */}
      <Card>
        <CardHeader>
          <CardTitle>Notification Channels</CardTitle>
          <CardDescription>
            Choose how you want to receive notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {channels.map((channel) => (
            <div 
              key={channel.id}
              className="flex items-center justify-between p-4 rounded-lg border"
            >
              <div className="flex items-center space-x-4">
                <div className={cn(
                  "p-2 rounded-lg",
                  channel.enabled ? "bg-primary/10" : "bg-muted"
                )}>
                  {channel.icon}
                </div>
                <div>
                  <Label className="text-base font-medium">{channel.name}</Label>
                  <p className="text-sm text-muted-foreground">
                    {channel.description}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleTestNotification(channel.id)}
                  disabled={!channel.enabled || testingChannel === channel.id}
                >
                  {testingChannel === channel.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    'Test'
                  )}
                </Button>
                <Switch
                  checked={channel.enabled}
                  onCheckedChange={() => handleChannelToggle(channel.id)}
                />
              </div>
            </div>
          ))}

          {/* Connect New Channel */}
          <Button variant="outline" className="w-full">
            <Settings className="mr-2 h-4 w-4" />
            Connect New Channel
          </Button>
        </CardContent>
      </Card>

      {/* Notification Types */}
      <Card>
        <CardHeader>
          <CardTitle>Notification Types</CardTitle>
          <CardDescription>
            Customize notifications for different events
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue={categories[0]} className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              {categories.map((category) => (
                <TabsTrigger key={category} value={category}>
                  {category}
                </TabsTrigger>
              ))}
            </TabsList>

            {categories.map((category) => (
              <TabsContent key={category} value={category} className="space-y-4">
                {notifications
                  .filter(n => n.category === category)
                  .map((notification) => (
                    <div 
                      key={notification.id}
                      className="space-y-3 p-4 rounded-lg border"
                    >
                      <div>
                        <Label className="text-base">{notification.name}</Label>
                        <p className="text-sm text-muted-foreground">
                          {notification.description}
                        </p>
                      </div>
                      
                      <div className="grid grid-cols-4 gap-4">
                        <div className="flex items-center space-x-2">
                          <Switch
                            id={`${notification.id}-email`}
                            checked={notification.email}
                            onCheckedChange={() => 
                              handleNotificationToggle(notification.id, 'email')
                            }
                            disabled={!channels.find(c => c.id === 'email')?.enabled}
                          />
                          <Label htmlFor={`${notification.id}-email`} className="text-sm">
                            <Mail className="h-4 w-4" />
                          </Label>
                        </div>

                        <div className="flex items-center space-x-2">
                          <Switch
                            id={`${notification.id}-push`}
                            checked={notification.push}
                            onCheckedChange={() => 
                              handleNotificationToggle(notification.id, 'push')
                            }
                            disabled={!channels.find(c => c.id === 'push')?.enabled}
                          />
                          <Label htmlFor={`${notification.id}-push`} className="text-sm">
                            <Smartphone className="h-4 w-4" />
                          </Label>
                        </div>

                        <div className="flex items-center space-x-2">
                          <Switch
                            id={`${notification.id}-inApp`}
                            checked={notification.inApp}
                            onCheckedChange={() => 
                              handleNotificationToggle(notification.id, 'inApp')
                            }
                            disabled={!channels.find(c => c.id === 'in-app')?.enabled}
                          />
                          <Label htmlFor={`${notification.id}-inApp`} className="text-sm">
                            <Monitor className="h-4 w-4" />
                          </Label>
                        </div>

                        <div className="flex items-center space-x-2">
                          <Switch
                            id={`${notification.id}-sound`}
                            checked={notification.sound}
                            onCheckedChange={() => 
                              handleNotificationToggle(notification.id, 'sound')
                            }
                          />
                          <Label htmlFor={`${notification.id}-sound`} className="text-sm">
                            {notification.sound ? (
                              <Volume2 className="h-4 w-4" />
                            ) : (
                              <VolumeX className="h-4 w-4" />
                            )}
                          </Label>
                        </div>
                      </div>
                    </div>
                  ))}
              </TabsContent>
            ))}
          </Tabs>
        </CardContent>
      </Card>

      {/* Email Preferences */}
      <Card>
        <CardHeader>
          <CardTitle>Email Preferences</CardTitle>
          <CardDescription>
            Control how often you receive email notifications
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <RadioGroup value={emailFrequency} onValueChange={setEmailFrequency}>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="instant" id="instant" />
              <Label htmlFor="instant">
                Instant
                <span className="block text-sm text-muted-foreground">
                  Get emails as events happen
                </span>
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="digest" id="digest" />
              <Label htmlFor="digest">
                Daily Digest
                <span className="block text-sm text-muted-foreground">
                  One summary email per day
                </span>
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="weekly" id="weekly" />
              <Label htmlFor="weekly">
                Weekly Summary
                <span className="block text-sm text-muted-foreground">
                  Weekly overview of your activity
                </span>
              </Label>
            </div>
          </RadioGroup>
        </CardContent>
      </Card>

      {/* Quiet Hours */}
      <Card>
        <CardHeader>
          <CardTitle>Quiet Hours</CardTitle>
          <CardDescription>
            Pause notifications during specific times
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Enable Quiet Hours</Label>
              <p className="text-sm text-muted-foreground">
                Mute all non-critical notifications
              </p>
            </div>
            <Switch
              checked={quietHours.enabled}
              onCheckedChange={(enabled) => 
                setQuietHours(prev => ({ ...prev, enabled }))
              }
            />
          </div>

          {quietHours.enabled && (
            <>
              <Separator />
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Time</Label>
                  <Select 
                    value={quietHours.startTime}
                    onValueChange={(value) => 
                      setQuietHours(prev => ({ ...prev, startTime: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 24 }, (_, i) => {
                        const hour = i.toString().padStart(2, '0');
                        return (
                          <SelectItem key={hour} value={`${hour}:00`}>
                            {hour}:00
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>End Time</Label>
                  <Select 
                    value={quietHours.endTime}
                    onValueChange={(value) => 
                      setQuietHours(prev => ({ ...prev, endTime: value }))
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({ length: 24 }, (_, i) => {
                        const hour = i.toString().padStart(2, '0');
                        return (
                          <SelectItem key={hour} value={`${hour}:00`}>
                            {hour}:00
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Active Days</Label>
                <div className="flex gap-2">
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, index) => {
                    const dayCode = day.toLowerCase().slice(0, 3);
                    const isActive = quietHours.days.includes(dayCode);
                    
                    return (
                      <Button
                        key={day}
                        variant={isActive ? 'default' : 'outline'}
                        size="sm"
                        className="w-12"
                        onClick={() => {
                          setQuietHours(prev => ({
                            ...prev,
                            days: isActive 
                              ? prev.days.filter(d => d !== dayCode)
                              : [...prev.days, dayCode]
                          }));
                        }}
                      >
                        {day[0]}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Sound Settings */}
      <Card>
        <CardHeader>
          <CardTitle>Sound Settings</CardTitle>
          <CardDescription>
            Configure notification sounds
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Volume</Label>
              <span className="text-sm text-muted-foreground">{soundVolume[0]}%</span>
            </div>
            <Slider
              value={soundVolume}
              onValueChange={setSoundVolume}
              max={100}
              step={10}
              className="w-full"
            />
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Play Sound</Label>
              <p className="text-sm text-muted-foreground">
                Play a sound for notifications
              </p>
            </div>
            <Switch defaultChecked />
          </div>

          <Button variant="outline" className="w-full">
            <Volume2 className="mr-2 h-4 w-4" />
            Preview Sound
          </Button>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end space-x-2">
        <Button variant="outline">Cancel</Button>
        <Button onClick={handleSave} disabled={loading}>
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save Preferences
        </Button>
      </div>
    </div>
  );
}

// Quick Toggle Component
export function NotificationQuickToggle() {
  const [notificationsEnabled, setNotificationsEnabled] = React.useState(true);

  return (
    <div className="flex items-center space-x-2">
      <Switch
        id="notifications-toggle"
        checked={notificationsEnabled}
        onCheckedChange={setNotificationsEnabled}
      />
      <Label htmlFor="notifications-toggle" className="cursor-pointer">
        {notificationsEnabled ? (
          <Bell className="h-4 w-4" />
        ) : (
          <BellOff className="h-4 w-4" />
        )}
      </Label>
    </div>
  );
}

// Notification Badge Component
export function NotificationBadge({ count = 0 }: { count?: number }) {
  if (count === 0) return null;

  return (
    <div className="relative">
      <Bell className="h-5 w-5" />
      <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-red-500 text-[10px] font-medium text-white flex items-center justify-center">
        {count > 99 ? '99+' : count}
      </span>
    </div>
  );
}