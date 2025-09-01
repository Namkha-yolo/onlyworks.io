// components/settings/subscription-card.tsx
'use client';

import * as React from 'react';
import { 
  CreditCard,
  Check,
  X,
  Zap,
  Star,
  Crown,
  Loader2,
  AlertCircle,
  Calendar,
  Users,
  Shield,
  Sparkles,
  TrendingUp,
  Infinity,
  Clock,
  Download,
  ChevronRight,
  Info,
  Gift,
  Rocket,
  Building2,
  HelpCircle,
  Receipt,
  RefreshCw,
  Ban,
  ExternalLink
} from 'lucide-react';
import { cn, formatDate, formatCurrency } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useSubscription } from '@/lib/hooks/use-subscription';
import { createClient } from '@/lib/supabase/client';

// Types
interface Plan {
  id: string;
  name: string;
  description: string;
  price: number;
  interval: 'month' | 'year';
  features: string[];
  limits: {
    sessions: number;
    screenshots: number;
    storage: number; // in GB
    team_members: number;
    ai_analysis: boolean;
    advanced_reports: boolean;
    api_access: boolean;
    priority_support: boolean;
  };
  popular?: boolean;
}

interface Invoice {
  id: string;
  date: string;
  amount: number;
  status: 'paid' | 'pending' | 'failed';
  invoice_url?: string;
}

const plans: Plan[] = [
  {
    id: 'free',
    name: 'Free',
    description: 'Perfect for individuals getting started',
    price: 0,
    interval: 'month',
    features: [
      '5 tracking sessions per month',
      '100 screenshots per month',
      '1 GB storage',
      'Basic productivity reports',
      'Email support',
    ],
    limits: {
      sessions: 5,
      screenshots: 100,
      storage: 1,
      team_members: 1,
      ai_analysis: false,
      advanced_reports: false,
      api_access: false,
      priority_support: false,
    },
  },
  {
    id: 'pro',
    name: 'Pro',
    description: 'For professionals who need more power',
    price: 15,
    interval: 'month',
    popular: true,
    features: [
      'Unlimited tracking sessions',
      'Unlimited screenshots',
      '50 GB storage',
      'AI-powered analysis',
      'Advanced reports & insights',
      'Priority email support',
      'Export data in multiple formats',
      'Custom integrations',
    ],
    limits: {
      sessions: -1, // unlimited
      screenshots: -1,
      storage: 50,
      team_members: 1,
      ai_analysis: true,
      advanced_reports: true,
      api_access: true,
      priority_support: true,
    },
  },
  {
    id: 'team',
    name: 'Team',
    description: 'Collaborate with your entire team',
    price: 39,
    interval: 'month',
    features: [
      'Everything in Pro',
      'Up to 10 team members',
      '200 GB storage',
      'Team analytics dashboard',
      'Role-based permissions',
      'Shared workspaces',
      'Priority phone support',
      'Custom onboarding',
    ],
    limits: {
      sessions: -1,
      screenshots: -1,
      storage: 200,
      team_members: 10,
      ai_analysis: true,
      advanced_reports: true,
      api_access: true,
      priority_support: true,
    },
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    description: 'Custom solutions for large organizations',
    price: 0, // Custom pricing
    interval: 'month',
    features: [
      'Everything in Team',
      'Unlimited team members',
      'Unlimited storage',
      'Custom AI models',
      'Dedicated account manager',
      'SLA guarantee',
      'On-premise deployment option',
      'Custom contracts & billing',
    ],
    limits: {
      sessions: -1,
      screenshots: -1,
      storage: -1,
      team_members: -1,
      ai_analysis: true,
      advanced_reports: true,
      api_access: true,
      priority_support: true,
    },
  },
];

interface SubscriptionCardProps {
  className?: string;
}

export function SubscriptionCard({ className }: SubscriptionCardProps) {
  const { subscription, usage, isLoading, cancelSubscription, resumeSubscription } = useSubscription();
  const [selectedPlan, setSelectedPlan] = React.useState<Plan | null>(null);
  const [billingInterval, setBillingInterval] = React.useState<'month' | 'year'>('month');
  const [showCancelDialog, setShowCancelDialog] = React.useState(false);
  const [showUpgradeDialog, setShowUpgradeDialog] = React.useState(false);
  const [isProcessing, setIsProcessing] = React.useState(false);

  const currentPlan = plans.find(p => p.id === subscription?.plan) || plans[0];

  const handleUpgrade = async (plan: Plan) => {
    if (plan.id === 'enterprise') {
      // Redirect to contact sales
      window.open('/contact-sales', '_blank');
      return;
    }

    setIsProcessing(true);
    try {
      const supabase = createClient();
      
      // Create checkout session
      const { data, error } = await supabase.functions.invoke('create-checkout-session', {
        body: {
          planId: plan.id,
          interval: billingInterval,
        },
      });

      if (error) throw error;

      // Redirect to Stripe checkout
      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (error) {
      toast.error('Failed to start checkout process');
      console.error(error);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleCancelSubscription = async () => {
    setIsProcessing(true);
    try {
      await cancelSubscription();
      toast.success('Subscription cancelled successfully');
      setShowCancelDialog(false);
    } catch (error) {
      toast.error('Failed to cancel subscription');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleResumeSubscription = async () => {
    setIsProcessing(true);
    try {
      await resumeSubscription();
      toast.success('Subscription resumed successfully');
    } catch (error) {
      toast.error('Failed to resume subscription');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleManageBilling = async () => {
    setIsProcessing(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.functions.invoke('create-portal-session');

      if (error) throw error;

      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (error) {
      toast.error('Failed to open billing portal');
    } finally {
      setIsProcessing(false);
    }
  };

  const getUsagePercentage = (used: number, limit: number): number => {
    if (limit === -1) return 0; // Unlimited
    return Math.min((used / limit) * 100, 100);
  };

  const formatLimit = (value: number): string => {
    return value === -1 ? 'Unlimited' : value.toString();
  };

  if (isLoading) {
    return (
      <Card className={className}>
        <CardContent className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={cn('space-y-6', className)}>
      {/* Current Plan */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Current Plan</CardTitle>
              <CardDescription>
                Manage your subscription and billing
              </CardDescription>
            </div>
            <Badge variant={subscription?.status === 'active' ? 'default' : 'secondary'}>
              {subscription?.status || 'Free'}
            </Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Plan Info */}
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                {currentPlan.id === 'free' && <Zap className="h-5 w-5" />}
                {currentPlan.id === 'pro' && <Star className="h-5 w-5 text-blue-500" />}
                {currentPlan.id === 'team' && <Users className="h-5 w-5 text-purple-500" />}
                {currentPlan.id === 'enterprise' && <Building2 className="h-5 w-5 text-orange-500" />}
                <h3 className="text-2xl font-bold">{currentPlan.name}</h3>
              </div>
              <p className="text-sm text-muted-foreground">{currentPlan.description}</p>
              {currentPlan.price > 0 && (
                <p className="text-3xl font-bold">
                  {formatCurrency(currentPlan.price)}
                  <span className="text-base font-normal text-muted-foreground">
                    /{currentPlan.interval}
                  </span>
                </p>
              )}
            </div>
            <div className="flex gap-2">
              {subscription?.plan !== 'free' && (
                <Button variant="outline" onClick={handleManageBilling}>
                  <Receipt className="mr-2 h-4 w-4" />
                  Billing
                </Button>
              )}
              <Dialog open={showUpgradeDialog} onOpenChange={setShowUpgradeDialog}>
                <DialogTrigger asChild>
                  <Button>
                    <Rocket className="mr-2 h-4 w-4" />
                    Upgrade
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl">
                  <DialogHeader>
                    <DialogTitle>Choose Your Plan</DialogTitle>
                    <DialogDescription>
                      Select the plan that best fits your needs
                    </DialogDescription>
                  </DialogHeader>
                  <PlanSelector
                    currentPlanId={currentPlan.id}
                    billingInterval={billingInterval}
                    onIntervalChange={setBillingInterval}
                    onSelectPlan={(plan) => {
                      setSelectedPlan(plan);
                      handleUpgrade(plan);
                    }}
                  />
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Subscription Details */}
          {subscription && subscription.plan !== 'free' && (
            <>
              <Separator />
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <p className="text-sm text-muted-foreground">Next billing date</p>
                  <p className="font-medium">
                    {subscription.current_period_end ? 
                      formatDate(subscription.current_period_end) : 
                      'N/A'
                    }
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Payment method</p>
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4" />
                    <span className="font-medium">
                      •••• {subscription.payment_method_last4 || '4242'}
                    </span>
                  </div>
                </div>
              </div>

              {subscription.cancel_at_period_end && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Subscription Ending</AlertTitle>
                  <AlertDescription>
                    Your subscription will end on {formatDate(subscription.current_period_end!)}.
                    You can resume your subscription anytime before this date.
                  </AlertDescription>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={handleResumeSubscription}
                    disabled={isProcessing}
                  >
                    Resume Subscription
                  </Button>
                </Alert>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Usage Statistics */}
      <Card>
        <CardHeader>
          <CardTitle>Usage & Limits</CardTitle>
          <CardDescription>
            Track your usage against your plan limits
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Sessions */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Tracking Sessions</span>
                </div>
                <span className="text-sm text-muted-foreground">
                  {usage?.sessions || 0} / {formatLimit(currentPlan.limits.sessions)}
                </span>
              </div>
              <Progress 
                value={getUsagePercentage(usage?.sessions || 0, currentPlan.limits.sessions)} 
              />
            </div>

            {/* Screenshots */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Camera className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Screenshots</span>
                </div>
                <span className="text-sm text-muted-foreground">
                  {usage?.screenshots || 0} / {formatLimit(currentPlan.limits.screenshots)}
                </span>
              </div>
              <Progress 
                value={getUsagePercentage(usage?.screenshots || 0, currentPlan.limits.screenshots)} 
              />
            </div>

            {/* Storage */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <HardDrive className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Storage</span>
                </div>
                <span className="text-sm text-muted-foreground">
                  {usage?.storage_gb || 0} GB / {formatLimit(currentPlan.limits.storage)} GB
                </span>
              </div>
              <Progress 
                value={getUsagePercentage(usage?.storage_gb || 0, currentPlan.limits.storage)} 
              />
            </div>

            {/* Team Members */}
            {currentPlan.limits.team_members > 1 && (
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm font-medium">Team Members</span>
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {usage?.team_members || 1} / {formatLimit(currentPlan.limits.team_members)}
                  </span>
                </div>
                <Progress 
                  value={getUsagePercentage(usage?.team_members || 1, currentPlan.limits.team_members)} 
                />
              </div>
            )}
          </div>

          {/* Usage Warning */}
          {usage && (usage.percentage || 0) > 80 && (
            <Alert className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Approaching Limits</AlertTitle>
              <AlertDescription>
                You're using {usage.percentage}% of your plan limits. Consider upgrading for uninterrupted service.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Features */}
      <Card>
        <CardHeader>
          <CardTitle>Plan Features</CardTitle>
          <CardDescription>
            Everything included in your {currentPlan.name} plan
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 md:grid-cols-2">
            {currentPlan.features.map((feature, index) => (
              <div key={index} className="flex items-center gap-2">
                <Check className="h-4 w-4 text-green-500" />
                <span className="text-sm">{feature}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Billing History */}
      {subscription?.plan !== 'free' && (
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Billing History</CardTitle>
                <CardDescription>
                  Your recent invoices and payments
                </CardDescription>
              </div>
              <Button variant="outline" size="sm">
                <Download className="mr-2 h-4 w-4" />
                Download All
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <InvoiceTable />
          </CardContent>
        </Card>
      )}

      {/* Cancel Subscription Dialog */}
      {subscription?.plan !== 'free' && !subscription?.cancel_at_period_end && (
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle>Danger Zone</CardTitle>
            <CardDescription>
              Irreversible actions for your subscription
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Dialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" className="text-destructive hover:text-destructive">
                  <Ban className="mr-2 h-4 w-4" />
                  Cancel Subscription
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Cancel Subscription</DialogTitle>
                  <DialogDescription>
                    Are you sure you want to cancel your subscription? You'll lose access to Pro features at the end of your billing period.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      Your subscription will remain active until {formatDate(subscription.current_period_end!)}.
                      You can resume your subscription anytime before this date.
                    </AlertDescription>
                  </Alert>
                  <div className="space-y-2">
                    <h4 className="text-sm font-medium">You will lose access to:</h4>
                    <ul className="space-y-1 text-sm text-muted-foreground">
                      <li className="flex items-center gap-2">
                        <X className="h-3 w-3 text-destructive" />
                        AI-powered analysis
                      </li>
                      <li className="flex items-center gap-2">
                        <X className="h-3 w-3 text-destructive" />
                        Advanced reports
                      </li>
                      <li className="flex items-center gap-2">
                        <X className="h-3 w-3 text-destructive" />
                        Priority support
                      </li>
                    </ul>
                  </div>
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowCancelDialog(false)}>
                    Keep Subscription
                  </Button>
                  <Button 
                    variant="destructive" 
                    onClick={handleCancelSubscription}
                    disabled={isProcessing}
                  >
                    {isProcessing && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Cancel Subscription
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

// Plan Selector Component
interface PlanSelectorProps {
  currentPlanId: string;
  billingInterval: 'month' | 'year';
  onIntervalChange: (interval: 'month' | 'year') => void;
  onSelectPlan: (plan: Plan) => void;
}

function PlanSelector({
  currentPlanId,
  billingInterval,
  onIntervalChange,
  onSelectPlan
}: PlanSelectorProps) {
  const yearlyDiscount = 0.2; // 20% discount for yearly

  return (
    <div className="space-y-6">
      {/* Billing Toggle */}
      <div className="flex items-center justify-center gap-4">
        <span className={cn(
          'text-sm font-medium',
          billingInterval === 'month' ? 'text-foreground' : 'text-muted-foreground'
        )}>
          Monthly
        </span>
        <Switch
          checked={billingInterval === 'year'}
          onCheckedChange={(checked) => onIntervalChange(checked ? 'year' : 'month')}
        />
        <span className={cn(
          'text-sm font-medium',
          billingInterval === 'year' ? 'text-foreground' : 'text-muted-foreground'
        )}>
          Yearly
          <Badge variant="success" className="ml-2">Save 20%</Badge>
        </span>
      </div>

      {/* Plans Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {plans.map((plan) => {
          const isCurrent = plan.id === currentPlanId;
          const price = billingInterval === 'year' 
            ? plan.price * 12 * (1 - yearlyDiscount)
            : plan.price;

          return (
            <Card 
              key={plan.id}
              className={cn(
                'relative',
                plan.popular && 'border-primary shadow-lg',
                isCurrent && 'bg-muted/50'
              )}
            >
              {plan.popular && (
                <Badge className="absolute -top-2 right-4">
                  Most Popular
                </Badge>
              )}
              <CardHeader>
                <CardTitle>{plan.name}</CardTitle>
                <CardDescription>{plan.description}</CardDescription>
                {plan.id !== 'enterprise' ? (
                  <div className="pt-4">
                    <span className="text-3xl font-bold">
                      {price === 0 ? 'Free' : formatCurrency(price)}
                    </span>
                    {price > 0 && (
                      <span className="text-muted-foreground">
                        /{billingInterval}
                      </span>
                    )}
                  </div>
                ) : (
                  <div className="pt-4">
                    <span className="text-2xl font-bold">Custom</span>
                  </div>
                )}
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-sm">
                  {plan.features.slice(0, 5).map((feature, index) => (
                    <li key={index} className="flex items-start gap-2">
                      <Check className="h-4 w-4 text-green-500 mt-0.5" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                <Button
                  className="w-full"
                  variant={isCurrent ? 'outline' : plan.popular ? 'default' : 'outline'}
                  disabled={isCurrent}
                  onClick={() => onSelectPlan(plan)}
                >
                  {isCurrent ? 'Current Plan' : plan.id === 'enterprise' ? 'Contact Sales' : 'Select Plan'}
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

// Invoice Table Component
function InvoiceTable() {
  // Mock data - replace with actual invoice data
  const invoices: Invoice[] = [
    {
      id: 'inv_1',
      date: '2024-01-01',
      amount: 15,
      status: 'paid',
      invoice_url: '#',
    },
    {
      id: 'inv_2',
      date: '2023-12-01',
      amount: 15,
      status: 'paid',
      invoice_url: '#',
    },
  ];

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Date</TableHead>
          <TableHead>Amount</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Invoice</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invoices.map((invoice) => (
          <TableRow key={invoice.id}>
            <TableCell>{formatDate(invoice.date)}</TableCell>
            <TableCell>{formatCurrency(invoice.amount)}</TableCell>
            <TableCell>
              <Badge variant={invoice.status === 'paid' ? 'success' : 'secondary'}>
                {invoice.status}
              </Badge>
            </TableCell>
            <TableCell className="text-right">
              <Button variant="ghost" size="sm" asChild>
                <a href={invoice.invoice_url} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="h-4 w-4" />
                </a>
              </Button>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

// Add missing imports
import { Camera, HardDrive } from 'lucide-react';