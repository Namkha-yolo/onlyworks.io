// components/shared/theme-toggle.tsx
'use client';

import { useEffect, useState } from 'react';
import { 
  Moon, 
  Sun, 
  Monitor, 
  Palette, 
  Check, 
  Settings2,
  Sparkles,
  Zap,
  Eye,
  EyeOff
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuCheckboxItem
} from '@/components/ui/dropdown';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import { toast } from '@/components/ui/toast';

type Theme = 'light' | 'dark' | 'system';
type ColorScheme = 'blue' | 'purple' | 'green' | 'orange' | 'red' | 'pink';
type ContrastMode = 'normal' | 'high' | 'low';

interface ThemeConfig {
  theme: Theme;
  colorScheme: ColorScheme;
  contrast: ContrastMode;
  fontSize: number;
  reducedMotion: boolean;
  focusIndicators: boolean;
  colorBlindMode: 'none' | 'protanopia' | 'deuteranopia' | 'tritanopia';
}

interface ThemeToggleProps {
  className?: string;
  variant?: 'icon' | 'dropdown' | 'switch' | 'advanced';
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const colorSchemes: Record<ColorScheme, { primary: string; secondary: string }> = {
  blue: { primary: 'hsl(221, 83%, 53%)', secondary: 'hsl(221, 83%, 63%)' },
  purple: { primary: 'hsl(262, 83%, 58%)', secondary: 'hsl(262, 83%, 68%)' },
  green: { primary: 'hsl(142, 71%, 45%)', secondary: 'hsl(142, 71%, 55%)' },
  orange: { primary: 'hsl(25, 95%, 53%)', secondary: 'hsl(25, 95%, 63%)' },
  red: { primary: 'hsl(0, 72%, 51%)', secondary: 'hsl(0, 72%, 61%)' },
  pink: { primary: 'hsl(340, 82%, 52%)', secondary: 'hsl(340, 82%, 62%)' },
};

const colorBlindFilters = {
  none: '',
  protanopia: 'url(#protanopia)',
  deuteranopia: 'url(#deuteranopia)',
  tritanopia: 'url(#tritanopia)',
};

export function ThemeToggle({ 
  className, 
  variant = 'icon',
  showLabel = false,
  size = 'md'
}: ThemeToggleProps) {
  const [mounted, setMounted] = useState(false);
  const [config, setConfig] = useState<ThemeConfig>({
    theme: 'system',
    colorScheme: 'blue',
    contrast: 'normal',
    fontSize: 100,
    reducedMotion: false,
    focusIndicators: true,
    colorBlindMode: 'none',
  });
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Load theme config from localStorage
  useEffect(() => {
    setMounted(true);
    const savedConfig = localStorage.getItem('theme-config');
    if (savedConfig) {
      const parsed = JSON.parse(savedConfig);
      setConfig(parsed);
      applyThemeConfig(parsed);
    } else {
      // Check system preference
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const newConfig = { ...config, reducedMotion: systemMotion };
      setConfig(newConfig);
      applyThemeConfig(newConfig);
    }
  }, []);

  const applyThemeConfig = (newConfig: ThemeConfig) => {
    const root = document.documentElement;
    
    // Apply theme
    if (newConfig.theme === 'system') {
      const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      root.classList.toggle('dark', systemTheme === 'dark');
    } else {
      root.classList.toggle('dark', newConfig.theme === 'dark');
    }
    
    // Apply color scheme
    const colors = colorSchemes[newConfig.colorScheme];
    root.style.setProperty('--primary', colors.primary);
    root.style.setProperty('--primary-foreground', 'hsl(0, 0%, 100%)');
    
    // Apply contrast
    switch (newConfig.contrast) {
      case 'high':
        root.classList.add('high-contrast');
        root.classList.remove('low-contrast');
        break;
      case 'low':
        root.classList.add('low-contrast');
        root.classList.remove('high-contrast');
        break;
      default:
        root.classList.remove('high-contrast', 'low-contrast');
    }
    
    // Apply font size
    root.style.fontSize = `${newConfig.fontSize}%`;
    
    // Apply reduced motion
    root.classList.toggle('reduce-motion', newConfig.reducedMotion);
    
    // Apply focus indicators
    root.classList.toggle('focus-visible', newConfig.focusIndicators);
    
    // Apply color blind mode
    if (newConfig.colorBlindMode !== 'none') {
      root.style.filter = colorBlindFilters[newConfig.colorBlindMode];
    } else {
      root.style.filter = '';
    }
  };

  const updateConfig = (updates: Partial<ThemeConfig>) => {
    const newConfig = { ...config, ...updates };
    setConfig(newConfig);
    localStorage.setItem('theme-config', JSON.stringify(newConfig));
    applyThemeConfig(newConfig);
  };

  const handleThemeChange = (theme: Theme) => {
    updateConfig({ theme });
    toast.success(`Theme changed to ${theme}`);
  };

  const handleColorSchemeChange = (colorScheme: ColorScheme) => {
    updateConfig({ colorScheme });
    toast.success(`Color scheme changed to ${colorScheme}`);
  };

  const resetToDefaults = () => {
    const defaultConfig: ThemeConfig = {
      theme: 'system',
      colorScheme: 'blue',
      contrast: 'normal',
      fontSize: 100,
      reducedMotion: false,
      focusIndicators: true,
      colorBlindMode: 'none',
    };
    setConfig(defaultConfig);
    localStorage.setItem('theme-config', JSON.stringify(defaultConfig));
    applyThemeConfig(defaultConfig);
    toast.success('Theme settings reset to defaults');
  };

  if (!mounted) {
    return null;
  }

  const currentTheme = config.theme;
  const iconSize = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-6 w-6' : 'h-5 w-5';

  // Icon variant - simple toggle
  if (variant === 'icon') {
    return (
      <Button
        variant="ghost"
        size={size === 'sm' ? 'sm' : size === 'lg' ? 'default' : 'icon'}
        onClick={() => {
          const themes: Theme[] = ['light', 'dark', 'system'];
          const currentIndex = themes.indexOf(currentTheme);
          const nextTheme = themes[(currentIndex + 1) % themes.length];
          handleThemeChange(nextTheme);
        }}
        className={cn("relative", className)}
      >
        {currentTheme === 'light' && <Sun className={iconSize} />}
        {currentTheme === 'dark' && <Moon className={iconSize} />}
        {currentTheme === 'system' && <Monitor className={iconSize} />}
        {showLabel && (
          <span className="ml-2 capitalize">{currentTheme}</span>
        )}
      </Button>
    );
  }

  // Switch variant - toggle between light and dark
  if (variant === 'switch') {
    return (
      <div className={cn("flex items-center space-x-2", className)}>
        <Sun className="h-4 w-4 text-muted-foreground" />
        <Switch
          checked={currentTheme === 'dark' || (currentTheme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)}
          onCheckedChange={(checked) => handleThemeChange(checked ? 'dark' : 'light')}
        />
        <Moon className="h-4 w-4 text-muted-foreground" />
        {showLabel && (
          <span className="ml-2 text-sm text-muted-foreground capitalize">
            {currentTheme}
          </span>
        )}
      </div>
    );
  }

  // Advanced variant - full settings dialog
  if (variant === 'advanced') {
    return (
      <>
        <Button
          variant="outline"
          size={size === 'sm' ? 'sm' : 'default'}
          onClick={() => setShowAdvanced(true)}
          className={className}
        >
          <Palette className="mr-2 h-4 w-4" />
          Theme Settings
        </Button>

        <Dialog open={showAdvanced} onOpenChange={setShowAdvanced}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Theme & Accessibility Settings</DialogTitle>
              <DialogDescription>
                Customize the appearance and accessibility features of the application
              </DialogDescription>
            </DialogHeader>

            <Tabs defaultValue="appearance" className="mt-4">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="appearance">Appearance</TabsTrigger>
                <TabsTrigger value="accessibility">Accessibility</TabsTrigger>
                <TabsTrigger value="advanced">Advanced</TabsTrigger>
              </TabsList>

              <TabsContent value="appearance" className="space-y-6">
                <div>
                  <Label className="text-base font-semibold mb-3 block">Theme Mode</Label>
                  <RadioGroup value={config.theme} onValueChange={(value) => handleThemeChange(value as Theme)}>
                    <div className="grid grid-cols-3 gap-4">
                      <label className="flex flex-col items-center space-y-2 p-4 border rounded-lg cursor-pointer hover:bg-accent">
                        <RadioGroupItem value="light" className="sr-only" />
                        <Sun className="h-8 w-8" />
                        <span className="text-sm">Light</span>
                        {config.theme === 'light' && <Check className="h-4 w-4 text-primary" />}
                      </label>
                      <label className="flex flex-col items-center space-y-2 p-4 border rounded-lg cursor-pointer hover:bg-accent">
                        <RadioGroupItem value="dark" className="sr-only" />
                        <Moon className="h-8 w-8" />
                        <span className="text-sm">Dark</span>
                        {config.theme === 'dark' && <Check className="h-4 w-4 text-primary" />}
                      </label>
                      <label className="flex flex-col items-center space-y-2 p-4 border rounded-lg cursor-pointer hover:bg-accent">
                        <RadioGroupItem value="system" className="sr-only" />
                        <Monitor className="h-8 w-8" />
                        <span className="text-sm">System</span>
                        {config.theme === 'system' && <Check className="h-4 w-4 text-primary" />}
                      </label>
                    </div>
                  </RadioGroup>
                </div>

                <div>
                  <Label className="text-base font-semibold mb-3 block">Color Scheme</Label>
                  <div className="grid grid-cols-3 gap-3">
                    {Object.entries(colorSchemes).map(([name, colors]) => (
                      <button
                        key={name}
                        onClick={() => handleColorSchemeChange(name as ColorScheme)}
                        className={cn(
                          "flex items-center justify-between p-3 border rounded-lg hover:bg-accent transition-colors",
                          config.colorScheme === name && "border-primary bg-primary/5"
                        )}
                      >
                        <span className="capitalize text-sm">{name}</span>
                        <div className="flex space-x-1">
                          <div 
                            className="h-5 w-5 rounded-full" 
                            style={{ backgroundColor: colors.primary }}
                          />
                          <div 
                            className="h-5 w-5 rounded-full" 
                            style={{ backgroundColor: colors.secondary }}
                          />
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <Label className="text-base font-semibold mb-3 block">Contrast</Label>
                  <RadioGroup value={config.contrast} onValueChange={(value) => updateConfig({ contrast: value as ContrastMode })}>
                    <div className="space-y-2">
                      <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-accent">
                        <RadioGroupItem value="low" />
                        <div>
                          <div className="font-medium">Low Contrast</div>
                          <div className="text-sm text-muted-foreground">Softer colors, reduced contrast</div>
                        </div>
                      </label>
                      <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-accent">
                        <RadioGroupItem value="normal" />
                        <div>
                          <div className="font-medium">Normal Contrast</div>
                          <div className="text-sm text-muted-foreground">Default contrast levels</div>
                        </div>
                      </label>
                      <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-accent">
                        <RadioGroupItem value="high" />
                        <div>
                          <div className="font-medium">High Contrast</div>
                          <div className="text-sm text-muted-foreground">Enhanced contrast for better visibility</div>
                        </div>
                      </label>
                    </div>
                  </RadioGroup>
                </div>
              </TabsContent>

              <TabsContent value="accessibility" className="space-y-6">
                <div>
                  <Label htmlFor="fontSize" className="text-base font-semibold mb-3 block">
                    Font Size: {config.fontSize}%
                  </Label>
                  <Slider
                    id="fontSize"
                    min={75}
                    max={150}
                    step={5}
                    value={[config.fontSize]}
                    onValueChange={([value]) => updateConfig({ fontSize: value })}
                    className="mb-2"
                  />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>75%</span>
                    <span>100%</span>
                    <span>150%</span>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="reducedMotion" className="font-medium">Reduced Motion</Label>
                      <p className="text-sm text-muted-foreground">Minimize animations and transitions</p>
                    </div>
                    <Switch
                      id="reducedMotion"
                      checked={config.reducedMotion}
                      onCheckedChange={(checked) => updateConfig({ reducedMotion: checked })}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div>
                      <Label htmlFor="focusIndicators" className="font-medium">Enhanced Focus Indicators</Label>
                      <p className="text-sm text-muted-foreground">Show stronger focus outlines for keyboard navigation</p>
                    </div>
                    <Switch
                      id="focusIndicators"
                      checked={config.focusIndicators}
                      onCheckedChange={(checked) => updateConfig({ focusIndicators: checked })}
                    />
                  </div>
                </div>

                <div>
                  <Label className="text-base font-semibold mb-3 block">Color Blind Mode</Label>
                  <RadioGroup 
                    value={config.colorBlindMode} 
                    onValueChange={(value) => updateConfig({ colorBlindMode: value as ThemeConfig['colorBlindMode'] })}
                  >
                    <div className="space-y-2">
                      <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-accent">
                        <RadioGroupItem value="none" />
                        <div>
                          <div className="font-medium">None</div>
                          <div className="text-sm text-muted-foreground">Default colors</div>
                        </div>
                      </label>
                      <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-accent">
                        <RadioGroupItem value="protanopia" />
                        <div>
                          <div className="font-medium">Protanopia</div>
                          <div className="text-sm text-muted-foreground">Red-green color blindness</div>
                        </div>
                      </label>
                      <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-accent">
                        <RadioGroupItem value="deuteranopia" />
                        <div>
                          <div className="font-medium">Deuteranopia</div>
                          <div className="text-sm text-muted-foreground">Red-green color blindness</div>
                        </div>
                      </label>
                      <label className="flex items-center space-x-3 p-3 border rounded-lg cursor-pointer hover:bg-accent">
                        <RadioGroupItem value="tritanopia" />
                        <div>
                          <div className="font-medium">Tritanopia</div>
                          <div className="text-sm text-muted-foreground">Blue-yellow color blindness</div>
                        </div>
                      </label>
                    </div>
                  </RadioGroup>
                </div>
              </TabsContent>

              <TabsContent value="advanced" className="space-y-6">
                <div className="p-4 bg-muted/50 rounded-lg">
                  <h4 className="font-semibold mb-2">Current Configuration</h4>
                  <pre className="text-xs bg-background p-3 rounded border overflow-x-auto">
                    {JSON.stringify(config, null, 2)}
                  </pre>
                </div>

                <div className="flex justify-between">
                  <Button variant="outline" onClick={resetToDefaults}>
                    <Settings2 className="mr-2 h-4 w-4" />
                    Reset to Defaults
                  </Button>
                  <Button onClick={() => {
                    navigator.clipboard.writeText(JSON.stringify(config));
                    toast.success('Configuration copied to clipboard');
                  }}>
                    Export Configuration
                  </Button>
                </div>
              </TabsContent>
            </Tabs>
          </DialogContent>
        </Dialog>
      </>
    );
  }

  // Dropdown variant - default
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size={size === 'sm' ? 'sm' : 'icon'} className={className}>
          {currentTheme === 'light' && <Sun className={iconSize} />}
          {currentTheme === 'dark' && <Moon className={iconSize} />}
          {currentTheme === 'system' && <Monitor className={iconSize} />}
          {showLabel && (
            <span className="ml-2 capitalize">{currentTheme}</span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>Theme Settings</DropdownMenuLabel>
        <DropdownMenuSeparator />
        
        <DropdownMenuRadioGroup value={config.theme} onValueChange={(value) => handleThemeChange(value as Theme)}>
          <DropdownMenuRadioItem value="light">
            <Sun className="mr-2 h-4 w-4" />
            Light
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            <Moon className="mr-2 h-4 w-4" />
            Dark
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="system">
            <Monitor className="mr-2 h-4 w-4" />
            System
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Color Scheme</DropdownMenuLabel>
        
        {Object.entries(colorSchemes).map(([name, colors]) => (
          <DropdownMenuItem
            key={name}
            onClick={() => handleColorSchemeChange(name as ColorScheme)}
          >
            <div className="flex items-center justify-between w-full">
              <span className="capitalize">{name}</span>
              <div className="flex space-x-1">
                <div 
                  className="h-4 w-4 rounded-full" 
                  style={{ backgroundColor: colors.primary }}
                />
                {config.colorScheme === name && <Check className="h-4 w-4 ml-2" />}
              </div>
            </div>
          </DropdownMenuItem>
        ))}
        
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => setShowAdvanced(true)}>
          <Settings2 className="mr-2 h-4 w-4" />
          Advanced Settings
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

// Color blind mode SVG filters
export function ColorBlindFilters() {
  return (
    <svg className="hidden">
      <defs>
        <filter id="protanopia">
          <feColorMatrix
            type="matrix"
            values="0.567, 0.433, 0,     0, 0
                    0.558, 0.442, 0,     0, 0
                    0,     0.242, 0.758, 0, 0
                    0,     0,     0,     1, 0"
          />
        </filter>
        <filter id="deuteranopia">
          <feColorMatrix
            type="matrix"
            values="0.625, 0.375, 0,   0, 0
                    0.7,   0.3,   0,   0, 0
                    0,     0.3,   0.7, 0, 0
                    0,     0,     0,   1, 0"
          />
        </filter>
        <filter id="tritanopia">
          <feColorMatrix
            type="matrix"
            values="0.95, 0.05,  0,     0, 0
                    0,    0.433, 0.567, 0, 0
                    0,    0.475, 0.525, 0, 0
                    0,    0,     0,     1, 0"
          />
        </filter>
      </defs>
    </svg>
  );
}