import React, { useState, useEffect } from 'react'
import { cn } from '@/lib/utils'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/input'
import { Checkbox } from '@/components/ui/input'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Progress } from '@/components/ui/progress'
import { SimpleTooltip } from '@/components/ui/tooltip'
import { toast } from '@/components/ui/toast'
import {
  FileText,
  FileSpreadsheet,
  FileJson,
  Download,
  Mail,
  Share2,
  Calendar,
  Clock,
  Settings,
  Check,
  X,
  Info,
  AlertCircle,
  Loader2,
  ChevronRight,
  ChevronDown,
  Image,
  Link,
  Cloud,
  HardDrive,
  Printer,
  Send,
  Save,
  FolderOpen,
  File,
  FileImage,
  FilePlus,
  FileArchive,
  Shield,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Zap,
  Sparkles,
} from 'lucide-react'
import { format } from 'date-fns'

interface ExportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  data?: any
  metadata?: {
    title?: string
    dateRange?: { start: Date; end: Date }
    filters?: Record<string, any>
    metrics?: string[]
  }
  onExport?: (options: ExportOptions) => Promise<void>
  className?: string
}

interface ExportOptions {
  format: 'pdf' | 'csv' | 'json' | 'excel' | 'png'
  destination: 'download' | 'email' | 'cloud' | 'print'
  includeOptions: {
    summary: boolean
    charts: boolean
    rawData: boolean
    insights: boolean
    screenshots: boolean
    metadata: boolean
  }
  formatting: {
    theme: 'light' | 'dark' | 'auto'
    layout: 'portrait' | 'landscape'
    paperSize: 'a4' | 'letter' | 'legal'
    quality: 'draft' | 'standard' | 'high'
  }
  privacy: {
    redactSensitive: boolean
    includePersonal: boolean
    watermark: boolean
    password?: string
  }
  scheduling?: {
    frequency: 'once' | 'daily' | 'weekly' | 'monthly'
    time?: string
    day?: string
    recipients?: string[]
  }
  customization: {
    fileName?: string
    title?: string
    description?: string
    branding: boolean
    logo: boolean
  }
}

const FORMAT_OPTIONS = [
  {
    value: 'pdf',
    label: 'PDF Document',
    icon: <FileText className="h-5 w-5" />,
    description: 'Best for sharing and printing',
    features: ['Charts', 'Formatting', 'Print-ready'],
  },
  {
    value: 'csv',
    label: 'CSV Spreadsheet',
    icon: <FileSpreadsheet className="h-5 w-5" />,
    description: 'Best for data analysis',
    features: ['Raw data', 'Excel compatible', 'Lightweight'],
  },
  {
    value: 'excel',
    label: 'Excel Workbook',
    icon: <FileSpreadsheet className="h-5 w-5" />,
    description: 'Advanced spreadsheet with formatting',
    features: ['Multiple sheets', 'Formulas', 'Charts'],
  },
  {
    value: 'json',
    label: 'JSON Data',
    icon: <FileJson className="h-5 w-5" />,
    description: 'Best for developers and APIs',
    features: ['Structured data', 'Machine readable', 'Compact'],
  },
  {
    value: 'png',
    label: 'Image Screenshot',
    icon: <FileImage className="h-5 w-5" />,
    description: 'Visual snapshot of report',
    features: ['Quick share', 'Social media', 'Presentations'],
  },
]

const DESTINATION_OPTIONS = [
  {
    value: 'download',
    label: 'Download',
    icon: <Download className="h-5 w-5" />,
    description: 'Save to your device',
  },
  {
    value: 'email',
    label: 'Email',
    icon: <Mail className="h-5 w-5" />,
    description: 'Send via email',
  },
  {
    value: 'cloud',
    label: 'Cloud Storage',
    icon: <Cloud className="h-5 w-5" />,
    description: 'Save to cloud drive',
  },
  {
    value: 'print',
    label: 'Print',
    icon: <Printer className="h-5 w-5" />,
    description: 'Send to printer',
  },
]

export const ExportDialog: React.FC<ExportDialogProps> = ({
  open,
  onOpenChange,
  data,
  metadata,
  onExport,
  className,
}) => {
  const [isExporting, setIsExporting] = useState(false)
  const [exportProgress, setExportProgress] = useState(0)
  const [currentStep, setCurrentStep] = useState<'format' | 'options' | 'destination'>('format')
  
  const [options, setOptions] = useState<ExportOptions>({
    format: 'pdf',
    destination: 'download',
    includeOptions: {
      summary: true,
      charts: true,
      rawData: false,
      insights: true,
      screenshots: false,
      metadata: false,
    },
    formatting: {
      theme: 'light',
      layout: 'portrait',
      paperSize: 'a4',
      quality: 'standard',
    },
    privacy: {
      redactSensitive: false,
      includePersonal: true,
      watermark: false,
    },
    customization: {
      fileName: `report-${format(new Date(), 'yyyy-MM-dd')}`,
      title: metadata?.title || 'Productivity Report',
      description: '',
      branding: true,
      logo: true,
    },
  })

  const [emailRecipients, setEmailRecipients] = useState('')
  const [scheduleEnabled, setScheduleEnabled] = useState(false)
  const [showAdvanced, setShowAdvanced] = useState(false)

  // Calculate estimated file size
  const estimateFileSize = () => {
    let baseSize = 100 // KB
    
    if (options.includeOptions.charts) baseSize += 500
    if (options.includeOptions.rawData) baseSize += 200
    if (options.includeOptions.screenshots) baseSize += 2000
    if (options.format === 'pdf') baseSize *= 1.5
    if (options.formatting.quality === 'high') baseSize *= 2
    
    return Math.round(baseSize)
  }

  // Handle export
  const handleExport = async () => {
    setIsExporting(true)
    setExportProgress(0)

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setExportProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return prev
          }
          return prev + 10
        })
      }, 200)

      // Add email recipients if email destination
      if (options.destination === 'email' && emailRecipients) {
        options.scheduling = {
          ...options.scheduling,
          frequency: 'once',
          recipients: emailRecipients.split(',').map(e => e.trim()),
        }
      }

      await onExport?.(options)
      
      clearInterval(progressInterval)
      setExportProgress(100)

      setTimeout(() => {
        toast.success(
          'Export successful',
          `Your report has been ${
            options.destination === 'download' ? 'downloaded' :
            options.destination === 'email' ? 'sent' :
            options.destination === 'cloud' ? 'saved to cloud' :
            'sent to printer'
          }`
        )
        onOpenChange(false)
        resetOptions()
      }, 500)
    } catch (error) {
      toast.error('Export failed', 'Please try again')
      setIsExporting(false)
      setExportProgress(0)
    }
  }

  // Reset options
  const resetOptions = () => {
    setCurrentStep('format')
    setExportProgress(0)
    setIsExporting(false)
    setEmailRecipients('')
    setScheduleEnabled(false)
    setShowAdvanced(false)
  }

  // Validate current step
  const canProceed = () => {
    if (currentStep === 'format') return true
    if (currentStep === 'options') {
      return Object.values(options.includeOptions).some(v => v)
    }
    if (currentStep === 'destination') {
      if (options.destination === 'email') {
        return emailRecipients.length > 0
      }
      return true
    }
    return false
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Export Report</DialogTitle>
          <DialogDescription>
            Choose how you want to export your productivity report
          </DialogDescription>
        </DialogHeader>

        {!isExporting ? (
          <>
            {/* Steps indicator */}
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setCurrentStep('format')}
                  className={cn(
                    'flex items-center gap-2 px-3 py-1 rounded-lg text-sm font-medium transition-colors',
                    currentStep === 'format'
                      ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                      : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400'
                  )}
                >
                  <span className={cn(
                    'flex h-5 w-5 items-center justify-center rounded-full text-xs',
                    currentStep === 'format' ? 'bg-purple-600 text-white' : 'bg-gray-300 dark:bg-gray-700'
                  )}>
                    1
                  </span>
                  Format
                </button>
                <ChevronRight className="h-4 w-4 text-gray-400" />
                
                <button
                  onClick={() => setCurrentStep('options')}
                  className={cn(
                    'flex items-center gap-2 px-3 py-1 rounded-lg text-sm font-medium transition-colors',
                    currentStep === 'options'
                      ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                      : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400'
                  )}
                >
                  <span className={cn(
                    'flex h-5 w-5 items-center justify-center rounded-full text-xs',
                    currentStep === 'options' ? 'bg-purple-600 text-white' : 'bg-gray-300 dark:bg-gray-700'
                  )}>
                    2
                  </span>
                  Options
                </button>
                <ChevronRight className="h-4 w-4 text-gray-400" />
                
                <button
                  onClick={() => setCurrentStep('destination')}
                  className={cn(
                    'flex items-center gap-2 px-3 py-1 rounded-lg text-sm font-medium transition-colors',
                    currentStep === 'destination'
                      ? 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
                      : 'text-gray-600 hover:bg-gray-100 dark:text-gray-400'
                  )}
                >
                  <span className={cn(
                    'flex h-5 w-5 items-center justify-center rounded-full text-xs',
                    currentStep === 'destination' ? 'bg-purple-600 text-white' : 'bg-gray-300 dark:bg-gray-700'
                  )}>
                    3
                  </span>
                  Destination
                </button>
              </div>
            </div>

            {/* Step content */}
            <div className="space-y-4">
              {currentStep === 'format' && (
                <div className="space-y-4">
                  <h3 className="font-medium">Select Export Format</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {FORMAT_OPTIONS.map(format => (
                      <button
                        key={format.value}
                        onClick={() => setOptions(prev => ({ ...prev, format: format.value as any }))}
                        className={cn(
                          'relative flex flex-col items-start gap-2 rounded-lg border p-4 text-left transition-all',
                          options.format === format.value
                            ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                            : 'border-gray-200 hover:border-gray-300 dark:border-gray-700'
                        )}
                      >
                        {options.format === format.value && (
                          <div className="absolute top-2 right-2">
                            <Check className="h-4 w-4 text-purple-600" />
                          </div>
                        )}
                        <div className="flex items-center gap-2">
                          {format.icon}
                          <span className="font-medium">{format.label}</span>
                        </div>
                        <p className="text-xs text-gray-500">{format.description}</p>
                        <div className="flex flex-wrap gap-1">
                          {format.features.map(feature => (
                            <span
                              key={feature}
                              className="px-2 py-0.5 text-xs rounded-full bg-gray-100 dark:bg-gray-800"
                            >
                              {feature}
                            </span>
                          ))}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {currentStep === 'options' && (
                <div className="space-y-4">
                  <h3 className="font-medium">Export Options</h3>
                  
                  {/* Include options */}
                  <div className="space-y-2">
                    <Label>Include in export</Label>
                    <div className="space-y-2">
                      {Object.entries({
                        summary: 'Executive Summary',
                        charts: 'Charts & Graphs',
                        rawData: 'Raw Data Tables',
                        insights: 'AI Insights',
                        screenshots: 'Screenshots',
                        metadata: 'Report Metadata',
                      }).map(([key, label]) => (
                        <div key={key} className="flex items-center space-x-2">
                          <Checkbox
                            id={key}
                            checked={options.includeOptions[key as keyof typeof options.includeOptions]}
                            onCheckedChange={(checked) =>
                              setOptions(prev => ({
                                ...prev,
                                includeOptions: {
                                  ...prev.includeOptions,
                                  [key]: checked,
                                },
                              }))
                            }
                          />
                          <Label htmlFor={key} className="text-sm font-normal cursor-pointer">
                            {label}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Formatting options */}
                  {options.format === 'pdf' && (
                    <div className="space-y-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                      <div className="flex items-center justify-between">
                        <Label>Page Layout</Label>
                        <div className="flex gap-2">
                          <Button
                            variant={options.formatting.layout === 'portrait' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() =>
                              setOptions(prev => ({
                                ...prev,
                                formatting: { ...prev.formatting, layout: 'portrait' },
                              }))
                            }
                          >
                            Portrait
                          </Button>
                          <Button
                            variant={options.formatting.layout === 'landscape' ? 'default' : 'outline'}
                            size="sm"
                            onClick={() =>
                              setOptions(prev => ({
                                ...prev,
                                formatting: { ...prev.formatting, layout: 'landscape' },
                              }))
                            }
                          >
                            Landscape
                          </Button>
                        </div>
                      </div>

                      <div className="flex items-center justify-between">
                        <Label>Quality</Label>
                        <select
                          value={options.formatting.quality}
                          onChange={(e) =>
                            setOptions(prev => ({
                              ...prev,
                              formatting: { ...prev.formatting, quality: e.target.value as any },
                            }))
                          }
                          className="px-3 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm"
                        >
                          <option value="draft">Draft</option>
                          <option value="standard">Standard</option>
                          <option value="high">High Quality</option>
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Advanced options */}
                  <button
                    onClick={() => setShowAdvanced(!showAdvanced)}
                    className="flex items-center gap-2 text-sm text-purple-600 hover:text-purple-700"
                  >
                    <Settings className="h-4 w-4" />
                    Advanced Options
                    <ChevronDown className={cn(
                      'h-3 w-3 transition-transform',
                      showAdvanced && 'rotate-180'
                    )} />
                  </button>

                  {showAdvanced && (
                    <div className="space-y-3 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                      <div className="space-y-2">
                        <Label>Privacy</Label>
                        <div className="space-y-2">
                          <div className="flex items-center space-x-2">
                            <Checkbox
                              id="redact"
                              checked={options.privacy.redactSensitive}
                              onCheckedChange={(checked) =>
                                setOptions(prev => ({
                                  ...prev,
                                  privacy: { ...prev.privacy, redactSensitive: checked as boolean },
                                }))
                              }
                            />
                            <Label htmlFor="redact" className="text-sm font-normal">
                              Redact sensitive information
                            </Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Checkbox
                              id="watermark"
                              checked={options.privacy.watermark}
                              onCheckedChange={(checked) =>
                                setOptions(prev => ({
                                  ...prev,
                                  privacy: { ...prev.privacy, watermark: checked as boolean },
                                }))
                              }
                            />
                            <Label htmlFor="watermark" className="text-sm font-normal">
                              Add watermark
                            </Label>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label>Custom Title</Label>
                        <Input
                          value={options.customization.title}
                          onChange={(e) =>
                            setOptions(prev => ({
                              ...prev,
                              customization: { ...prev.customization, title: e.target.value },
                            }))
                          }
                          placeholder="Enter report title..."
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {currentStep === 'destination' && (
                <div className="space-y-4">
                  <h3 className="font-medium">Select Destination</h3>
                  <div className="grid grid-cols-2 gap-3">
                    {DESTINATION_OPTIONS.map(dest => (
                      <button
                        key={dest.value}
                        onClick={() => setOptions(prev => ({ ...prev, destination: dest.value as any }))}
                        className={cn(
                          'relative flex items-start gap-3 rounded-lg border p-4 text-left transition-all',
                          options.destination === dest.value
                            ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                            : 'border-gray-200 hover:border-gray-300 dark:border-gray-700'
                        )}
                      >
                        {options.destination === dest.value && (
                          <div className="absolute top-2 right-2">
                            <Check className="h-4 w-4 text-purple-600" />
                          </div>
                        )}
                        {dest.icon}
                        <div>
                          <p className="font-medium">{dest.label}</p>
                          <p className="text-xs text-gray-500">{dest.description}</p>
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Email options */}
                  {options.destination === 'email' && (
                    <div className="space-y-3 p-3 rounded-lg bg-gray-50 dark:bg-gray-800/50">
                      <div className="space-y-2">
                        <Label>Recipients</Label>
                        <Input
                          value={emailRecipients}
                          onChange={(e) => setEmailRecipients(e.target.value)}
                          placeholder="email@example.com, another@example.com"
                        />
                        <p className="text-xs text-gray-500">
                          Separate multiple emails with commas
                        </p>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="schedule"
                          checked={scheduleEnabled}
                          onCheckedChange={setScheduleEnabled}
                        />
                        <Label htmlFor="schedule" className="text-sm font-normal">
                          Schedule recurring exports
                        </Label>
                      </div>

                      {scheduleEnabled && (
                        <div className="space-y-2">
                          <Label>Frequency</Label>
                          <select className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 text-sm">
                            <option>Daily</option>
                            <option>Weekly</option>
                            <option>Monthly</option>
                          </select>
                        </div>
                      )}
                    </div>
                  )}

                  {/* File info */}
                  <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20">
                    <div className="flex items-start gap-2">
                      <Info className="h-4 w-4 text-blue-600 dark:text-blue-400 mt-0.5" />
                      <div className="text-sm">
                        <p className="font-medium text-blue-900 dark:text-blue-100">
                          Export Information
                        </p>
                        <p className="text-blue-700 dark:text-blue-300 mt-1">
                          Estimated size: ~{estimateFileSize()} KB
                        </p>
                        {metadata?.dateRange && (
                          <p className="text-blue-700 dark:text-blue-300">
                            Date range: {format(metadata.dateRange.start, 'MMM d')} - {format(metadata.dateRange.end, 'MMM d, yyyy')}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              {currentStep !== 'destination' ? (
                <Button
                  onClick={() => {
                    if (currentStep === 'format') setCurrentStep('options')
                    else if (currentStep === 'options') setCurrentStep('destination')
                  }}
                  disabled={!canProceed()}
                >
                  Next
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              ) : (
                <Button onClick={handleExport} disabled={!canProceed()}>
                  <Download className="mr-2 h-4 w-4" />
                  Export Report
                </Button>
              )}
            </DialogFooter>
          </>
        ) : (
          // Export progress
          <div className="py-8 space-y-4">
            <div className="text-center">
              <div className="mx-auto h-12 w-12 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center mb-4">
                <Sparkles className="h-6 w-6 text-purple-600 animate-pulse" />
              </div>
              <h3 className="font-medium mb-2">Exporting Report</h3>
              <p className="text-sm text-gray-500">
                Preparing your {options.format.toUpperCase()} report...
              </p>
            </div>

            <div className="space-y-2">
              <Progress value={exportProgress} className="h-2" />
              <p className="text-xs text-center text-gray-500">
                {exportProgress}% complete
              </p>
            </div>

            <div className="space-y-1">
              {exportProgress > 0 && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Check className="h-3 w-3 text-green-500" />
                  Preparing data
                </div>
              )}
              {exportProgress > 30 && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Check className="h-3 w-3 text-green-500" />
                  Generating charts
                </div>
              )}
              {exportProgress > 60 && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Check className="h-3 w-3 text-green-500" />
                  Formatting document
                </div>
              )}
              {exportProgress > 90 && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Loader2 className="h-3 w-3 animate-spin" />
                  Finalizing export
                </div>
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}