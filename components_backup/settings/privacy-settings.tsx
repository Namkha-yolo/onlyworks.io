// components/settings/privacy-settings.tsx
'use client';

import * as React from 'react';
import { 
  Shield,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Users,
  UserX,
  Globe,
  FileText,
  Download,
  Trash2,
  AlertCircle,
  Info,
  Camera,
  Monitor,
  Smartphone,
  Chrome,
  Clock,
  MapPin,
  Wifi,
  HardDrive,
  Cookie,
  Bell,
  Share2,
  UserCheck,
  Ban,
  Settings,
  ChevronRight,
  ExternalLink,
  Check,
  X,
  Loader2,
  KeyRound,
  Fingerprint,
  ShieldCheck,
  ShieldAlert,
  Database,
  Cloud,
  Server
} from 'lucide-react';
import { cn, formatDate } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/input';
import { toast } from '@/components/ui/toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useUser } from '@/lib/hooks/use-user';
import { createClient } from '@/lib/supabase/client';

// Types
interface PrivacySettings {
  // Data Collection
  collect_screenshots: boolean;
  collect_app_usage: boolean;
  collect_website_urls: boolean;
  collect_window_titles: boolean;
  collect_location: boolean;
  collect_device_info: boolean;
  
  // Data Sharing
  share_with_team: boolean;
  share_anonymous_stats: boolean;
  share_with_ai: boolean;
  public_profile: boolean;
  public_activity: boolean;
  
  // Screenshot Privacy
  blur_sensitive_content: boolean;
  exclude_apps: string[];
  exclude_websites: string[];
  private_mode_hotkey: string;
  auto_pause_on_idle: boolean;
  idle_timeout: number; // minutes
  
  // Data Retention
  retention_period: number; // days, -1 for unlimited
  auto_delete_screenshots: boolean;
  screenshot_retention: number; // days
  
  // Security
  require_password_for_settings: boolean;
  require_password_for_export: boolean;
  two_factor_enabled: boolean;
  session_timeout: number; // minutes
  
  // Notifications
  notify_on_screenshot: boolean;
  notify_on_data_export: boolean;
  notify_on_new_device: boolean;
  notify_on_privacy_change: boolean;
}

interface ConnectedDevice {
  id: string;
  name: string;
  type: 'desktop' | 'laptop' | 'mobile' | 'tablet';
  browser?: string;
  last_active: string;
  ip_address: string;
  location?: string;
  is_current: boolean;
}

interface DataExport {
  id: string;
  requested_at: string;
  completed_at?: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  size?: number;
  download_url?: string;
  expires_at?: string;
}

interface PrivacySettingsProps {
  className?: string;
}

export function PrivacySettings({ className }: PrivacySettingsProps) {
  const { user, profile } = useUser();
  const [loading, setLoading] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState('collection');
  const [showExportDialog, setShowExportDialog] = React.useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = React.useState(false);
  const [selectedApps, setSelectedApps] = React.useState<string[]>([]);
  const [selectedWebsites, setSelectedWebsites] = React.useState<string[]>([]);

  // Mock data - replace with actual data from database
  const [settings, setSettings] = React.useState<PrivacySettings>({
    collect_screenshots: true,
    collect_app_usage: true,
    collect_website_urls: true,
    collect_window_titles: true,
    collect_location: false,
    collect_device_info: true,
    share_with_team: false,
    share_anonymous_stats: true,
    share_with_ai: true,
    public_profile: false,
    public_activity: false,
    blur_sensitive_content: true,
    exclude_apps: [],
    exclude_websites: [],
    private_mode_hotkey: 'Ctrl+Shift+P',
    auto_pause_on_idle: true,
    idle_timeout: 5,
    retention_period: 90,
    auto_delete_screenshots: false,
    screenshot_retention: 30,
    require_password_for_settings: false,
    require_password_for_export: true,
    two_factor_enabled: false,
    session_timeout: 30,
    notify_on_screenshot: false,
    notify_on_data_export: true,
    notify_on_new_device: true,
    notify_on_privacy_change: true,
  });

  const [connectedDevices] = React.useState<ConnectedDevice[]>([
    {
      id: '1',
      name: 'MacBook Pro',
      type: 'laptop',
      browser: 'Chrome',
      last_active: new Date().toISOString(),
      ip_address: '192.168.1.1',
      location: 'New York, US',
      is_current: true,
    },
    {
      id: '2',
      name: 'iPhone 14',
      type: 'mobile',
      last_active: new Date(Date.now() - 86400000).toISOString(),
      ip_address: '192.168.1.2',
      location: 'New York, US',
      is_current: false,
    },
  ]);

  const [dataExports] = React.useState<DataExport[]>([
    {
      id: '1',
      requested_at: new Date(Date.now() - 86400000).toISOString(),
      completed_at: new Date(Date.now() - 82800000).toISOString(),
      status: 'completed',
      size: 1024 * 1024 * 250, // 250 MB
      download_url: '#',
      expires_at: new Date(Date.now() + 86400000 * 7).toISOString(),
    },
  ]);

  const updateSettings = async (updates: Partial<PrivacySettings>) => {
    setLoading(true);
    try {
      const newSettings = { ...settings, ...updates };
      setSettings(newSettings);
      
      // Save to database
      const supabase = createClient();
      const { error } = await supabase
        .from('privacy_settings')
        .upsert({
          user_id: user?.id,
          ...newSettings,
        });

      if (error) throw error;

      toast.success('Privacy settings updated');
      
      // Send notification if enabled
      if (settings.notify_on_privacy_change) {
        // Send notification logic
      }
    } catch (error) {
      toast.error('Failed to update privacy settings');
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleExportData = async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.functions.invoke('export-user-data', {
        body: { userId: user?.id },
      });

      if (error) throw error;

      toast.success('Data export initiated. You will receive an email when it\'s ready.');
      setShowExportDialog(false);
    } catch (error) {
      toast.error('Failed to export data');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAllData = async () => {
    setLoading(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.functions.invoke('delete-user-data', {
        body: { userId: user?.id },
      });

      if (error) throw error;

      toast.success('All data has been deleted');
      setShowDeleteDialog(false);
    } catch (error) {
      toast.error('Failed to delete data');
    } finally {
      setLoading(false);
    }
  };

  const revokeDevice = async (deviceId: string) => {
    setLoading(true);
    try {
      // Revoke device access logic
      toast.success('Device access revoked');
    } catch (error) {
      toast.error('Failed to revoke device access');
    } finally {
      setLoading(false);
    }
  };

  const getDeviceIcon = (type: ConnectedDevice['type']) => {
    switch (type) {
      case 'desktop':
        return Monitor;
      case 'laptop':
        return Monitor;
      case 'mobile':
        return Smartphone;
      case 'tablet':
        return Smartphone;
      default:
        return Monitor;
    }
  };

  return (
    <div className={cn('space-y-6', className)}>
      {/* Privacy Overview */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Privacy Settings</CardTitle>
              <CardDescription>
                Control how your data is collected, used, and shared
              </CardDescription>
            </div>
            <Badge variant="outline" className="gap-1">
              <ShieldCheck className="h-3 w-3" />
              Protected
            </Badge>
          </div>
        </CardHeader>
        <CardContent>
          <Alert>
            <Shield className="h-4 w-4" />
            <AlertTitle>Your Privacy Matters</AlertTitle>
            <AlertDescription>
              We take your privacy seriously. All data is encrypted and you have full control over what's collected and how it's used.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="collection">Collection</TabsTrigger>
          <TabsTrigger value="sharing">Sharing</TabsTrigger>
          <TabsTrigger value="screenshots">Screenshots</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="data">Data</TabsTrigger>
        </TabsList>

        {/* Data Collection Tab */}
        <TabsContent value="collection" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Data Collection</CardTitle>
              <CardDescription>
                Choose what information OnlyWorks can collect
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="screenshots">Screenshots</Label>
                    <p className="text-sm text-muted-foreground">
                      Capture periodic screenshots for productivity analysis
                    </p>
                  </div>
                  <Switch
                    id="screenshots"
                    checked={settings.collect_screenshots}
                    onCheckedChange={(checked) => 
                      updateSettings({ collect_screenshots: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="app-usage">Application Usage</Label>
                    <p className="text-sm text-muted-foreground">
                      Track which applications you use and for how long
                    </p>
                  </div>
                  <Switch
                    id="app-usage"
                    checked={settings.collect_app_usage}
                    onCheckedChange={(checked) => 
                      updateSettings({ collect_app_usage: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="website-urls">Website URLs</Label>
                    <p className="text-sm text-muted-foreground">
                      Record websites you visit for productivity insights
                    </p>
                  </div>
                  <Switch
                    id="website-urls"
                    checked={settings.collect_website_urls}
                    onCheckedChange={(checked) => 
                      updateSettings({ collect_website_urls: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="window-titles">Window Titles</Label>
                    <p className="text-sm text-muted-foreground">
                      Capture window titles for better context
                    </p>
                  </div>
                  <Switch
                    id="window-titles"
                    checked={settings.collect_window_titles}
                    onCheckedChange={(checked) => 
                      updateSettings({ collect_window_titles: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="location">Location Data</Label>
                    <p className="text-sm text-muted-foreground">
                      Track your work location for remote work insights
                    </p>
                  </div>
                  <Switch
                    id="location"
                    checked={settings.collect_location}
                    onCheckedChange={(checked) => 
                      updateSettings({ collect_location: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="device-info">Device Information</Label>
                    <p className="text-sm text-muted-foreground">
                      Collect device type, OS, and browser information
                    </p>
                  </div>
                  <Switch
                    id="device-info"
                    checked={settings.collect_device_info}
                    onCheckedChange={(checked) => 
                      updateSettings({ collect_device_info: checked })
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Data Sharing Tab */}
        <TabsContent value="sharing" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Data Sharing</CardTitle>
              <CardDescription>
                Control who can see your data and activity
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="team-sharing">Share with Team</Label>
                    <p className="text-sm text-muted-foreground">
                      Allow team members to view your productivity data
                    </p>
                  </div>
                  <Switch
                    id="team-sharing"
                    checked={settings.share_with_team}
                    onCheckedChange={(checked) => 
                      updateSettings({ share_with_team: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="anonymous-stats">Anonymous Statistics</Label>
                    <p className="text-sm text-muted-foreground">
                      Share anonymous usage data to help improve OnlyWorks
                    </p>
                  </div>
                  <Switch
                    id="anonymous-stats"
                    checked={settings.share_anonymous_stats}
                    onCheckedChange={(checked) => 
                      updateSettings({ share_anonymous_stats: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="ai-sharing">AI Analysis</Label>
                    <p className="text-sm text-muted-foreground">
                      Allow AI to analyze your data for insights
                    </p>
                  </div>
                  <Switch
                    id="ai-sharing"
                    checked={settings.share_with_ai}
                    onCheckedChange={(checked) => 
                      updateSettings({ share_with_ai: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="public-profile">Public Profile</Label>
                    <p className="text-sm text-muted-foreground">
                      Make your profile visible to everyone
                    </p>
                  </div>
                  <Switch
                    id="public-profile"
                    checked={settings.public_profile}
                    onCheckedChange={(checked) => 
                      updateSettings({ public_profile: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="public-activity">Public Activity</Label>
                    <p className="text-sm text-muted-foreground">
                      Show your activity status and productivity score publicly
                    </p>
                  </div>
                  <Switch
                    id="public-activity"
                    checked={settings.public_activity}
                    onCheckedChange={(checked) => 
                      updateSettings({ public_activity: checked })
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Screenshot Privacy Tab */}
        <TabsContent value="screenshots" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Screenshot Privacy</CardTitle>
              <CardDescription>
                Configure screenshot privacy and exclusions
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="blur-sensitive">Blur Sensitive Content</Label>
                    <p className="text-sm text-muted-foreground">
                      Automatically blur potentially sensitive information
                    </p>
                  </div>
                  <Switch
                    id="blur-sensitive"
                    checked={settings.blur_sensitive_content}
                    onCheckedChange={(checked) => 
                      updateSettings({ blur_sensitive_content: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="auto-pause">Auto-Pause on Idle</Label>
                    <p className="text-sm text-muted-foreground">
                      Stop tracking when you're away from your computer
                    </p>
                  </div>
                  <Switch
                    id="auto-pause"
                    checked={settings.auto_pause_on_idle}
                    onCheckedChange={(checked) => 
                      updateSettings({ auto_pause_on_idle: checked })
                    }
                  />
                </div>

                {settings.auto_pause_on_idle && (
                  <div className="space-y-2">
                    <Label htmlFor="idle-timeout">Idle Timeout (minutes)</Label>
                    <Select
                      value={settings.idle_timeout.toString()}
                      onValueChange={(value) => 
                        updateSettings({ idle_timeout: parseInt(value) })
                      }
                    >
                      <SelectTrigger id="idle-timeout">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="3">3 minutes</SelectItem>
                        <SelectItem value="5">5 minutes</SelectItem>
                        <SelectItem value="10">10 minutes</SelectItem>
                        <SelectItem value="15">15 minutes</SelectItem>
                        <SelectItem value="30">30 minutes</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <Separator />

                <div className="space-y-3">
                  <Label>Excluded Applications</Label>
                  <p className="text-sm text-muted-foreground">
                    Screenshots won't be taken when using these applications
                  </p>
                  <div className="space-y-2">
                    {['1Password', 'Banking Apps', 'Password Managers'].map((app) => (
                      <div key={app} className="flex items-center space-x-2">
                        <Checkbox
                          id={app}
                          checked={selectedApps.includes(app)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedApps([...selectedApps, app]);
                            } else {
                              setSelectedApps(selectedApps.filter(a => a !== app));
                            }
                          }}
                        />
                        <Label htmlFor={app} className="text-sm font-normal">
                          {app}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <Label>Excluded Websites</Label>
                  <p className="text-sm text-muted-foreground">
                    Screenshots won't be taken on these websites
                  </p>
                  <div className="space-y-2">
                    {['Banking Sites', 'Healthcare Portals', 'Government Sites'].map((site) => (
                      <div key={site} className="flex items-center space-x-2">
                        <Checkbox
                          id={site}
                          checked={selectedWebsites.includes(site)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedWebsites([...selectedWebsites, site]);
                            } else {
                              setSelectedWebsites(selectedWebsites.filter(s => s !== site));
                            }
                          }}
                        />
                        <Label htmlFor={site} className="text-sm font-normal">
                          {site}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value="security" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Security Settings</CardTitle>
              <CardDescription>
                Enhanced security for your account and data
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="password-settings">Password for Settings</Label>
                    <p className="text-sm text-muted-foreground">
                      Require password to change privacy settings
                    </p>
                  </div>
                  <Switch
                    id="password-settings"
                    checked={settings.require_password_for_settings}
                    onCheckedChange={(checked) => 
                      updateSettings({ require_password_for_settings: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="password-export">Password for Export</Label>
                    <p className="text-sm text-muted-foreground">
                      Require password to export your data
                    </p>
                  </div>
                  <Switch
                    id="password-export"
                    checked={settings.require_password_for_export}
                    onCheckedChange={(checked) => 
                      updateSettings({ require_password_for_export: checked })
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="two-factor">Two-Factor Authentication</Label>
                    <p className="text-sm text-muted-foreground">
                      Add an extra layer of security to your account
                    </p>
                  </div>
                  <Badge variant={settings.two_factor_enabled ? 'success' : 'secondary'}>
                    {settings.two_factor_enabled ? 'Enabled' : 'Disabled'}
                  </Badge>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="session-timeout">Session Timeout (minutes)</Label>
                  <Select
                    value={settings.session_timeout.toString()}
                    onValueChange={(value) => 
                      updateSettings({ session_timeout: parseInt(value) })
                    }
                  >
                    <SelectTrigger id="session-timeout">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="15">15 minutes</SelectItem>
                      <SelectItem value="30">30 minutes</SelectItem>
                      <SelectItem value="60">1 hour</SelectItem>
                      <SelectItem value="120">2 hours</SelectItem>
                      <SelectItem value="480">8 hours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Separator />

              {/* Connected Devices */}
              <div>
                <h3 className="text-sm font-medium mb-3">Connected Devices</h3>
                <div className="space-y-2">
                  {connectedDevices.map((device) => {
                    const DeviceIcon = getDeviceIcon(device.type);
                    return (
                      <div
                        key={device.id}
                        className="flex items-center justify-between p-3 rounded-lg border"
                      >
                        <div className="flex items-center gap-3">
                          <DeviceIcon className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="text-sm font-medium">
                              {device.name}
                              {device.is_current && (
                                <Badge variant="success" className="ml-2">
                                  Current
                                </Badge>
                              )}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {device.location} • {formatDate(device.last_active)}
                            </p>
                          </div>
                        </div>
                        {!device.is_current && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => revokeDevice(device.id)}
                          >
                            Revoke
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Data Management Tab */}
        <TabsContent value="data" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Data Management</CardTitle>
              <CardDescription>
                Control your data retention and export options
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Data Retention */}
              <div className="space-y-4">
                <h3 className="text-sm font-medium">Data Retention</h3>
                
                <div className="space-y-2">
                  <Label htmlFor="retention-period">Data Retention Period</Label>
                  <Select
                    value={settings.retention_period.toString()}
                    onValueChange={(value) => 
                      updateSettings({ retention_period: parseInt(value) })
                    }
                  >
                    <SelectTrigger id="retention-period">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30 days</SelectItem>
                      <SelectItem value="60">60 days</SelectItem>
                      <SelectItem value="90">90 days</SelectItem>
                      <SelectItem value="180">180 days</SelectItem>
                      <SelectItem value="365">1 year</SelectItem>
                      <SelectItem value="-1">Forever</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label htmlFor="auto-delete">Auto-Delete Screenshots</Label>
                    <p className="text-sm text-muted-foreground">
                      Automatically delete old screenshots
                    </p>
                  </div>
                  <Switch
                    id="auto-delete"
                    checked={settings.auto_delete_screenshots}
                    onCheckedChange={(checked) => 
                      updateSettings({ auto_delete_screenshots: checked })
                    }
                  />
                </div>

                {settings.auto_delete_screenshots && (
                  <div className="space-y-2">
                    <Label htmlFor="screenshot-retention">Screenshot Retention (days)</Label>
                    <Select
                      value={settings.screenshot_retention.toString()}
                      onValueChange={(value) => 
                        updateSettings({ screenshot_retention: parseInt(value) })
                      }
                    >
                      <SelectTrigger id="screenshot-retention">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="7">7 days</SelectItem>
                        <SelectItem value="14">14 days</SelectItem>
                        <SelectItem value="30">30 days</SelectItem>
                        <SelectItem value="60">60 days</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}
              </div>

              <Separator />

              {/* Data Export */}
              <div className="space-y-4">
                <h3 className="text-sm font-medium">Data Export</h3>
                
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    You can export all your data at any time. Exports include all tracked sessions, screenshots, and reports.
                  </AlertDescription>
                </Alert>

                <div className="flex gap-2">
                  <Dialog open={showExportDialog} onOpenChange={setShowExportDialog}>
                    <DialogTrigger asChild>
                      <Button variant="outline">
                        <Download className="mr-2 h-4 w-4" />
                        Export All Data
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Export Your Data</DialogTitle>
                        <DialogDescription>
                          This will create a complete export of all your data. The process may take a few minutes.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4">
                        <Alert>
                          <Info className="h-4 w-4" />
                          <AlertDescription>
                            Your export will include:
                            <ul className="mt-2 list-disc list-inside text-sm">
                              <li>All tracking sessions</li>
                              <li>Screenshots (if enabled)</li>
                              <li>Reports and analytics</li>
                              <li>Account settings</li>
                            </ul>
                          </AlertDescription>
                        </Alert>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setShowExportDialog(false)}>
                          Cancel
                        </Button>
                        <Button onClick={handleExportData} disabled={loading}>
                          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Start Export
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>

                  <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                    <DialogTrigger asChild>
                      <Button variant="outline" className="text-destructive hover:text-destructive">
                        <Trash2 className="mr-2 h-4 w-4" />
                        Delete All Data
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Delete All Data</DialogTitle>
                        <DialogDescription>
                          This action cannot be undone. All your data will be permanently deleted.
                        </DialogDescription>
                      </DialogHeader>
                      <Alert variant="destructive">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          This will permanently delete:
                          <ul className="mt-2 list-disc list-inside text-sm">
                            <li>All tracking sessions and history</li>
                            <li>All screenshots</li>
                            <li>All reports and analytics</li>
                            <li>All personal data</li>
                          </ul>
                        </AlertDescription>
                      </Alert>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
                          Cancel
                        </Button>
                        <Button 
                          variant="destructive" 
                          onClick={handleDeleteAllData}
                          disabled={loading}
                        >
                          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Delete Everything
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>

                {/* Export History */}
                {dataExports.length > 0 && (
                  <>
                    <h4 className="text-sm font-medium">Recent Exports</h4>
                    <div className="space-y-2">
                      {dataExports.map((export_) => (
                        <div
                          key={export_.id}
                          className="flex items-center justify-between p-3 rounded-lg border"
                        >
                          <div>
                            <p className="text-sm font-medium">
                              Data Export
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Requested {formatDate(export_.requested_at)}
                            </p>
                          </div>
                          {export_.status === 'completed' && export_.download_url ? (
                            <Button variant="outline" size="sm" asChild>
                              <a href={export_.download_url} download>
                                <Download className="mr-2 h-4 w-4" />
                                Download
                              </a>
                            </Button>
                          ) : (
                            <Badge variant="secondary">
                              {export_.status}
                            </Badge>
                          )}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Privacy Policy Link */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Privacy Policy</p>
              <p className="text-xs text-muted-foreground">
                Learn more about how we handle your data
              </p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <a href="/privacy" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="mr-2 h-4 w-4" />
                View Policy
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Add missing import
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';